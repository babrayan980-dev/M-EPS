import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { triggerWorkflow } from '@/lib/workflows/n8n'
import { generateReference } from '@/utils'
import { sendPlacementStatusEmail } from '@/lib/email/send'
import { notifyAdminPlacementCreated } from '@/lib/email/admin-notify'
import { z } from 'zod'

const CreatePlacementSchema = z.object({
  child_id: z.string().uuid(),
  placement_type: z.enum([
    'family_reunification', 'foster_family', 'group_home',
    'independent_living', 'institution', 'emergency_shelter',
  ]),
  target_placement_date: z.string().optional(),
  expected_duration_months: z.number().int().positive().optional(),
  social_worker_id: z.string().uuid().optional(),
  rationale: z.string().min(20),
  risk_assessment: z.string().optional(),
  contraindications: z.array(z.string()).optional(),
  notes: z.string().optional(),
  documents_checklist: z.array(z.object({
    name: z.string(),
    required: z.boolean(),
    uploaded: z.boolean().default(false),
  })).optional(),
})

const DEFAULT_CHECKLIST = [
  { name: 'Jugement de placement', required: true, uploaded: false },
  { name: 'Rapport social', required: true, uploaded: false },
  { name: 'Rapport psychologique', required: false, uploaded: false },
  { name: 'Bilan de santé', required: true, uploaded: false },
  { name: 'Documents d\'identité', required: true, uploaded: false },
  { name: 'Bilan scolaire', required: false, uploaded: false },
]

export async function GET(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') || '1')
  const perPage = Math.min(parseInt(searchParams.get('per_page') || '20'), 100)
  const status = searchParams.get('status')
  const placementType = searchParams.get('placement_type')
  const childId = searchParams.get('child_id')
  const from = (page - 1) * perPage

  let query = supabase
    .from('placements')
    .select(`
      *,
      child:children(id, first_name, last_name, reference_number, date_of_birth, gender),
      case_manager:users!placements_case_manager_id_fkey(id, full_name, role)
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, from + perPage - 1)

  if (status) query = query.eq('status', status)
  if (placementType) query = query.eq('placement_type', placementType)
  if (childId) query = query.eq('child_id', childId)

  const { data, error, count } = await query

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({
    data,
    total: count ?? 0,
    page,
    per_page: perPage,
    total_pages: Math.ceil((count ?? 0) / perPage),
  })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const parsed = CreatePlacementSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  const { data: userData } = await supabase
    .from('users')
    .select('tenant_id, role')
    .eq('id', user.id)
    .single()

  if (!userData) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  if (!['admin', 'manager', 'social_worker'].includes(userData.role)) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
  }

  const { data: placement, error } = await supabase
    .from('placements')
    .insert({
      ...parsed.data,
      tenant_id: userData.tenant_id,
      case_manager_id: user.id,
      reference_number: generateReference('PLC'),
      status: 'pending_intake',
      documents_checklist: parsed.data.documents_checklist || DEFAULT_CHECKLIST,
      documents_complete: false,
    })
    .select(`*, child:children(id, first_name, last_name)`)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // ── Admin notification via Resend ────────────────────────────
  void (async () => {
    try {
      const [childData, creatorData] = await Promise.all([
        supabase.from('children').select('first_name, last_name').eq('id', placement.child_id).single(),
        supabase.from('users').select('full_name').eq('id', user.id).single(),
      ])
      await notifyAdminPlacementCreated({
        placement_id: placement.id,
        placement_type: placement.placement_type,
        child_name: childData.data
          ? `${childData.data.first_name} ${childData.data.last_name}`
          : 'Enfant',
        proposed_structure: parsed.data.placement_type,
        requested_by_name: creatorData.data?.full_name ?? 'Inconnu',
      })
    } catch (err) {
      console.error('[Resend] Placement admin notify failed:', err)
    }
  })()

  void triggerWorkflow('placement.status_changed', userData.tenant_id, {
    placement_id: placement.id,
    child_id: placement.child_id,
    status: 'pending_intake',
    type: placement.placement_type,
  })

  // Email the case manager about new dossier (non-blocking)
  void (async () => {
    try {
      const [childResult, creatorResult] = await Promise.all([
        supabase.from('children').select('first_name, last_name').eq('id', placement.child_id).single(),
        supabase.from('users').select('full_name, email').eq('id', user.id).single(),
      ])

      const childName = childResult.data
        ? `${childResult.data.first_name} ${childResult.data.last_name}`
        : 'Enfant'

      const recipients = creatorResult.data?.email
        ? [{ email: creatorResult.data.email, name: creatorResult.data.full_name }]
        : []

      if (recipients.length) {
        await sendPlacementStatusEmail({
          placement_id: placement.id,
          placement_reference: placement.reference_number,
          child_name: childName,
          old_status: 'new',
          new_status: 'pending_intake',
          placement_type: placement.placement_type,
          updated_by_name: creatorResult.data?.full_name || 'Système',
          recipients,
          notes: parsed.data.rationale,
        })
      }
    } catch (err) {
      console.error('[Email] Placement creation notification failed:', err)
    }
  })()

  return NextResponse.json(placement, { status: 201 })
}

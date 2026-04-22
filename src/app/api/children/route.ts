import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateReference } from '@/utils'
import { notifyAdminChildCreated } from '@/lib/email/admin-notify'
import { z } from 'zod'

const CreateChildSchema = z.object({
  first_name: z.string().min(1).max(100),
  last_name: z.string().min(1).max(100),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(['male', 'female', 'other']),
  nationality: z.string().optional(),
  intake_date: z.string().optional(),
  legal_guardian: z.string().optional(),
  legal_guardian_contact: z.string().optional(),
  court_order_reference: z.string().optional(),
  social_services_reference: z.string().optional(),
  primary_educator_id: z.string().uuid().optional(),
  social_worker_id: z.string().uuid().optional(),
  psychologist_id: z.string().uuid().optional(),
  school_level: z.string().optional(),
  school_name: z.string().optional(),
  special_needs: z.array(z.string()).optional(),
  allergies: z.array(z.string()).optional(),
  medications: z.array(z.string()).optional(),
  family_situation: z.record(z.unknown()).optional(),
  emergency_contacts: z.array(z.object({
    name: z.string(),
    relationship: z.string(),
    phone: z.string(),
    email: z.string().optional(),
    is_primary: z.boolean().optional(),
  })).optional(),
  notes: z.string().optional(),
})

export async function GET(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') || '1')
  const perPage = Math.min(parseInt(searchParams.get('per_page') || '20'), 100)
  const status = searchParams.get('status')
  const riskLevel = searchParams.get('risk_level')
  const search = searchParams.get('search')
  const from = (page - 1) * perPage

  let query = supabase
    .from('children')
    .select(`
      *,
      primary_educator:users!children_primary_educator_id_fkey(id, full_name, role),
      social_worker:users!children_social_worker_id_fkey(id, full_name, role),
      psychologist:users!children_psychologist_id_fkey(id, full_name, role)
    `, { count: 'exact' })
    .eq('is_anonymized', false)
    .order('last_name', { ascending: true })
    .range(from, from + perPage - 1)

  if (status) query = query.eq('status', status)
  if (riskLevel) query = query.eq('risk_level', riskLevel)
  if (search) {
    query = query.or(
      `first_name.ilike.%${search}%,last_name.ilike.%${search}%,reference_number.ilike.%${search}%`
    )
  }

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
  const parsed = CreateChildSchema.safeParse(body)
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

  const { data: child, error } = await supabase
    .from('children')
    .insert({
      ...parsed.data,
      tenant_id: userData.tenant_id,
      reference_number: generateReference('ENF'),
      status: 'intake',
      risk_level: 'low',
      ai_risk_score: 0,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Admin notification (non-blocking)
  void (async () => {
    try {
      const { data: creator } = await supabase.from('users').select('full_name').eq('id', user.id).single()
      await notifyAdminChildCreated({
        reference: child.reference_number,
        first_name: child.first_name,
        last_name: child.last_name,
        date_of_birth: child.date_of_birth,
        status: child.status,
        created_by_name: creator?.full_name ?? 'Inconnu',
        child_id: child.id,
      })
    } catch (err) {
      console.error('[Resend] Child admin notify failed:', err)
    }
  })()

  return NextResponse.json(child, { status: 201 })
}

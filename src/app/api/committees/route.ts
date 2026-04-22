import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { triggerWorkflow } from '@/lib/workflows/n8n'
import { generateReference } from '@/utils'
import { z } from 'zod'

const CreateCommitteeSchema = z.object({
  committee_type: z.enum(['disciplinary', 'placement', 'pvp', 'emergency']),
  child_id: z.string().uuid(),
  scheduled_at: z.string().datetime(),
  location: z.string().optional(),
  is_virtual: z.boolean().default(false),
  meeting_link: z.string().url().optional(),
  incident_id: z.string().uuid().optional(),
  placement_id: z.string().uuid().optional(),
  life_project_id: z.string().uuid().optional(),
  agenda: z.array(z.string()).optional(),
  pre_meeting_notes: z.string().optional(),
  members: z.array(z.object({
    user_id: z.string().uuid(),
    full_name: z.string(),
    role: z.string(),
    confirmed: z.boolean().default(false),
  })).min(1),
  quorum_required: z.number().int().min(1).default(3),
})

export async function GET(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const type = searchParams.get('type')
  const childId = searchParams.get('child_id')
  const page = parseInt(searchParams.get('page') || '1')
  const perPage = Math.min(parseInt(searchParams.get('per_page') || '20'), 100)
  const from = (page - 1) * perPage

  let query = supabase
    .from('committees')
    .select(`
      *,
      child:children(id, first_name, last_name, reference_number),
      convener:users!committees_convened_by_fkey(id, full_name, role)
    `, { count: 'exact' })
    .order('scheduled_at', { ascending: true })
    .range(from, from + perPage - 1)

  if (status) query = query.eq('status', status)
  if (type) query = query.eq('committee_type', type)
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

  const { data: userData } = await supabase
    .from('users')
    .select('tenant_id, role')
    .eq('id', user.id)
    .single()

  if (!userData || !['admin', 'manager'].includes(userData.role)) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
  }

  const body = await request.json()
  const parsed = CreateCommitteeSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  const { data: committee, error } = await supabase
    .from('committees')
    .insert({
      ...parsed.data,
      tenant_id: userData.tenant_id,
      convened_by: user.id,
      reference_number: generateReference('COM'),
      status: 'scheduled',
      quorum_met: false,
    })
    .select(`*, child:children(id, first_name, last_name)`)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Update related incident if disciplinary
  if (parsed.data.incident_id && parsed.data.committee_type === 'disciplinary') {
    await supabase
      .from('incidents')
      .update({
        status: 'pending_committee',
        escalated_to_committee: true,
        escalated_at: new Date().toISOString(),
        committee_id: committee.id,
      })
      .eq('id', parsed.data.incident_id)
  }

  await triggerWorkflow('committee.scheduled', userData.tenant_id, {
    committee_id: committee.id,
    type: committee.committee_type,
    child_id: committee.child_id,
    scheduled_at: committee.scheduled_at,
    members: committee.members,
  })

  return NextResponse.json(committee, { status: 201 })
}

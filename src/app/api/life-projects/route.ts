import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { triggerWorkflow } from '@/lib/workflows/n8n'
import { generateReference } from '@/utils'
import { notifyAdminLifeProjectCreated } from '@/lib/email/admin-notify'
import { z } from 'zod'

const CreateLifeProjectSchema = z.object({
  child_id: z.string().uuid(),
  title: z.string().min(5).max(200),
  description: z.string().optional(),
  exit_scenario: z.enum([
    'employment', 'studies', 'apprenticeship',
    'family_reintegration', 'independent_living', 'transfer', 'other',
  ]).optional(),
  mentor_id: z.string().uuid().optional(),
  target_exit_date: z.string().optional(),
  child_interests: z.array(z.string()).optional(),
  child_skills: z.array(z.string()).optional(),
  child_aspirations: z.string().optional(),
  family_support_level: z.enum(['none', 'minimal', 'moderate', 'strong']).optional(),
  short_term_goals: z.array(z.object({
    id: z.string(),
    title: z.string(),
    description: z.string().optional(),
    category: z.string(),
    target_date: z.string().optional(),
    status: z.string().default('todo'),
  })).optional(),
  medium_term_goals: z.array(z.object({
    id: z.string(),
    title: z.string(),
    category: z.string(),
    status: z.string().default('todo'),
  })).optional(),
  long_term_goals: z.array(z.object({
    id: z.string(),
    title: z.string(),
    category: z.string(),
    status: z.string().default('todo'),
  })).optional(),
  housing_plan: z.string().optional(),
  financial_plan: z.string().optional(),
  professional_plan: z.string().optional(),
  social_support_plan: z.string().optional(),
  health_plan: z.string().optional(),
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
  const childId = searchParams.get('child_id')
  const mentorId = searchParams.get('mentor_id')
  const from = (page - 1) * perPage

  let query = supabase
    .from('life_projects')
    .select(`
      *,
      child:children(id, first_name, last_name, reference_number, date_of_birth, status),
      mentor:users!life_projects_mentor_id_fkey(id, full_name, role)
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, from + perPage - 1)

  if (status) query = query.eq('status', status)
  if (childId) query = query.eq('child_id', childId)
  if (mentorId) query = query.eq('mentor_id', mentorId)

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
  const parsed = CreateLifeProjectSchema.safeParse(body)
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

  const { data: project, error } = await supabase
    .from('life_projects')
    .insert({
      ...parsed.data,
      tenant_id: userData.tenant_id,
      created_by: user.id,
      reference_number: generateReference('PVP'),
      status: 'draft',
      overall_progress: 0,
      short_term_goals: parsed.data.short_term_goals || [],
      medium_term_goals: parsed.data.medium_term_goals || [],
      long_term_goals: parsed.data.long_term_goals || [],
      milestones: [],
      post_exit_contacts: [],
    })
    .select(`*, child:children(id, first_name, last_name)`)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // ── Admin notification via Resend ────────────────────────────
  void (async () => {
    try {
      const [childData, creatorData] = await Promise.all([
        supabase.from('children').select('first_name, last_name').eq('id', project.child_id).single(),
        supabase.from('users').select('full_name').eq('id', user.id).single(),
      ])
      await notifyAdminLifeProjectCreated({
        project_id: project.id,
        title: project.title,
        child_name: childData.data
          ? `${childData.data.first_name} ${childData.data.last_name}`
          : 'Enfant',
        project_type: parsed.data.exit_scenario ?? 'other',
        target_date: parsed.data.target_exit_date,
        created_by_name: creatorData.data?.full_name ?? 'Inconnu',
      })
    } catch (err) {
      console.error('[Resend] Life project admin notify failed:', err)
    }
  })()

  // Update child status to pvp_active
  await supabase
    .from('children')
    .update({ status: 'pvp_active' })
    .eq('id', parsed.data.child_id)

  await triggerWorkflow('pvp.status_changed', userData.tenant_id, {
    life_project_id: project.id,
    child_id: project.child_id,
    status: 'draft',
  })

  return NextResponse.json(project, { status: 201 })
}

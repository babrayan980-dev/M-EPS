import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generatePVPActionPlan } from '@/lib/ai/openai'

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: userData } = await supabase
    .from('users')
    .select('tenant_id, role')
    .eq('id', user.id)
    .single()

  if (!userData || !['admin', 'manager', 'social_worker', 'psychologist'].includes(userData.role)) {
    return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
  }

  const { life_project_id } = await request.json()
  if (!life_project_id) return NextResponse.json({ error: 'life_project_id required' }, { status: 400 })

  const { data: project } = await supabase
    .from('life_projects')
    .select('*, child:children(*)')
    .eq('id', life_project_id)
    .single()

  if (!project) return NextResponse.json({ error: 'Life project not found' }, { status: 404 })

  const start = Date.now()
  const actions = await generatePVPActionPlan(project.child, project)
  const latency = Date.now() - start

  await supabase
    .from('life_projects')
    .update({ ai_action_plan: actions })
    .eq('id', life_project_id)

  await supabase.from('ai_requests').insert({
    tenant_id: userData.tenant_id,
    requested_by: user.id,
    feature: 'action_plan',
    input_context: { life_project_id },
    model_used: process.env.OPENAI_MODEL || 'gpt-4o',
    response: { actions },
    child_id: project.child_id,
    related_resource_type: 'life_projects',
    related_resource_id: life_project_id,
    status: 'success',
    latency_ms: latency,
  })

  return NextResponse.json({ actions })
}

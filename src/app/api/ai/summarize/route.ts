import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { summarizeIncident } from '@/lib/ai/openai'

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

  const { incident_id } = await request.json()
  if (!incident_id) return NextResponse.json({ error: 'incident_id required' }, { status: 400 })

  const { data: incident } = await supabase
    .from('incidents')
    .select('*, child:children(*)')
    .eq('id', incident_id)
    .single()

  if (!incident) return NextResponse.json({ error: 'Incident not found' }, { status: 404 })

  const start = Date.now()
  const summary = await summarizeIncident(incident, incident.child)
  const latency = Date.now() - start

  // Persist the summary back to the incident
  await supabase
    .from('incidents')
    .update({
      ai_summary: summary.summary,
      ai_suggested_severity: summary.suggested_severity,
      ai_suggested_actions: summary.suggested_actions,
      ai_risk_assessment: summary.key_facts.join(' '),
    })
    .eq('id', incident_id)

  // Log AI request
  await supabase.from('ai_requests').insert({
    tenant_id: userData.tenant_id,
    requested_by: user.id,
    feature: 'incident_summary',
    input_context: { incident_id },
    model_used: process.env.OPENAI_MODEL || 'gpt-4o',
    response: summary,
    child_id: incident.child_id,
    related_resource_type: 'incidents',
    related_resource_id: incident_id,
    status: 'success',
    latency_ms: latency,
  })

  return NextResponse.json(summary)
}

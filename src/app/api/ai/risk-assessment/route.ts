import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { assessChildRisk } from '@/lib/ai/openai'
import { sendRiskAlertEmail } from '@/lib/email/send'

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

  const { child_id } = await request.json()
  if (!child_id) return NextResponse.json({ error: 'child_id required' }, { status: 400 })

  const { data: child } = await supabase
    .from('children')
    .select('*')
    .eq('id', child_id)
    .single()

  if (!child) return NextResponse.json({ error: 'Child not found' }, { status: 404 })

  // Fetch recent incidents (last 90 days)
  const ninetyDaysAgo = new Date()
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90)

  const { data: incidents } = await supabase
    .from('incidents')
    .select('*')
    .eq('child_id', child_id)
    .gte('occurred_at', ninetyDaysAgo.toISOString())
    .order('occurred_at', { ascending: false })

  const start = Date.now()
  const assessment = await assessChildRisk(child, incidents || [])
  const latency = Date.now() - start

  // Update child risk data
  await supabase
    .from('children')
    .update({
      risk_level: assessment.risk_level,
      ai_risk_score: assessment.risk_score,
      ai_profile_summary: assessment.summary,
      risk_factors: assessment.risk_factors,
      ai_risk_updated_at: new Date().toISOString(),
    })
    .eq('id', child_id)

  // Alert managers if high/critical risk detected (non-blocking)
  if (['high', 'critical'].includes(assessment.risk_level)) {
    void (async () => {
      try {
        const { data: managers } = await supabase
          .from('users')
          .select('full_name, email')
          .eq('tenant_id', userData.tenant_id)
          .in('role', ['admin', 'manager'])
          .eq('is_active', true)

        if (managers?.length) {
          await sendRiskAlertEmail({
            child_id: child_id,
            child_name: `${child.first_name} ${child.last_name}`,
            child_reference: child.reference_number,
            risk_level: assessment.risk_level,
            risk_score: assessment.risk_score,
            risk_factors: assessment.risk_factors,
            recommendations: assessment.recommendations,
            recipients: managers.map((m) => ({ email: m.email, name: m.full_name })),
          })
        }
      } catch (err) {
        console.error('[Email] Risk alert failed:', err)
      }
    })()
  }

  await supabase.from('ai_requests').insert({
    tenant_id: userData.tenant_id,
    requested_by: user.id,
    feature: 'risk_assessment',
    input_context: { child_id, incident_count: incidents?.length ?? 0 },
    model_used: process.env.OPENAI_MODEL || 'gpt-4o',
    response: assessment,
    child_id,
    related_resource_type: 'children',
    related_resource_id: child_id,
    status: 'success',
    latency_ms: latency,
  })

  return NextResponse.json(assessment)
}

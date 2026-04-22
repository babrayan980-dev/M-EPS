import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateSocialReport } from '@/lib/ai/openai'
import { z } from 'zod'

const Schema = z.object({
  child_id: z.string().uuid(),
  period_from: z.string(),
  period_to: z.string(),
})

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

  const body = await request.json()
  const parsed = Schema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  const { child_id, period_from, period_to } = parsed.data

  const [childResult, incidentsResult, careLogsResult] = await Promise.all([
    supabase.from('children').select('*').eq('id', child_id).single(),
    supabase.from('incidents').select('*').eq('child_id', child_id)
      .gte('occurred_at', period_from).lte('occurred_at', period_to),
    supabase.from('care_logs').select('*').eq('child_id', child_id)
      .gte('log_date', period_from).lte('log_date', period_to),
  ])

  if (!childResult.data) return NextResponse.json({ error: 'Child not found' }, { status: 404 })

  const start = Date.now()
  const report = await generateSocialReport(
    childResult.data,
    { from: period_from, to: period_to },
    {
      incidents: incidentsResult.data || [],
      careLogs: careLogsResult.data || [],
    }
  )
  const latency = Date.now() - start

  await supabase.from('ai_requests').insert({
    tenant_id: userData.tenant_id,
    requested_by: user.id,
    feature: 'report_generation',
    input_context: { child_id, period_from, period_to },
    model_used: process.env.OPENAI_MODEL || 'gpt-4o',
    response: report,
    child_id,
    status: 'success',
    latency_ms: latency,
  })

  return NextResponse.json(report)
}

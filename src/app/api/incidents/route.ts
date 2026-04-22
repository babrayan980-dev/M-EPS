import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { triggerWorkflow } from '@/lib/workflows/n8n'
import { estimateSeverityFromCategory } from '@/lib/ai/openai'
import { generateReference } from '@/utils'
import { sendIncidentCreatedEmail, sendIncidentEscalatedEmail } from '@/lib/email/send'
import { notifyAdminIncidentCreated } from '@/lib/email/admin-notify'
import { z } from 'zod'

const CreateIncidentSchema = z.object({
  child_id: z.string().uuid(),
  title: z.string().min(5).max(200),
  description: z.string().min(10),
  category: z.string(),
  subcategory: z.string().optional(),
  occurred_at: z.string().datetime(),
  location: z.string().optional(),
  witnesses: z.array(z.string()).optional(),
  involved_parties: z.array(z.string()).optional(),
  is_recurring: z.boolean().default(false),
  related_incident_ids: z.array(z.string().uuid()).optional(),
})

export async function GET(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const page = parseInt(searchParams.get('page') || '1')
  const perPage = Math.min(parseInt(searchParams.get('per_page') || '20'), 100)
  const status = searchParams.get('status')
  const severity = searchParams.get('severity')
  const childId = searchParams.get('child_id')
  const search = searchParams.get('search')
  const from = (page - 1) * perPage

  let query = supabase
    .from('incidents')
    .select(`
      *,
      child:children(id, first_name, last_name, reference_number),
      reporter:users!incidents_reported_by_fkey(id, full_name, role),
      assignee:users!incidents_assigned_to_fkey(id, full_name, role)
    `, { count: 'exact' })
    .order('occurred_at', { ascending: false })
    .range(from, from + perPage - 1)

  if (status) query = query.eq('status', status)
  if (severity) query = query.eq('severity', severity)
  if (childId) query = query.eq('child_id', childId)
  if (search) query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`)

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
  const parsed = CreateIncidentSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  const { data: userData } = await supabase
    .from('users')
    .select('tenant_id, role, full_name, email')
    .eq('id', user.id)
    .single()

  if (!userData) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const severity = estimateSeverityFromCategory(parsed.data.category, parsed.data.is_recurring)

  const { data: incident, error } = await supabase
    .from('incidents')
    .insert({
      ...parsed.data,
      tenant_id: userData.tenant_id,
      reported_by: user.id,
      reference_number: generateReference('INC'),
      severity,
      severity_score: getSeverityScore(severity),
      status: 'open',
    })
    .select(`
      *,
      child:children(id, first_name, last_name, primary_educator_id, social_worker_id),
      reporter:users!incidents_reported_by_fkey(full_name, email)
    `)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // ── Email notifications (non-blocking) ──────────────────────
  void dispatchIncidentEmails(supabase, incident, userData.tenant_id, severity)

  // ── Admin notification via Resend ────────────────────────────
  void notifyAdminIncidentCreated({
    incident_id: incident.id,
    title: incident.title,
    category: incident.category,
    severity,
    child_name: incident.child
      ? `${incident.child.first_name} ${incident.child.last_name}`
      : 'Enfant inconnu',
    reported_by_name: userData.full_name ?? 'Inconnu',
    occurred_at: incident.occurred_at,
  }).catch((err) => console.error('[Resend] Incident admin notify failed:', err))

  // ── n8n workflow trigger ─────────────────────────────────────
  void triggerWorkflow('incident.created', userData.tenant_id, {
    incident_id: incident.id,
    child_id: incident.child_id,
    severity: incident.severity,
    reported_by: user.id,
  })

  return NextResponse.json(incident, { status: 201 })
}

async function dispatchIncidentEmails(
  supabase: Awaited<ReturnType<typeof createClient>>,
  incident: any,
  tenantId: string,
  severity: string
) {
  try {
    const child = incident.child
    const childName = child ? `${child.first_name} ${child.last_name}` : 'Enfant inconnu'
    const reporterName = incident.reporter?.full_name || 'Inconnu'

    // Collect recipients based on severity level
    const recipientIds: string[] = []

    if (['level_1'].includes(severity) && child?.primary_educator_id) {
      recipientIds.push(child.primary_educator_id)
    }

    if (['level_2', 'level_3', 'level_4'].includes(severity)) {
      // Fetch managers and social workers
      const { data: staff } = await supabase
        .from('users')
        .select('id, full_name, email')
        .eq('tenant_id', tenantId)
        .in('role', severity === 'level_2' ? ['manager', 'social_worker'] : ['admin', 'manager', 'social_worker', 'committee_member'])
        .eq('is_active', true)

      staff?.forEach((s) => recipientIds.push(s.id))
    }

    if (recipientIds.length === 0) return

    const { data: recipients } = await supabase
      .from('users')
      .select('full_name, email')
      .in('id', Array.from(new Set(recipientIds)))
      .eq('is_active', true)

    if (!recipients?.length) return

    const emailRecipients = recipients.map((r) => ({ email: r.email, name: r.full_name }))

    await sendIncidentCreatedEmail({
      incident_id: incident.id,
      incident_reference: incident.reference_number,
      incident_title: incident.title,
      child_name: childName,
      severity,
      category: incident.category,
      occurred_at: incident.occurred_at,
      location: incident.location,
      reporter_name: reporterName,
      recipients: emailRecipients,
    })

    // Extra escalation email for L3/L4
    if (['level_3', 'level_4'].includes(severity)) {
      await sendIncidentEscalatedEmail({
        incident_id: incident.id,
        incident_reference: incident.reference_number,
        incident_title: incident.title,
        child_name: childName,
        severity,
        committee_type: severity === 'level_4' ? 'Commission d\'urgence' : 'Commission disciplinaire',
        recipients: emailRecipients,
      })
    }
  } catch (err) {
    console.error('[Email] Incident notification failed:', err)
  }
}

function getSeverityScore(severity: string): number {
  const scores = { level_1: 10, level_2: 30, level_3: 60, level_4: 90 }
  return scores[severity as keyof typeof scores] ?? 10
}

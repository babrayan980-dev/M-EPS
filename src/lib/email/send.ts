// ============================================================
// EPS BAB-RAY-AN | High-level email dispatch functions
// Each function fetches the required user emails from Supabase
// then calls the Brevo client with the appropriate template.
// ============================================================

import { sendEmail, sendBulkEmails, type EmailRecipient } from './brevo'
import {
  welcomeTemplate,
  incidentCreatedTemplate,
  incidentEscalatedTemplate,
  committeeScheduledTemplate,
  committeeDecisionTemplate,
  taskAssignedTemplate,
  taskOverdueTemplate,
  placementStatusTemplate,
  pvpMilestoneOverdueTemplate,
  riskAlertTemplate,
  reportReadyTemplate,
} from './templates'
import { formatDateTime, formatDate } from '@/utils'

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://eps-babayan.org'

// ─── Helpers ─────────────────────────────────────────────────

function incidentUrl(id: string) { return `${APP_URL}/dashboard/discipline/${id}` }
function committeeUrl(id: string) { return `${APP_URL}/dashboard/committees/${id}` }
function taskUrl(id: string) { return `${APP_URL}/dashboard/tasks/${id}` }
function placementUrl(id: string) { return `${APP_URL}/dashboard/placement/${id}` }
function pvpUrl(id: string) { return `${APP_URL}/dashboard/pvp/${id}` }
function childUrl(id: string) { return `${APP_URL}/dashboard/children/${id}` }

function daysOverdue(dateStr: string): number {
  const due = new Date(dateStr)
  const today = new Date()
  return Math.max(0, Math.floor((today.getTime() - due.getTime()) / 86_400_000))
}

// ─── Welcome ─────────────────────────────────────────────────

export async function sendWelcomeEmail(params: {
  email: string
  full_name: string
  role: string
  temp_password: string
}) {
  return sendEmail({
    to: { email: params.email, name: params.full_name },
    subject: 'Bienvenue sur EPS Bab-Ray-An — Vos identifiants',
    htmlContent: welcomeTemplate({
      full_name: params.full_name,
      role: params.role,
      temp_password: params.temp_password,
      login_url: `${APP_URL}/login`,
    }),
    tags: ['welcome', 'onboarding'],
  })
}

// ─── Incident ────────────────────────────────────────────────

export async function sendIncidentCreatedEmail(params: {
  incident_id: string
  incident_reference: string
  incident_title: string
  child_name: string
  severity: string
  category: string
  occurred_at: string
  location?: string
  reporter_name: string
  recipients: EmailRecipient[]
}) {
  const routingMap: Record<string, string> = {
    level_1: 'Éducateur référent — traitement direct',
    level_2: 'Chef de service + Assistante Sociale — coordination requise',
    level_3: 'Commission disciplinaire — dossier à instruire',
    level_4: 'Commission d\'urgence — action immédiate',
  }

  const htmlContent = incidentCreatedTemplate({
    recipient_name: '{{recipient_name}}',
    child_name: params.child_name,
    incident_title: params.incident_title,
    incident_reference: params.incident_reference,
    severity: params.severity,
    category: params.category,
    occurred_at: formatDateTime(params.occurred_at),
    location: params.location,
    reported_by: params.reporter_name,
    incident_url: incidentUrl(params.incident_id),
    routing_info: routingMap[params.severity] || '',
  })

  return Promise.allSettled(
    params.recipients.map((r) =>
      sendEmail({
        to: r,
        subject: `[${params.severity.replace('_', ' ').toUpperCase()}] Incident — ${params.child_name}`,
        htmlContent: htmlContent.replace('{{recipient_name}}', r.name || r.email),
        tags: ['incident', params.severity],
      })
    )
  )
}

export async function sendIncidentEscalatedEmail(params: {
  incident_id: string
  incident_reference: string
  incident_title: string
  child_name: string
  severity: string
  committee_type: string
  recipients: EmailRecipient[]
}) {
  return Promise.allSettled(
    params.recipients.map((r) =>
      sendEmail({
        to: r,
        subject: `🚨 Escalade commission — ${params.child_name} (${params.incident_reference})`,
        htmlContent: incidentEscalatedTemplate({
          recipient_name: r.name || r.email,
          child_name: params.child_name,
          incident_title: params.incident_title,
          incident_reference: params.incident_reference,
          severity: params.severity,
          committee_type: params.committee_type,
          incident_url: incidentUrl(params.incident_id),
        }),
        tags: ['incident', 'escalation'],
      })
    )
  )
}

// ─── Committee ───────────────────────────────────────────────

export async function sendCommitteeScheduledEmail(params: {
  committee_id: string
  committee_reference: string
  committee_type: string
  child_name: string
  scheduled_at: string
  location?: string
  is_virtual: boolean
  meeting_link?: string
  agenda: string[]
  convened_by_name: string
  recipients: EmailRecipient[]
}) {
  return Promise.allSettled(
    params.recipients.map((r) =>
      sendEmail({
        to: r,
        subject: `📅 Commission convoquée — ${params.committee_type} — ${params.child_name}`,
        htmlContent: committeeScheduledTemplate({
          recipient_name: r.name || r.email,
          child_name: params.child_name,
          committee_type: params.committee_type,
          committee_reference: params.committee_reference,
          scheduled_at: formatDateTime(params.scheduled_at),
          location: params.location,
          is_virtual: params.is_virtual,
          meeting_link: params.meeting_link,
          agenda: params.agenda,
          convened_by: params.convened_by_name,
          committee_url: committeeUrl(params.committee_id),
        }),
        tags: ['committee', 'scheduled'],
      })
    )
  )
}

export async function sendCommitteeDecisionEmail(params: {
  committee_id: string
  committee_type: string
  child_name: string
  decision_title: string
  decision_description: string
  decision_status: string
  effective_date?: string
  decided_at: string
  recipients: EmailRecipient[]
}) {
  return Promise.allSettled(
    params.recipients.map((r) =>
      sendEmail({
        to: r,
        subject: `Commission — Décision rendue — ${params.child_name}`,
        htmlContent: committeeDecisionTemplate({
          recipient_name: r.name || r.email,
          child_name: params.child_name,
          committee_type: params.committee_type,
          decision_title: params.decision_title,
          decision_description: params.decision_description,
          decision_status: params.decision_status,
          effective_date: params.effective_date ? formatDate(params.effective_date) : undefined,
          decided_at: formatDateTime(params.decided_at),
          committee_url: committeeUrl(params.committee_id),
        }),
        tags: ['committee', 'decision'],
      })
    )
  )
}

// ─── Tasks ───────────────────────────────────────────────────

export async function sendTaskAssignedEmail(params: {
  task_id: string
  task_title: string
  task_description?: string
  task_type: string
  priority: string
  due_date?: string
  child_name?: string
  assigned_by_name: string
  recipient: EmailRecipient
}) {
  return sendEmail({
    to: params.recipient,
    subject: `Tâche assignée: ${params.task_title}`,
    htmlContent: taskAssignedTemplate({
      recipient_name: params.recipient.name || params.recipient.email,
      task_title: params.task_title,
      task_description: params.task_description,
      task_type: params.task_type,
      priority: params.priority,
      due_date: params.due_date ? formatDate(params.due_date) : undefined,
      child_name: params.child_name,
      assigned_by: params.assigned_by_name,
      task_url: taskUrl(params.task_id),
    }),
    tags: ['task', 'assigned'],
  })
}

export async function sendTaskOverdueEmail(params: {
  task_id: string
  task_title: string
  due_date: string
  child_name?: string
  recipient: EmailRecipient
}) {
  const days = daysOverdue(params.due_date)
  return sendEmail({
    to: params.recipient,
    subject: `⏰ Tâche en retard (${days}j) — ${params.task_title}`,
    htmlContent: taskOverdueTemplate({
      recipient_name: params.recipient.name || params.recipient.email,
      task_title: params.task_title,
      due_date: formatDate(params.due_date),
      days_overdue: days,
      child_name: params.child_name,
      task_url: taskUrl(params.task_id),
    }),
    tags: ['task', 'overdue'],
  })
}

// ─── Placement ───────────────────────────────────────────────

export async function sendPlacementStatusEmail(params: {
  placement_id: string
  placement_reference: string
  child_name: string
  old_status: string
  new_status: string
  placement_type: string
  updated_by_name: string
  notes?: string
  recipients: EmailRecipient[]
}) {
  return Promise.allSettled(
    params.recipients.map((r) =>
      sendEmail({
        to: r,
        subject: `Placement mis à jour — ${params.child_name} → ${params.new_status.replace(/_/g, ' ')}`,
        htmlContent: placementStatusTemplate({
          recipient_name: r.name || r.email,
          child_name: params.child_name,
          placement_reference: params.placement_reference,
          old_status: params.old_status,
          new_status: params.new_status,
          placement_type: params.placement_type,
          updated_by: params.updated_by_name,
          placement_url: placementUrl(params.placement_id),
          notes: params.notes,
        }),
        tags: ['placement', 'status'],
      })
    )
  )
}

// ─── PVP ─────────────────────────────────────────────────────

export async function sendPVPMilestoneOverdueEmail(params: {
  pvp_id: string
  child_name: string
  milestone_title: string
  category: string
  target_date: string
  recipient: EmailRecipient
}) {
  const days = daysOverdue(params.target_date)
  return sendEmail({
    to: params.recipient,
    subject: `🎯 Jalon PVP en retard — ${params.child_name}`,
    htmlContent: pvpMilestoneOverdueTemplate({
      recipient_name: params.recipient.name || params.recipient.email,
      child_name: params.child_name,
      milestone_title: params.milestone_title,
      category: params.category,
      target_date: formatDate(params.target_date),
      days_overdue: days,
      pvp_url: pvpUrl(params.pvp_id),
    }),
    tags: ['pvp', 'milestone', 'overdue'],
  })
}

// ─── AI Risk Alert ───────────────────────────────────────────

export async function sendRiskAlertEmail(params: {
  child_id: string
  child_name: string
  child_reference: string
  risk_level: string
  risk_score: number
  risk_factors: string[]
  recommendations: string[]
  recipients: EmailRecipient[]
}) {
  // Only send for high/critical
  if (!['high', 'critical'].includes(params.risk_level)) return

  return Promise.allSettled(
    params.recipients.map((r) =>
      sendEmail({
        to: r,
        subject: `${params.risk_level === 'critical' ? '🚨 CRITIQUE' : '⚠ Alerte'} — Risque élevé — ${params.child_name}`,
        htmlContent: riskAlertTemplate({
          recipient_name: r.name || r.email,
          child_name: params.child_name,
          child_reference: params.child_reference,
          risk_level: params.risk_level,
          risk_score: params.risk_score,
          risk_factors: params.risk_factors,
          recommendations: params.recommendations,
          child_url: childUrl(params.child_id),
        }),
        tags: ['ai', 'risk-alert', params.risk_level],
      })
    )
  )
}

// ─── Report ready ────────────────────────────────────────────

export async function sendReportReadyEmail(params: {
  recipient: EmailRecipient
  child_name: string
  report_title: string
  period_from: string
  period_to: string
  report_url: string
}) {
  return sendEmail({
    to: params.recipient,
    subject: `Rapport disponible — ${params.child_name}`,
    htmlContent: reportReadyTemplate({
      recipient_name: params.recipient.name || params.recipient.email,
      child_name: params.child_name,
      report_title: params.report_title,
      period: `${formatDate(params.period_from)} au ${formatDate(params.period_to)}`,
      generated_at: formatDateTime(new Date().toISOString()),
      report_url: params.report_url,
    }),
    tags: ['report'],
  })
}

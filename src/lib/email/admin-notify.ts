import { sendResendEmail } from './resend'

const ADMIN_EMAIL = process.env.RESEND_ADMIN_EMAIL ?? 'rsebbani@myspace.boats'
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? ''

function adminWrap(title: string, color: string, body: string): string {
  return `
<div style="font-family:sans-serif;max-width:640px;margin:0 auto;background:#f8fafc;padding:24px;">
  <div style="background:${color};padding:14px 20px;border-radius:10px 10px 0 0;">
    <p style="margin:0;color:#fff;font-size:16px;font-weight:700;">${title}</p>
  </div>
  <div style="background:#fff;padding:24px;border-radius:0 0 10px 10px;border:1px solid #e2e8f0;border-top:none;">
    ${body}
    <p style="color:#94a3b8;font-size:11px;margin-top:24px;border-top:1px solid #f1f5f9;padding-top:12px;">
      EPS Bab-Ray-An — Notification système — Données confidentielles
    </p>
  </div>
</div>`.trim()
}

function row(label: string, value: string): string {
  return `<tr>
    <td style="padding:7px 10px;color:#64748b;font-size:13px;width:160px;white-space:nowrap;">${label}</td>
    <td style="padding:7px 10px;font-size:13px;font-weight:600;">${value}</td>
  </tr>`
}

function table(rows: string): string {
  return `<table style="width:100%;border-collapse:collapse;margin:16px 0;background:#f8fafc;border-radius:8px;">${rows}</table>`
}

function link(href: string, label: string): string {
  return `<a href="${APP_URL}${href}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;padding:10px 20px;border-radius:8px;font-weight:600;font-size:13px;margin-top:16px;">${label}</a>`
}

// ── Child ────────────────────────────────────────────────────────────────────

export async function notifyAdminChildCreated(data: {
  reference: string
  first_name: string
  last_name: string
  date_of_birth: string
  status: string
  created_by_name: string
  child_id: string
}) {
  const html = adminWrap(
    '👶 Nouveau dossier enfant créé',
    '#0ea5e9',
    `<p style="margin-top:0;">Un nouveau dossier enfant vient d'être créé.</p>
    ${table([
      row('Référence', data.reference),
      row('Nom', `${data.first_name} ${data.last_name}`),
      row('Date de naissance', data.date_of_birth),
      row('Statut', data.status),
      row('Créé par', data.created_by_name),
    ].join(''))}
    ${link(`/dashboard/children/${data.child_id}`, 'Voir le dossier')}`,
  )

  return sendResendEmail({
    to: ADMIN_EMAIL,
    subject: `[EPS] Nouveau dossier — ${data.first_name} ${data.last_name} (${data.reference})`,
    html,
    tags: [{ name: 'type', value: 'child_created' }],
  })
}

// ── Incident ─────────────────────────────────────────────────────────────────

export async function notifyAdminIncidentCreated(data: {
  incident_id: string
  title: string
  category: string
  severity: string
  child_name: string
  reported_by_name: string
  occurred_at: string
}) {
  const severityColor: Record<string, string> = {
    level_1: '#22c55e',
    level_2: '#f59e0b',
    level_3: '#ef4444',
    level_4: '#7c3aed',
  }
  const color = severityColor[data.severity] ?? '#64748b'

  const html = adminWrap(
    '⚠️ Nouvel incident signalé',
    color,
    `<p style="margin-top:0;">Un incident a été enregistré dans le système.</p>
    ${table([
      row('Titre', data.title),
      row('Catégorie', data.category),
      row('Sévérité', data.severity.replace('_', ' ').toUpperCase()),
      row('Enfant concerné', data.child_name),
      row('Signalé par', data.reported_by_name),
      row('Date', data.occurred_at),
    ].join(''))}
    ${link(`/dashboard/discipline/${data.incident_id}`, 'Voir l\'incident')}`,
  )

  return sendResendEmail({
    to: ADMIN_EMAIL,
    subject: `[EPS] Incident ${data.severity.toUpperCase()} — ${data.child_name} — ${data.title}`,
    html,
    tags: [{ name: 'type', value: 'incident_created' }],
  })
}

// ── Committee ────────────────────────────────────────────────────────────────

export async function notifyAdminCommitteeScheduled(data: {
  committee_id: string
  committee_type: string
  child_name: string
  scheduled_at: string
  convened_by_name: string
  member_count: number
}) {
  const html = adminWrap(
    '📋 Commission convoquée',
    '#8b5cf6',
    `<p style="margin-top:0;">Une commission vient d'être planifiée.</p>
    ${table([
      row('Type', data.committee_type),
      row('Enfant concerné', data.child_name),
      row('Date prévue', data.scheduled_at),
      row('Convoquée par', data.convened_by_name),
      row('Membres invités', String(data.member_count)),
    ].join(''))}
    ${link(`/dashboard/committees/${data.committee_id}`, 'Voir la commission')}`,
  )

  return sendResendEmail({
    to: ADMIN_EMAIL,
    subject: `[EPS] Commission ${data.committee_type} — ${data.child_name} — ${data.scheduled_at}`,
    html,
    tags: [{ name: 'type', value: 'committee_scheduled' }],
  })
}

// ── Task ─────────────────────────────────────────────────────────────────────

export async function notifyAdminTaskCreated(data: {
  task_id: string
  title: string
  priority: string
  due_date?: string
  assigned_to_name?: string
  created_by_name: string
  child_name?: string
}) {
  const html = adminWrap(
    '✅ Nouvelle tâche créée',
    '#10b981',
    `<p style="margin-top:0;">Une nouvelle tâche a été ajoutée au système.</p>
    ${table([
      row('Titre', data.title),
      row('Priorité', data.priority),
      ...(data.due_date ? [row('Échéance', data.due_date)] : []),
      ...(data.assigned_to_name ? [row('Assignée à', data.assigned_to_name)] : []),
      ...(data.child_name ? [row('Enfant', data.child_name)] : []),
      row('Créée par', data.created_by_name),
    ].join(''))}
    ${link(`/dashboard/tasks`, 'Voir les tâches')}`,
  )

  return sendResendEmail({
    to: ADMIN_EMAIL,
    subject: `[EPS] Nouvelle tâche — ${data.title} (priorité: ${data.priority})`,
    html,
    tags: [{ name: 'type', value: 'task_created' }],
  })
}

// ── Placement ────────────────────────────────────────────────────────────────

export async function notifyAdminPlacementCreated(data: {
  placement_id: string
  placement_type: string
  child_name: string
  proposed_structure: string
  requested_by_name: string
  urgency?: string
}) {
  const html = adminWrap(
    '🏠 Nouveau dossier de placement',
    '#f59e0b',
    `<p style="margin-top:0;">Un nouveau dossier de placement a été ouvert.</p>
    ${table([
      row('Type', data.placement_type),
      row('Enfant', data.child_name),
      row('Structure proposée', data.proposed_structure),
      row('Demandé par', data.requested_by_name),
      ...(data.urgency ? [row('Urgence', data.urgency)] : []),
    ].join(''))}
    ${link(`/dashboard/placement/${data.placement_id}`, 'Voir le dossier')}`,
  )

  return sendResendEmail({
    to: ADMIN_EMAIL,
    subject: `[EPS] Placement ${data.placement_type} — ${data.child_name}`,
    html,
    tags: [{ name: 'type', value: 'placement_created' }],
  })
}

// ── Life Project (PVP) ───────────────────────────────────────────────────────

export async function notifyAdminLifeProjectCreated(data: {
  project_id: string
  title: string
  child_name: string
  project_type: string
  target_date?: string
  created_by_name: string
}) {
  const html = adminWrap(
    '🌟 Nouveau projet de vie (PVP)',
    '#6366f1',
    `<p style="margin-top:0;">Un nouveau projet de vie personnalisé vient d'être créé.</p>
    ${table([
      row('Titre', data.title),
      row('Enfant', data.child_name),
      row('Type', data.project_type),
      ...(data.target_date ? [row('Date cible', data.target_date)] : []),
      row('Créé par', data.created_by_name),
    ].join(''))}
    ${link(`/dashboard/pvp/${data.project_id}`, 'Voir le projet')}`,
  )

  return sendResendEmail({
    to: ADMIN_EMAIL,
    subject: `[EPS] PVP créé — ${data.title} — ${data.child_name}`,
    html,
    tags: [{ name: 'type', value: 'life_project_created' }],
  })
}

// ── User Invitation ──────────────────────────────────────────────────────────

export async function notifyAdminUserInvited(data: {
  email: string
  full_name: string
  role: string
  invited_by_name: string
}) {
  const html = adminWrap(
    '👤 Nouvel utilisateur invité',
    '#64748b',
    `<p style="margin-top:0;">Un nouvel utilisateur a été invité sur la plateforme.</p>
    ${table([
      row('Nom', data.full_name),
      row('Email', data.email),
      row('Rôle', data.role),
      row('Invité par', data.invited_by_name),
    ].join(''))}
    ${link(`/dashboard/settings/users`, 'Gérer les utilisateurs')}`,
  )

  return sendResendEmail({
    to: ADMIN_EMAIL,
    subject: `[EPS] Invitation — ${data.full_name} (${data.role})`,
    html,
    tags: [{ name: 'type', value: 'user_invited' }],
  })
}

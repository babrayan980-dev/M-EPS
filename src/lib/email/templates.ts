// ============================================================
// EPS BAB-RAY-AN | Email HTML Templates
// All templates are self-contained (inline CSS for email clients)
// ============================================================

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://eps-babayan.org'
const PRIMARY = '#2563eb'
const DANGER = '#dc2626'
const WARNING = '#d97706'
const SUCCESS = '#16a34a'
const PURPLE = '#7c3aed'

// ─── Shared wrapper ───────────────────────────────────────────

function wrap(content: string, preheader = ''): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>EPS Bab-Ray-An</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  ${preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${preheader}</div>` : ''}
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

          <!-- HEADER -->
          <tr>
            <td style="background:${PRIMARY};padding:24px 32px;border-radius:12px 12px 0 0;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <div style="display:inline-flex;align-items:center;gap:10px;">
                      <div style="background:white;border-radius:8px;padding:6px 10px;font-weight:800;font-size:14px;color:${PRIMARY};letter-spacing:0.5px;">EPS</div>
                      <span style="color:white;font-size:16px;font-weight:600;">Bab-Ray-An</span>
                    </div>
                  </td>
                  <td align="right">
                    <span style="color:rgba(255,255,255,0.7);font-size:12px;">Plateforme de protection de l'enfance</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- BODY -->
          <tr>
            <td style="background:white;padding:32px;">
              ${content}
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:20px 32px;border-radius:0 0 12px 12px;text-align:center;">
              <p style="margin:0;font-size:12px;color:#94a3b8;">
                EPS Bab-Ray-An · Données confidentielles · Usage réservé au personnel autorisé
              </p>
              <p style="margin:6px 0 0;font-size:12px;color:#94a3b8;">
                <a href="${APP_URL}" style="color:${PRIMARY};text-decoration:none;">Accéder à la plateforme</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function btn(label: string, url: string, color = PRIMARY): string {
  return `<a href="${url}" style="display:inline-block;background:${color};color:white;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600;margin-top:20px;">${label}</a>`
}

function badge(text: string, color: string, bg: string): string {
  return `<span style="display:inline-block;background:${bg};color:${color};font-size:11px;font-weight:600;padding:3px 10px;border-radius:999px;">${text}</span>`
}

function infoRow(label: string, value: string): string {
  return `<tr>
    <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px;color:#64748b;width:140px;vertical-align:top;">${label}</td>
    <td style="padding:8px 0;border-bottom:1px solid #f1f5f9;font-size:13px;color:#1e293b;font-weight:500;">${value}</td>
  </tr>`
}

const SEVERITY_LABELS: Record<string, { label: string; color: string; bg: string }> = {
  level_1: { label: 'Niveau 1 — Mineur', color: '#166534', bg: '#dcfce7' },
  level_2: { label: 'Niveau 2 — Modéré', color: '#92400e', bg: '#fef3c7' },
  level_3: { label: 'Niveau 3 — Grave', color: '#9a3412', bg: '#ffedd5' },
  level_4: { label: 'Niveau 4 — Critique', color: '#7f1d1d', bg: '#fee2e2' },
}

const ROUTING_LABELS: Record<string, string> = {
  level_1: 'Éducateur référent',
  level_2: 'Chef de service + Assistante Sociale',
  level_3: 'Commission disciplinaire',
  level_4: 'Commission d\'urgence immédiate',
}

// ─── TEMPLATES ────────────────────────────────────────────────

/** Bienvenue — nouveau compte */
export function welcomeTemplate(params: {
  full_name: string
  role: string
  temp_password: string
  login_url: string
}): string {
  return wrap(`
    <h2 style="margin:0 0 8px;font-size:22px;color:#1e293b;">Bienvenue, ${params.full_name} 👋</h2>
    <p style="margin:0 0 24px;font-size:14px;color:#64748b;">Votre compte a été créé sur la plateforme EPS Bab-Ray-An.</p>

    <table cellpadding="0" cellspacing="0" width="100%">
      ${infoRow('Rôle', params.role)}
      ${infoRow('Email', params.login_url)}
      ${infoRow('Mot de passe temporaire', `<code style="background:#f1f5f9;padding:2px 8px;border-radius:4px;font-family:monospace;">${params.temp_password}</code>`)}
    </table>

    <div style="background:#fef3c7;border-left:4px solid ${WARNING};padding:14px 16px;border-radius:0 8px 8px 0;margin-top:20px;">
      <p style="margin:0;font-size:13px;color:#92400e;">
        <strong>⚠ Sécurité :</strong> Veuillez modifier votre mot de passe dès votre première connexion.
      </p>
    </div>

    ${btn('Accéder à la plateforme', params.login_url)}
  `, `Votre compte EPS Bab-Ray-An est prêt`)
}

/** Incident créé — notifie le destinataire selon le niveau */
export function incidentCreatedTemplate(params: {
  recipient_name: string
  child_name: string
  incident_title: string
  incident_reference: string
  severity: string
  category: string
  occurred_at: string
  location?: string
  reported_by: string
  incident_url: string
  routing_info: string
}): string {
  const sev = SEVERITY_LABELS[params.severity] || { label: params.severity, color: '#1e293b', bg: '#f1f5f9' }

  return wrap(`
    <div style="margin-bottom:20px;">
      ${badge(sev.label, sev.color, sev.bg)}
    </div>

    <h2 style="margin:0 0 6px;font-size:20px;color:#1e293b;">Nouvel incident déclaré</h2>
    <p style="margin:0 0 24px;font-size:14px;color:#64748b;">Bonjour ${params.recipient_name}, un incident vous a été assigné.</p>

    <div style="background:#f8fafc;border-radius:10px;padding:20px;margin-bottom:20px;">
      <p style="margin:0 0 12px;font-size:13px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.5px;">Détails de l'incident</p>
      <table cellpadding="0" cellspacing="0" width="100%">
        ${infoRow('Référence', `<code style="font-family:monospace;font-size:12px;">${params.incident_reference}</code>`)}
        ${infoRow('Titre', params.incident_title)}
        ${infoRow('Enfant concerné', `<strong>${params.child_name}</strong>`)}
        ${infoRow('Catégorie', params.category)}
        ${infoRow('Date', params.occurred_at)}
        ${params.location ? infoRow('Lieu', params.location) : ''}
        ${infoRow('Déclaré par', params.reported_by)}
      </table>
    </div>

    <div style="background:#eff6ff;border-left:4px solid ${PRIMARY};padding:14px 16px;border-radius:0 8px 8px 0;">
      <p style="margin:0;font-size:13px;color:#1d4ed8;">
        <strong>Routage :</strong> ${params.routing_info}
      </p>
    </div>

    ${btn('Voir l\'incident', params.incident_url)}
  `, `Incident ${sev.label} — ${params.child_name}`)
}

/** Escalade vers commission (L3/L4) */
export function incidentEscalatedTemplate(params: {
  recipient_name: string
  child_name: string
  incident_title: string
  incident_reference: string
  severity: string
  committee_type: string
  incident_url: string
}): string {
  return wrap(`
    <div style="background:${DANGER};padding:16px 20px;border-radius:10px;margin-bottom:24px;">
      <p style="margin:0;color:white;font-size:15px;font-weight:700;">🚨 Incident escaladé en commission</p>
    </div>

    <p style="margin:0 0 16px;font-size:14px;color:#1e293b;">Bonjour <strong>${params.recipient_name}</strong>,</p>
    <p style="margin:0 0 24px;font-size:14px;color:#64748b;">
      Un incident de <strong>${SEVERITY_LABELS[params.severity]?.label || params.severity}</strong> impliquant
      <strong>${params.child_name}</strong> a été transmis à la <strong>${params.committee_type}</strong>.
      Une convocation vous parviendra prochainement.
    </p>

    <table cellpadding="0" cellspacing="0" width="100%">
      ${infoRow('Référence', params.incident_reference)}
      ${infoRow('Incident', params.incident_title)}
      ${infoRow('Enfant', params.child_name)}
      ${infoRow('Commission', params.committee_type)}
    </table>

    ${btn('Consulter le dossier', params.incident_url, DANGER)}
  `, `⚠ Escalade — ${params.child_name}`)
}

/** Commission convoquée */
export function committeeScheduledTemplate(params: {
  recipient_name: string
  child_name: string
  committee_type: string
  committee_reference: string
  scheduled_at: string
  location?: string
  is_virtual: boolean
  meeting_link?: string
  agenda: string[]
  convened_by: string
  committee_url: string
}): string {
  const agendaHtml = params.agenda.length
    ? `<ol style="margin:0;padding-left:20px;">${params.agenda.map((a) => `<li style="font-size:13px;color:#475569;margin-bottom:4px;">${a}</li>`).join('')}</ol>`
    : '<p style="font-size:13px;color:#94a3b8;margin:0;">Ordre du jour à définir</p>'

  return wrap(`
    <h2 style="margin:0 0 6px;font-size:20px;color:#1e293b;">Commission convoquée</h2>
    <p style="margin:0 0 24px;font-size:14px;color:#64748b;">Bonjour ${params.recipient_name}, votre présence est requise.</p>

    <div style="background:#f8fafc;border-radius:10px;padding:20px;margin-bottom:20px;">
      <table cellpadding="0" cellspacing="0" width="100%">
        ${infoRow('Référence', `<code style="font-family:monospace;font-size:12px;">${params.committee_reference}</code>`)}
        ${infoRow('Type', params.committee_type)}
        ${infoRow('Enfant', `<strong>${params.child_name}</strong>`)}
        ${infoRow('Date', `<strong style="color:${PRIMARY};">${params.scheduled_at}</strong>`)}
        ${params.is_virtual
          ? infoRow('Format', `Visioconférence${params.meeting_link ? ` — <a href="${params.meeting_link}" style="color:${PRIMARY};">Rejoindre</a>` : ''}`)
          : infoRow('Lieu', params.location || 'À définir')}
        ${infoRow('Convoqué par', params.convened_by)}
      </table>
    </div>

    <div style="background:#f8fafc;border-radius:10px;padding:16px 20px;margin-bottom:20px;">
      <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.5px;">Ordre du jour</p>
      ${agendaHtml}
    </div>

    ${btn('Accéder à la commission', params.committee_url)}
  `, `Commission ${params.committee_type} — ${params.scheduled_at}`)
}

/** Décision de commission */
export function committeeDecisionTemplate(params: {
  recipient_name: string
  child_name: string
  committee_type: string
  decision_title: string
  decision_description: string
  decision_status: string
  effective_date?: string
  decided_at: string
  committee_url: string
}): string {
  const isApproved = params.decision_status === 'approved'
  const color = isApproved ? SUCCESS : DANGER
  const statusLabel = isApproved ? '✓ Décision approuvée' : '✗ Décision rejetée'

  return wrap(`
    <div style="background:${isApproved ? '#dcfce7' : '#fee2e2'};padding:14px 20px;border-radius:10px;margin-bottom:24px;">
      <p style="margin:0;color:${color};font-size:15px;font-weight:700;">${statusLabel}</p>
    </div>

    <p style="margin:0 0 24px;font-size:14px;color:#64748b;">
      Bonjour <strong>${params.recipient_name}</strong>, la commission concernant <strong>${params.child_name}</strong> a rendu sa décision.
    </p>

    <div style="background:#f8fafc;border-radius:10px;padding:20px;margin-bottom:20px;">
      <table cellpadding="0" cellspacing="0" width="100%">
        ${infoRow('Décision', `<strong>${params.decision_title}</strong>`)}
        ${infoRow('Description', params.decision_description)}
        ${infoRow('Statut', badge(params.decision_status, isApproved ? '#166534' : '#7f1d1d', isApproved ? '#dcfce7' : '#fee2e2'))}
        ${params.effective_date ? infoRow('Date d\'effet', params.effective_date) : ''}
        ${infoRow('Prononcé le', params.decided_at)}
      </table>
    </div>

    ${btn('Voir les détails', params.committee_url, color)}
  `, `Décision commission — ${params.child_name}`)
}

/** Tâche assignée */
export function taskAssignedTemplate(params: {
  recipient_name: string
  task_title: string
  task_description?: string
  task_type: string
  priority: string
  due_date?: string
  child_name?: string
  assigned_by: string
  task_url: string
}): string {
  const priorityColors: Record<string, { color: string; bg: string }> = {
    urgent: { color: '#7f1d1d', bg: '#fee2e2' },
    high: { color: '#9a3412', bg: '#ffedd5' },
    medium: { color: '#1e40af', bg: '#dbeafe' },
    low: { color: '#166534', bg: '#dcfce7' },
  }
  const prio = priorityColors[params.priority] || priorityColors.medium

  return wrap(`
    <h2 style="margin:0 0 6px;font-size:20px;color:#1e293b;">Nouvelle tâche assignée</h2>
    <p style="margin:0 0 4px;font-size:14px;color:#64748b;">Bonjour ${params.recipient_name},</p>
    <p style="margin:0 0 24px;font-size:14px;color:#64748b;">Une nouvelle tâche vous a été assignée par <strong>${params.assigned_by}</strong>.</p>

    <div style="border:2px solid #e2e8f0;border-radius:10px;padding:20px;margin-bottom:20px;">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:12px;">
        <p style="margin:0;font-size:16px;font-weight:700;color:#1e293b;">${params.task_title}</p>
        ${badge(params.priority.toUpperCase(), prio.color, prio.bg)}
      </div>
      ${params.task_description ? `<p style="margin:0 0 16px;font-size:13px;color:#64748b;">${params.task_description}</p>` : ''}
      <table cellpadding="0" cellspacing="0" width="100%">
        ${infoRow('Type', params.task_type.replace(/_/g, ' '))}
        ${params.child_name ? infoRow('Enfant', `<strong>${params.child_name}</strong>`) : ''}
        ${params.due_date ? infoRow('Échéance', `<strong style="color:${DANGER};">${params.due_date}</strong>`) : ''}
      </table>
    </div>

    ${btn('Voir la tâche', params.task_url)}
  `, `Tâche assignée: ${params.task_title}`)
}

/** Tâche en retard */
export function taskOverdueTemplate(params: {
  recipient_name: string
  task_title: string
  due_date: string
  days_overdue: number
  child_name?: string
  task_url: string
}): string {
  return wrap(`
    <div style="background:#fee2e2;border-left:4px solid ${DANGER};padding:16px 20px;border-radius:0 10px 10px 0;margin-bottom:24px;">
      <p style="margin:0;color:${DANGER};font-size:15px;font-weight:700;">
        ⏰ Tâche en retard de ${params.days_overdue} jour${params.days_overdue > 1 ? 's' : ''}
      </p>
    </div>

    <p style="margin:0 0 24px;font-size:14px;color:#64748b;">
      Bonjour <strong>${params.recipient_name}</strong>, la tâche suivante est échue et nécessite votre attention.
    </p>

    <div style="background:#f8fafc;border-radius:10px;padding:20px;margin-bottom:20px;">
      <table cellpadding="0" cellspacing="0" width="100%">
        ${infoRow('Tâche', `<strong>${params.task_title}</strong>`)}
        ${params.child_name ? infoRow('Enfant', params.child_name) : ''}
        ${infoRow('Échéance', `<strong style="color:${DANGER};">${params.due_date}</strong>`)}
      </table>
    </div>

    ${btn('Traiter la tâche', params.task_url, DANGER)}
  `, `⏰ Tâche en retard — ${params.task_title}`)
}

/** Placement — changement de statut */
export function placementStatusTemplate(params: {
  recipient_name: string
  child_name: string
  placement_reference: string
  old_status: string
  new_status: string
  placement_type: string
  updated_by: string
  placement_url: string
  notes?: string
}): string {
  return wrap(`
    <h2 style="margin:0 0 6px;font-size:20px;color:#1e293b;">Mise à jour du dossier de placement</h2>
    <p style="margin:0 0 24px;font-size:14px;color:#64748b;">
      Bonjour <strong>${params.recipient_name}</strong>, le statut du dossier de placement de <strong>${params.child_name}</strong> a été mis à jour.
    </p>

    <div style="display:flex;align-items:center;gap:12px;margin-bottom:24px;padding:16px;background:#f8fafc;border-radius:10px;">
      <span style="background:#e2e8f0;color:#64748b;padding:6px 14px;border-radius:999px;font-size:13px;">${params.old_status.replace(/_/g, ' ')}</span>
      <span style="font-size:18px;color:${PRIMARY};">→</span>
      <span style="background:#dbeafe;color:#1d4ed8;padding:6px 14px;border-radius:999px;font-size:13px;font-weight:700;">${params.new_status.replace(/_/g, ' ')}</span>
    </div>

    <table cellpadding="0" cellspacing="0" width="100%">
      ${infoRow('Référence', `<code style="font-family:monospace;font-size:12px;">${params.placement_reference}</code>`)}
      ${infoRow('Enfant', `<strong>${params.child_name}</strong>`)}
      ${infoRow('Type', params.placement_type.replace(/_/g, ' '))}
      ${infoRow('Mis à jour par', params.updated_by)}
    </table>

    ${params.notes ? `<div style="background:#f8fafc;border-radius:10px;padding:16px;margin-top:16px;"><p style="margin:0;font-size:13px;color:#475569;">${params.notes}</p></div>` : ''}

    ${btn('Voir le dossier', params.placement_url, SUCCESS)}
  `, `Placement mis à jour — ${params.child_name}`)
}

/** PVP — jalon en retard */
export function pvpMilestoneOverdueTemplate(params: {
  recipient_name: string
  child_name: string
  milestone_title: string
  category: string
  target_date: string
  days_overdue: number
  pvp_url: string
}): string {
  return wrap(`
    <div style="background:#f3e8ff;border-left:4px solid ${PURPLE};padding:16px 20px;border-radius:0 10px 10px 0;margin-bottom:24px;">
      <p style="margin:0;color:${PURPLE};font-size:15px;font-weight:700;">
        🎯 Jalon PVP en retard — ${params.days_overdue} jour${params.days_overdue > 1 ? 's' : ''}
      </p>
    </div>

    <p style="margin:0 0 24px;font-size:14px;color:#64748b;">
      Bonjour <strong>${params.recipient_name}</strong>, le jalon suivant du projet de vie de <strong>${params.child_name}</strong> est en retard.
    </p>

    <table cellpadding="0" cellspacing="0" width="100%">
      ${infoRow('Jalon', `<strong>${params.milestone_title}</strong>`)}
      ${infoRow('Catégorie', params.category)}
      ${infoRow('Date cible', `<strong style="color:${DANGER};">${params.target_date}</strong>`)}
    </table>

    ${btn('Mettre à jour le PVP', params.pvp_url, PURPLE)}
  `, `Jalon PVP en retard — ${params.child_name}`)
}

/** Évaluation de risque IA — alerte niveau élevé/critique */
export function riskAlertTemplate(params: {
  recipient_name: string
  child_name: string
  child_reference: string
  risk_level: string
  risk_score: number
  risk_factors: string[]
  recommendations: string[]
  child_url: string
}): string {
  const isHigh = params.risk_level === 'high'
  const isCritical = params.risk_level === 'critical'
  const alertColor = isCritical ? DANGER : WARNING

  return wrap(`
    <div style="background:${isCritical ? '#fee2e2' : '#fef3c7'};border:2px solid ${alertColor};padding:16px 20px;border-radius:10px;margin-bottom:24px;">
      <p style="margin:0;color:${alertColor};font-size:15px;font-weight:800;">
        ${isCritical ? '🚨 ALERTE CRITIQUE' : '⚠ Alerte risque élevé'} — ${params.child_name}
      </p>
    </div>

    <p style="margin:0 0 16px;font-size:14px;color:#64748b;">
      Bonjour <strong>${params.recipient_name}</strong>, l'évaluation IA de <strong>${params.child_name}</strong> indique un niveau de risque <strong>${params.risk_level}</strong> (score: ${params.risk_score}/10).
    </p>

    ${params.risk_factors.length ? `
    <div style="background:#f8fafc;border-radius:10px;padding:16px 20px;margin-bottom:16px;">
      <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.5px;">Facteurs de risque identifiés</p>
      <ul style="margin:0;padding-left:18px;">
        ${params.risk_factors.map((f) => `<li style="font-size:13px;color:#475569;margin-bottom:4px;">${f}</li>`).join('')}
      </ul>
    </div>` : ''}

    ${params.recommendations.length ? `
    <div style="background:#eff6ff;border-radius:10px;padding:16px 20px;margin-bottom:20px;">
      <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:#1d4ed8;text-transform:uppercase;letter-spacing:0.5px;">Recommandations IA</p>
      <ul style="margin:0;padding-left:18px;">
        ${params.recommendations.map((r) => `<li style="font-size:13px;color:#1d4ed8;margin-bottom:4px;">${r}</li>`).join('')}
      </ul>
    </div>` : ''}

    ${btn('Voir le profil enfant', params.child_url, alertColor)}
  `, `⚠ Alerte risque — ${params.child_name}`)
}

/** Rapport généré — notification de disponibilité */
export function reportReadyTemplate(params: {
  recipient_name: string
  child_name: string
  report_title: string
  period: string
  generated_at: string
  report_url: string
}): string {
  return wrap(`
    <h2 style="margin:0 0 6px;font-size:20px;color:#1e293b;">Rapport disponible</h2>
    <p style="margin:0 0 24px;font-size:14px;color:#64748b;">
      Bonjour <strong>${params.recipient_name}</strong>, le rapport suivant a été généré et est disponible.
    </p>

    <div style="background:#f8fafc;border-radius:10px;padding:20px;margin-bottom:20px;">
      <table cellpadding="0" cellspacing="0" width="100%">
        ${infoRow('Rapport', `<strong>${params.report_title}</strong>`)}
        ${infoRow('Enfant', params.child_name)}
        ${infoRow('Période', params.period)}
        ${infoRow('Généré le', params.generated_at)}
      </table>
    </div>

    ${btn('Consulter le rapport', params.report_url)}
  `, `Rapport disponible — ${params.child_name}`)
}

const N8N_BASE_URL = process.env.N8N_WEBHOOK_BASE_URL || ''
const N8N_SECRET = process.env.N8N_WEBHOOK_SECRET || ''

export type WorkflowTrigger =
  | 'incident.created'
  | 'incident.escalated'
  | 'incident.status_changed'
  | 'sanction.created'
  | 'placement.status_changed'
  | 'placement.committee_required'
  | 'pvp.milestone_due'
  | 'pvp.status_changed'
  | 'committee.scheduled'
  | 'committee.decision_made'
  | 'child.risk_level_changed'
  | 'task.overdue'
  | 'document.generated'

interface WorkflowPayload {
  trigger: WorkflowTrigger
  tenant_id: string
  data: Record<string, unknown>
  timestamp: string
}

export async function triggerWorkflow(
  trigger: WorkflowTrigger,
  tenantId: string,
  data: Record<string, unknown>
): Promise<void> {
  if (!N8N_BASE_URL) return

  const payload: WorkflowPayload = {
    trigger,
    tenant_id: tenantId,
    data,
    timestamp: new Date().toISOString(),
  }

  try {
    await fetch(`${N8N_BASE_URL}/webhook/eps-events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Webhook-Secret': N8N_SECRET,
      },
      body: JSON.stringify(payload),
    })
  } catch {
    // Workflow failures are non-blocking
    console.warn('[n8n] Workflow trigger failed:', trigger)
  }
}

export const WORKFLOW_ROUTES = {
  DISCIPLINE_ESCALATION: '/webhook/discipline-escalation',
  PLACEMENT_COMMITTEE: '/webhook/placement-committee',
  PVP_MILESTONE: '/webhook/pvp-milestone',
  DOCUMENT_GENERATION: '/webhook/document-generation',
  NOTIFICATION: '/webhook/notification',
} as const

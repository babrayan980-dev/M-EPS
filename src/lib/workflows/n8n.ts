const N8N_BASE_URL = process.env.N8N_WEBHOOK_BASE_URL || ''
const N8N_SECRET = process.env.N8N_WEBHOOK_SECRET || ''
const N8N_API_KEY = process.env.N8N_API_KEY || ''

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

// n8n REST API client — uses the long-lived API key for management operations
export async function n8nApi<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<{ data?: T; error?: string }> {
  if (!N8N_BASE_URL || !N8N_API_KEY) {
    console.warn('[n8n] N8N_API_KEY or N8N_BASE_URL not set')
    return { error: 'n8n not configured' }
  }

  try {
    const res = await fetch(`${N8N_BASE_URL}/api/v1${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-N8N-API-KEY': N8N_API_KEY,
        ...(options.headers ?? {}),
      },
    })

    if (!res.ok) {
      const body = await res.text()
      console.error('[n8n] REST API error:', res.status, body)
      return { error: body }
    }

    const data = await res.json() as T
    return { data }
  } catch (err) {
    console.error('[n8n] REST API network error:', err)
    return { error: String(err) }
  }
}

export const WORKFLOW_ROUTES = {
  DISCIPLINE_ESCALATION: '/webhook/discipline-escalation',
  PLACEMENT_COMMITTEE: '/webhook/placement-committee',
  PVP_MILESTONE: '/webhook/pvp-milestone',
  DOCUMENT_GENERATION: '/webhook/document-generation',
  NOTIFICATION: '/webhook/notification',
} as const

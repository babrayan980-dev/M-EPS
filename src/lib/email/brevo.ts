// ============================================================
// EPS BAB-RAY-AN | Brevo (Sendinblue) Email Client
// Docs: https://developers.brevo.com/reference/sendtransacemail
// ============================================================

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email'
const BREVO_API_KEY = process.env.BREVO_API_KEY!

export interface EmailRecipient {
  email: string
  name?: string
}

export interface EmailAttachment {
  name: string
  content: string // base64
  type?: string
}

export interface SendEmailParams {
  to: EmailRecipient | EmailRecipient[]
  subject: string
  htmlContent: string
  textContent?: string
  replyTo?: EmailRecipient
  cc?: EmailRecipient[]
  attachments?: EmailAttachment[]
  tags?: string[]
  params?: Record<string, string | number>
}

export interface BrevoResponse {
  messageId?: string
  error?: string
  details?: unknown
}

const SENDER: EmailRecipient = {
  email: process.env.BREVO_SENDER_EMAIL || 'noreply@eps-babayan.org',
  name: process.env.BREVO_SENDER_NAME || 'EPS Bab-Ray-An',
}

export async function sendEmail(params: SendEmailParams): Promise<BrevoResponse> {
  if (!BREVO_API_KEY) {
    console.warn('[Brevo] BREVO_API_KEY not set — email skipped')
    return { error: 'API key not configured' }
  }

  const recipients = Array.isArray(params.to) ? params.to : [params.to]

  const payload = {
    sender: SENDER,
    to: recipients,
    subject: params.subject,
    htmlContent: params.htmlContent,
    ...(params.textContent && { textContent: params.textContent }),
    ...(params.replyTo && { replyTo: params.replyTo }),
    ...(params.cc?.length && { cc: params.cc }),
    ...(params.attachments?.length && { attachment: params.attachments }),
    ...(params.tags?.length && { tags: params.tags }),
    ...(params.params && { params: params.params }),
  }

  try {
    const res = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'api-key': BREVO_API_KEY,
      },
      body: JSON.stringify(payload),
    })

    if (!res.ok) {
      const error = await res.json().catch(() => ({}))
      console.error('[Brevo] Send failed:', res.status, error)
      return { error: `HTTP ${res.status}`, details: error }
    }

    const data = await res.json()
    return { messageId: data.messageId }
  } catch (err) {
    console.error('[Brevo] Network error:', err)
    return { error: 'Network error', details: err }
  }
}

// Bulk send (one request per recipient for personalisation)
export async function sendBulkEmails(
  recipients: EmailRecipient[],
  subject: string,
  htmlContent: string,
  tags?: string[]
): Promise<void> {
  await Promise.allSettled(
    recipients.map((to) => sendEmail({ to, subject, htmlContent, tags }))
  )
}

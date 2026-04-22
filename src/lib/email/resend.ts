const RESEND_API_URL = 'https://api.resend.com/emails'
const RESEND_API_KEY = process.env.RESEND_API_KEY!
const RESEND_FROM = process.env.RESEND_FROM_EMAIL ?? 'eps@myspace.boats'

export interface ResendEmailParams {
  to: string | string[]
  subject: string
  html: string
  text?: string
  from?: string
  tags?: { name: string; value: string }[]
}

export interface ResendResponse {
  id?: string
  error?: string
}

export async function sendResendEmail(params: ResendEmailParams): Promise<ResendResponse> {
  if (!RESEND_API_KEY) {
    console.warn('[Resend] RESEND_API_KEY not set — email skipped')
    return { error: 'API key not configured' }
  }

  try {
    const res = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: params.from ?? RESEND_FROM,
        to: Array.isArray(params.to) ? params.to : [params.to],
        subject: params.subject,
        html: params.html,
        ...(params.text && { text: params.text }),
        ...(params.tags && { tags: params.tags }),
      }),
    })

    if (!res.ok) {
      const body = await res.text()
      console.error('[Resend] API error:', res.status, body)
      return { error: body }
    }

    const data = await res.json()
    return { id: data.id }
  } catch (err) {
    console.error('[Resend] Network error:', err)
    return { error: String(err) }
  }
}

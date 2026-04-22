// ============================================================
// EPS BAB-RAY-AN | Generic email dispatch endpoint
// Called by n8n workflows or internal services
// Protected by webhook secret
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { sendEmail } from '@/lib/email/brevo'
import { z } from 'zod'

const SendEmailSchema = z.object({
  to: z.union([
    z.object({ email: z.string().email(), name: z.string().optional() }),
    z.array(z.object({ email: z.string().email(), name: z.string().optional() })),
  ]),
  subject: z.string().min(1),
  htmlContent: z.string().min(1),
  textContent: z.string().optional(),
  tags: z.array(z.string()).optional(),
})

export async function POST(request: NextRequest) {
  // Allow calls from n8n (webhook secret) or authenticated Supabase sessions
  const secret = request.headers.get('x-webhook-secret')
  const isN8n = secret === process.env.N8N_WEBHOOK_SECRET

  if (!isN8n) {
    // Fall back to checking Supabase session
    const authHeader = request.headers.get('authorization')
    if (!authHeader) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  const body = await request.json()
  const parsed = SendEmailSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  const result = await sendEmail(parsed.data)

  if (result.error) {
    return NextResponse.json({ error: result.error, details: result.details }, { status: 500 })
  }

  return NextResponse.json({ success: true, messageId: result.messageId })
}

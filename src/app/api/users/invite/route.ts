// ============================================================
// EPS BAB-RAY-AN | User invitation (admin only)
// Creates auth user + profile + sends welcome email via Brevo
// ============================================================

import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'
import { sendWelcomeEmail } from '@/lib/email/send'
import { notifyAdminUserInvited } from '@/lib/email/admin-notify'
import { z } from 'zod'

const InviteSchema = z.object({
  email: z.string().email(),
  full_name: z.string().min(2),
  role: z.enum(['admin', 'manager', 'educator', 'social_worker', 'psychologist', 'committee_member']),
  phone: z.string().optional(),
})

function generateTempPassword(): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#'
  return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const adminClient = await createAdminClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: callerProfile } = await supabase
    .from('users')
    .select('tenant_id, role, full_name')
    .eq('id', user.id)
    .single()

  if (!callerProfile || callerProfile.role !== 'admin') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const body = await request.json()
  const parsed = InviteSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  const tempPassword = generateTempPassword()

  // Create Supabase auth user
  const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
    email: parsed.data.email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: {
      full_name: parsed.data.full_name,
      role: parsed.data.role,
      tenant_id: callerProfile.tenant_id,
    },
  })

  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 400 })
  }

  // Insert user profile
  const { data: profile, error: profileError } = await adminClient
    .from('users')
    .insert({
      id: authData.user.id,
      tenant_id: callerProfile.tenant_id,
      email: parsed.data.email,
      full_name: parsed.data.full_name,
      role: parsed.data.role,
      phone: parsed.data.phone,
      is_active: true,
    })
    .select()
    .single()

  if (profileError) {
    // Rollback auth user
    await adminClient.auth.admin.deleteUser(authData.user.id)
    return NextResponse.json({ error: profileError.message }, { status: 500 })
  }

  // Admin notification via Resend (non-blocking)
  void notifyAdminUserInvited({
    email: parsed.data.email,
    full_name: parsed.data.full_name,
    role: parsed.data.role,
    invited_by_name: callerProfile.full_name ?? 'Admin',
  }).catch((err) => console.error('[Resend] User invite admin notify failed:', err))

  // Send welcome email with credentials (non-blocking)
  void sendWelcomeEmail({
    email: parsed.data.email,
    full_name: parsed.data.full_name,
    role: parsed.data.role,
    temp_password: tempPassword,
  }).catch((err) => console.error('[Email] Welcome email failed:', err))

  return NextResponse.json({ user: profile, message: 'Invitation envoyée' }, { status: 201 })
}

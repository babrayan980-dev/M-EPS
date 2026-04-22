import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendTaskAssignedEmail } from '@/lib/email/send'
import { notifyAdminTaskCreated } from '@/lib/email/admin-notify'
import { z } from 'zod'

const CreateTaskSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().optional(),
  task_type: z.enum(['follow_up', 'document', 'visit', 'contact', 'administrative', 'evaluation', 'meeting', 'other']),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  assigned_to: z.string().uuid().optional(),
  child_id: z.string().uuid().optional(),
  related_incident_id: z.string().uuid().optional(),
  related_placement_id: z.string().uuid().optional(),
  related_life_project_id: z.string().uuid().optional(),
  due_date: z.string().datetime().optional(),
  reminder_at: z.string().datetime().optional(),
  is_recurring: z.boolean().default(false),
  recurrence_rule: z.string().optional(),
  notes: z.string().optional(),
})

export async function GET(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const priority = searchParams.get('priority')
  const assignedTo = searchParams.get('assigned_to')
  const childId = searchParams.get('child_id')
  const dueWithin = searchParams.get('due_within_days')
  const page = parseInt(searchParams.get('page') || '1')
  const perPage = Math.min(parseInt(searchParams.get('per_page') || '20'), 100)
  const from = (page - 1) * perPage

  let query = supabase
    .from('tasks')
    .select(`
      *,
      assignee:users!tasks_assigned_to_fkey(id, full_name, role, avatar_url),
      child:children(id, first_name, last_name, reference_number)
    `, { count: 'exact' })
    .order('due_date', { ascending: true, nullsFirst: false })
    .range(from, from + perPage - 1)

  if (status) query = query.eq('status', status)
  if (priority) query = query.eq('priority', priority)
  if (assignedTo) query = query.eq('assigned_to', assignedTo)
  if (childId) query = query.eq('child_id', childId)
  if (dueWithin) {
    const futureDate = new Date()
    futureDate.setDate(futureDate.getDate() + parseInt(dueWithin))
    query = query.lte('due_date', futureDate.toISOString())
  }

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

  const { data: userData } = await supabase
    .from('users')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (!userData) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const body = await request.json()
  const parsed = CreateTaskSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  const { data: task, error } = await supabase
    .from('tasks')
    .insert({
      ...parsed.data,
      tenant_id: userData.tenant_id,
      created_by: user.id,
      status: 'todo',
    })
    .select(`*, assignee:users!tasks_assigned_to_fkey(id, full_name)`)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // ── Admin notification via Resend ────────────────────────────
  void (async () => {
    try {
      const [creatorData, childData, assigneeData] = await Promise.all([
        supabase.from('users').select('full_name').eq('id', user.id).single(),
        task.child_id
          ? supabase.from('children').select('first_name, last_name').eq('id', task.child_id).single()
          : Promise.resolve({ data: null }),
        task.assigned_to
          ? supabase.from('users').select('full_name').eq('id', task.assigned_to).single()
          : Promise.resolve({ data: null }),
      ])
      await notifyAdminTaskCreated({
        task_id: task.id,
        title: task.title,
        priority: task.priority,
        due_date: task.due_date,
        assigned_to_name: assigneeData.data?.full_name,
        created_by_name: creatorData.data?.full_name ?? 'Inconnu',
        child_name: childData.data
          ? `${childData.data.first_name} ${childData.data.last_name}`
          : undefined,
      })
    } catch (err) {
      console.error('[Resend] Task admin notify failed:', err)
    }
  })()

  // In-app notification + email (non-blocking)
  if (task.assigned_to && task.assigned_to !== user.id) {
    void supabase.from('notifications').insert({
      tenant_id: userData.tenant_id,
      user_id: task.assigned_to,
      title: 'Nouvelle tâche assignée',
      message: `Une tâche vous a été assignée: ${task.title}`,
      notification_type: 'task_due',
      related_task_id: task.id,
      related_child_id: task.child_id,
      action_url: `/dashboard/tasks/${task.id}`,
      priority: task.priority,
    })

    void (async () => {
      try {
        const [assigneeResult, creatorResult, childResult] = await Promise.all([
          supabase.from('users').select('full_name, email').eq('id', task.assigned_to).single(),
          supabase.from('users').select('full_name').eq('id', user.id).single(),
          task.child_id
            ? supabase.from('children').select('first_name, last_name').eq('id', task.child_id).single()
            : Promise.resolve({ data: null }),
        ])

        if (assigneeResult.data?.email) {
          await sendTaskAssignedEmail({
            task_id: task.id,
            task_title: task.title,
            task_description: task.description,
            task_type: task.task_type,
            priority: task.priority,
            due_date: task.due_date,
            child_name: childResult.data
              ? `${childResult.data.first_name} ${childResult.data.last_name}`
              : undefined,
            assigned_by_name: creatorResult.data?.full_name || 'Administration',
            recipient: { email: assigneeResult.data.email, name: assigneeResult.data.full_name },
          })
        }
      } catch (err) {
        console.error('[Email] Task assignment notification failed:', err)
      }
    })()
  }

  return NextResponse.json(task, { status: 201 })
}

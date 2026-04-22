import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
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

  // Notify the assignee
  if (task.assigned_to && task.assigned_to !== user.id) {
    await supabase.from('notifications').insert({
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
  }

  return NextResponse.json(task, { status: 201 })
}

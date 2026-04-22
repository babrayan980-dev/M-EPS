import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import TaskBoard from '@/components/shared/TaskBoard'

export const metadata: Metadata = { title: 'Tâches' }

export default async function TasksPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: myTasks } = await supabase
    .from('tasks')
    .select(`
      *,
      child:children(id, first_name, last_name),
      assignee:users!tasks_assigned_to_fkey(id, full_name, avatar_url)
    `)
    .eq('assigned_to', user!.id)
    .not('status', 'in', '(done,cancelled)')
    .order('due_date', { ascending: true, nullsFirst: false })
    .limit(50)

  const { data: overdueTasks } = await supabase
    .from('tasks')
    .select('id, title, status, priority, due_date, child:children(first_name, last_name)')
    .eq('assigned_to', user!.id)
    .not('status', 'in', '(done,cancelled)')
    .lt('due_date', new Date().toISOString())

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes tâches</h1>
          <p className="text-gray-500 text-sm mt-1">
            {myTasks?.length ?? 0} tâche(s) active(s)
            {(overdueTasks?.length ?? 0) > 0 && (
              <span className="ml-2 text-red-500 font-medium">· {overdueTasks?.length} en retard</span>
            )}
          </p>
        </div>
      </div>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <TaskBoard tasks={(myTasks ?? []) as any} overdueTasks={(overdueTasks ?? []) as any} />
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { formatDate, PRIORITY_CONFIG } from '@/utils'
import type { TaskPriority } from '@/types'

interface Task {
  id: string
  title: string
  priority: TaskPriority
  due_date?: string
  child?: { first_name: string; last_name: string }
}

export default function UpcomingTasks() {
  const [tasks, setTasks] = useState<Task[]>([])
  const supabase = createClient()

  useEffect(() => {
    const sevenDays = new Date()
    sevenDays.setDate(sevenDays.getDate() + 7)

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return
      supabase
        .from('tasks')
        .select('id, title, priority, due_date, child:children(first_name, last_name)')
        .eq('assigned_to', user.id)
        .in('status', ['todo', 'in_progress'])
        .lte('due_date', sevenDays.toISOString())
        .order('due_date', { ascending: true })
        .limit(5)
        .then(({ data }) => setTasks((data ?? []) as unknown as Task[]))
    })
  }, [])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tâches cette semaine</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {tasks.length === 0 ? (
          <p className="text-sm text-gray-400 px-5 py-4">Aucune tâche imminente</p>
        ) : (
          <ul className="divide-y divide-gray-50">
            {tasks.map((task) => {
              const prio = PRIORITY_CONFIG[task.priority]
              const isOverdue = task.due_date && new Date(task.due_date) < new Date()
              return (
                <li key={task.id} className="px-5 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm text-gray-800 truncate">{task.title}</p>
                      {task.child && (
                        <p className="text-xs text-gray-400 mt-0.5">
                          {task.child.first_name} {task.child.last_name}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Badge className={`${prio.bg} ${prio.color} border-0 text-[10px]`}>{prio.label}</Badge>
                      {task.due_date && (
                        <span className={`text-[10px] ${isOverdue ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                          {formatDate(task.due_date)}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

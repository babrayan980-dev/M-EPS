'use client'

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { PRIORITY_CONFIG, formatDate } from '@/utils'
import type { TaskPriority, TaskStatus } from '@/types'
import Link from 'next/link'

interface Task {
  id: string
  title: string
  status: TaskStatus
  priority: TaskPriority
  due_date?: string
  task_type?: string
  child?: { first_name: string; last_name: string }
}

interface Props { tasks: Task[]; overdueTasks: Task[] }

const STATUS_COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'todo', label: 'À faire' },
  { id: 'in_progress', label: 'En cours' },
  { id: 'blocked', label: 'Bloqué' },
]

export default function TaskBoard({ tasks, overdueTasks }: Props) {
  const byStatus = (status: TaskStatus) => tasks.filter((t) => t.status === status)

  return (
    <div className="space-y-4">
      {overdueTasks.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <p className="text-sm font-semibold text-red-700 mb-2">⚠ {overdueTasks.length} tâche(s) en retard</p>
          <div className="space-y-1">
            {overdueTasks.map((t) => (
              <div key={t.id} className="flex items-center justify-between text-sm">
                <span className="text-red-800">{t.title}</span>
                {t.due_date && <span className="text-red-500 text-xs">{formatDate(t.due_date)}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {STATUS_COLUMNS.map((col) => {
          const cards = byStatus(col.id)
          return (
            <div key={col.id}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-gray-700">{col.label}</h3>
                <span className="text-xs bg-gray-100 text-gray-500 rounded-full px-2 py-0.5">{cards.length}</span>
              </div>
              <div className="space-y-2">
                {cards.length === 0 && (
                  <div className="bg-gray-50 rounded-xl p-4 text-center text-xs text-gray-400 border-2 border-dashed border-gray-200">
                    Aucune tâche
                  </div>
                )}
                {cards.map((task) => {
                  const prio = PRIORITY_CONFIG[task.priority]
                  const overdue = task.due_date && new Date(task.due_date) < new Date()
                  return (
                    <div key={task.id} className="bg-white rounded-xl border border-gray-200 p-3 hover:shadow-sm transition-shadow">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <p className="text-sm font-medium text-gray-800 flex-1">{task.title}</p>
                        <Badge className={`${prio.bg} ${prio.color} border-0 text-[10px] shrink-0`}>{prio.label}</Badge>
                      </div>
                      {task.child && (
                        <p className="text-xs text-blue-600">{task.child.first_name} {task.child.last_name}</p>
                      )}
                      {task.due_date && (
                        <p className={`text-xs mt-1 ${overdue ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                          {overdue ? '⚠ ' : ''}{formatDate(task.due_date)}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

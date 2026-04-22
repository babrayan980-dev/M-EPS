'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { formatRelative } from '@/utils'

interface ActivityItem {
  id: string
  action: string
  resource_type: string
  description?: string
  created_at: string
  child?: { first_name: string; last_name: string }
}

export default function RecentActivity() {
  const [items, setItems] = useState<ActivityItem[]>([])
  const supabase = createClient()

  useEffect(() => {
    supabase
      .from('activity_logs')
      .select(`
        id, action, resource_type, description, created_at,
        child:children(first_name, last_name)
      `)
      .order('created_at', { ascending: false })
      .limit(10)
      .then(({ data }) => setItems((data ?? []) as unknown as ActivityItem[]))
  }, [])

  const actionLabel: Record<string, string> = {
    create: 'Créé',
    update: 'Modifié',
    delete: 'Supprimé',
    escalate: 'Escaladé',
    approve: 'Approuvé',
    status_change: 'Statut changé',
    generate_document: 'Document généré',
  }

  const resourceLabel: Record<string, string> = {
    incidents: 'incident',
    children: 'dossier enfant',
    placements: 'placement',
    life_projects: 'PVP',
    committees: 'commission',
    decisions: 'décision',
    sanctions: 'sanction',
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activité récente</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {items.length === 0 ? (
          <p className="text-sm text-gray-400 px-5 py-4">Aucune activité récente</p>
        ) : (
          <ul className="divide-y divide-gray-50">
            {items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 px-5 py-3 hover:bg-gray-50">
                <div className="w-2 h-2 rounded-full bg-blue-400 mt-2 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-700">
                    <span className="font-medium">{actionLabel[item.action] || item.action}</span>
                    {' '}
                    {resourceLabel[item.resource_type] || item.resource_type}
                    {item.child && (
                      <span className="text-blue-600">
                        {' '}· {item.child.first_name} {item.child.last_name}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">{formatRelative(item.created_at)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

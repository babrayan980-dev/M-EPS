'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/Card'

interface Stats { level: string; count: number }

export default function IncidentStats() {
  const [stats, setStats] = useState<Stats[]>([])
  const supabase = createClient()

  useEffect(() => {
    Promise.all([
      supabase.from('incidents').select('*', { count: 'exact', head: true }).eq('severity', 'level_1').not('status', 'eq', 'closed'),
      supabase.from('incidents').select('*', { count: 'exact', head: true }).eq('severity', 'level_2').not('status', 'eq', 'closed'),
      supabase.from('incidents').select('*', { count: 'exact', head: true }).eq('severity', 'level_3').not('status', 'eq', 'closed'),
      supabase.from('incidents').select('*', { count: 'exact', head: true }).eq('severity', 'level_4').not('status', 'eq', 'closed'),
    ]).then(([l1, l2, l3, l4]) => {
      setStats([
        { level: 'Niveau 1', count: l1.count ?? 0 },
        { level: 'Niveau 2', count: l2.count ?? 0 },
        { level: 'Niveau 3', count: l3.count ?? 0 },
        { level: 'Niveau 4', count: l4.count ?? 0 },
      ])
    })
  }, [])

  const colors = ['bg-green-500', 'bg-yellow-500', 'bg-orange-500', 'bg-red-500']

  return (
    <div className="grid grid-cols-4 gap-3">
      {stats.map((s, i) => (
        <Card key={s.level}>
          <CardContent className="py-3 text-center">
            <div className={`w-2 h-2 rounded-full ${colors[i]} mx-auto mb-2`} />
            <p className="text-xl font-bold text-gray-900">{s.count}</p>
            <p className="text-xs text-gray-500">{s.level}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

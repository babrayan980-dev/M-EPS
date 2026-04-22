'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/Card'

export default function PVPStats() {
  const [stats, setStats] = useState({ active: 0, onTrack: 0, atRisk: 0, completed: 0 })
  const supabase = createClient()

  useEffect(() => {
    Promise.all([
      supabase.from('life_projects').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('life_projects').select('*', { count: 'exact', head: true }).eq('status', 'on_track'),
      supabase.from('life_projects').select('*', { count: 'exact', head: true }).eq('status', 'at_risk'),
      supabase.from('life_projects').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
    ]).then(([active, onTrack, atRisk, completed]) => {
      setStats({
        active: active.count ?? 0,
        onTrack: onTrack.count ?? 0,
        atRisk: atRisk.count ?? 0,
        completed: completed.count ?? 0,
      })
    })
  }, [])

  return (
    <div className="grid grid-cols-4 gap-3">
      {[
        { label: 'Actifs', value: stats.active, color: 'text-blue-600' },
        { label: 'En bonne voie', value: stats.onTrack, color: 'text-green-600' },
        { label: 'À risque', value: stats.atRisk, color: 'text-orange-600' },
        { label: 'Complétés', value: stats.completed, color: 'text-purple-600' },
      ].map((s) => (
        <Card key={s.label}>
          <CardContent className="py-3 text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

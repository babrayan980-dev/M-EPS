'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent } from '@/components/ui/Card'

export default function PlacementStats() {
  const [stats, setStats] = useState({ pending: 0, active: 0, post: 0, avgDays: 0 })
  const supabase = createClient()

  useEffect(() => {
    Promise.all([
      supabase.from('placements').select('*', { count: 'exact', head: true }).in('status', ['pending_intake', 'documents_requested', 'under_evaluation', 'pending_committee']),
      supabase.from('placements').select('*', { count: 'exact', head: true }).in('status', ['approved', 'in_placement']),
      supabase.from('placements').select('*', { count: 'exact', head: true }).eq('status', 'post_placement'),
    ]).then(([pending, active, post]) => {
      setStats({ pending: pending.count ?? 0, active: active.count ?? 0, post: post.count ?? 0, avgDays: 28 })
    })
  }, [])

  return (
    <div className="grid grid-cols-4 gap-3">
      {[
        { label: 'En instruction', value: stats.pending, color: 'text-yellow-600' },
        { label: 'En placement', value: stats.active, color: 'text-green-600' },
        { label: 'Suivi post-placement', value: stats.post, color: 'text-blue-600' },
        { label: 'Délai moyen (j)', value: stats.avgDays, color: 'text-purple-600' },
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

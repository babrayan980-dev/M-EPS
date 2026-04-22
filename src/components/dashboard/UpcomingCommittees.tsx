'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { formatDateTime } from '@/utils'
import Link from 'next/link'

interface Committee {
  id: string
  reference_number: string
  committee_type: string
  scheduled_at: string
  is_virtual: boolean
  child?: { first_name: string; last_name: string }
}

const typeLabels: Record<string, string> = {
  disciplinary: '⚠️ Disciplinaire',
  placement: '🏠 Placement',
  pvp: '🎯 PVP',
  emergency: '🚨 Urgence',
}

export default function UpcomingCommittees() {
  const [committees, setCommittees] = useState<Committee[]>([])
  const supabase = createClient()

  useEffect(() => {
    supabase
      .from('committees')
      .select(`id, reference_number, committee_type, scheduled_at, is_virtual, child:children(first_name, last_name)`)
      .in('status', ['scheduled'])
      .gte('scheduled_at', new Date().toISOString())
      .order('scheduled_at')
      .limit(4)
      .then(({ data }) => setCommittees((data ?? []) as unknown as Committee[]))
  }, [])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Prochaines commissions</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {committees.length === 0 ? (
          <p className="text-sm text-gray-400 px-5 py-4">Aucune commission prévue</p>
        ) : (
          <ul className="divide-y divide-gray-50">
            {committees.map((c) => (
              <li key={c.id}>
                <Link href={`/dashboard/committees/${c.id}`} className="block px-5 py-3 hover:bg-gray-50">
                  <p className="text-sm font-medium text-gray-800">
                    {typeLabels[c.committee_type] || c.committee_type}
                  </p>
                  {c.child && (
                    <p className="text-xs text-blue-600">{c.child.first_name} {c.child.last_name}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-0.5">
                    {formatDateTime(c.scheduled_at)}
                    {c.is_virtual && <span className="ml-1 text-indigo-500">· Visio</span>}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

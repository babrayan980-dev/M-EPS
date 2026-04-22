'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import Link from 'next/link'
import { RISK_CONFIG } from '@/utils'
import type { RiskLevel } from '@/types'

interface AtRiskChild {
  id: string
  first_name: string
  last_name: string
  risk_level: RiskLevel
  ai_risk_score: number
}

export default function RiskRadar() {
  const [children, setChildren] = useState<AtRiskChild[]>([])
  const supabase = createClient()

  useEffect(() => {
    supabase
      .from('children')
      .select('id, first_name, last_name, risk_level, ai_risk_score')
      .in('risk_level', ['high', 'critical'])
      .in('status', ['active', 'intake', 'pvp_active'])
      .order('ai_risk_score', { ascending: false })
      .limit(6)
      .then(({ data }) => setChildren(data ?? []))
  }, [])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <span className="text-red-500">🚨</span>
          Enfants à risque
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {children.length === 0 ? (
          <p className="text-sm text-gray-400 px-5 py-4">Aucun enfant en risque élevé</p>
        ) : (
          <ul className="divide-y divide-gray-50">
            {children.map((child) => {
              const risk = RISK_CONFIG[child.risk_level]
              return (
                <li key={child.id}>
                  <Link
                    href={`/dashboard/children/${child.id}`}
                    className="flex items-center justify-between px-5 py-3 hover:bg-gray-50"
                  >
                    <span className="text-sm text-gray-800 font-medium">
                      {child.first_name} {child.last_name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">{child.ai_risk_score.toFixed(1)}</span>
                      <Badge className={`${risk.bg} ${risk.color} border-0`}>{risk.label}</Badge>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

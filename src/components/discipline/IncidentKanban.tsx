'use client'

import Link from 'next/link'
import { Badge } from '@/components/ui/Badge'
import { formatDate, SEVERITY_CONFIG } from '@/utils'
import type { IncidentSeverity, IncidentStatus } from '@/types'

interface IncidentCard {
  id: string
  reference_number: string
  title: string
  severity: IncidentSeverity
  status: IncidentStatus
  occurred_at: string
  child?: { id: string; first_name: string; last_name: string }
  reporter?: { full_name: string }
}

interface Props { incidents: IncidentCard[] }

const COLUMNS: { id: IncidentStatus; label: string; color: string }[] = [
  { id: 'open', label: 'Ouvert', color: 'border-t-blue-500' },
  { id: 'under_review', label: 'En révision', color: 'border-t-yellow-500' },
  { id: 'pending_committee', label: 'Commission', color: 'border-t-orange-500' },
  { id: 'sanctioned', label: 'Sanctionné', color: 'border-t-red-500' },
]

export default function IncidentKanban({ incidents }: Props) {
  const byStatus = (status: IncidentStatus) => incidents.filter((i) => i.status === status)

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 overflow-x-auto">
      {COLUMNS.map((col) => {
        const cards = byStatus(col.id)
        return (
          <div key={col.id} className="min-w-[220px]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-700">{col.label}</h3>
              <span className="text-xs bg-gray-100 text-gray-600 rounded-full px-2 py-0.5">{cards.length}</span>
            </div>
            <div className="space-y-2">
              {cards.length === 0 && (
                <div className="bg-gray-50 rounded-xl p-4 text-center text-xs text-gray-400 border-2 border-dashed border-gray-200">
                  Aucun incident
                </div>
              )}
              {cards.map((incident) => {
                const sev = SEVERITY_CONFIG[incident.severity]
                return (
                  <Link key={incident.id} href={`/dashboard/discipline/${incident.id}`}>
                    <div className={`bg-white rounded-xl border border-gray-200 p-3 hover:shadow-md transition-shadow border-t-4 ${col.color}`}>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="text-[10px] text-gray-400 font-mono">{incident.reference_number}</span>
                        <Badge className={`${sev.bg} ${sev.color} border-0 text-[10px] shrink-0`}>
                          N{incident.severity.slice(-1)}
                        </Badge>
                      </div>
                      <p className="text-sm font-medium text-gray-800 line-clamp-2">{incident.title}</p>
                      {incident.child && (
                        <p className="text-xs text-blue-600 mt-1">
                          {incident.child.first_name} {incident.child.last_name}
                        </p>
                      )}
                      <p className="text-xs text-gray-400 mt-1">{formatDate(incident.occurred_at)}</p>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

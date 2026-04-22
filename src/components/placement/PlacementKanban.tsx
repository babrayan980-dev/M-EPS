import Link from 'next/link'
import { Badge } from '@/components/ui/Badge'
import { calculateAge, formatDate } from '@/utils'
import type { PlacementStatus } from '@/types'

interface PlacementCard {
  id: string
  reference_number: string
  placement_type: string
  status: PlacementStatus
  intake_date: string
  documents_complete: boolean
  child?: { id: string; first_name: string; last_name: string; date_of_birth: string; gender: string }
  case_manager?: { full_name: string }
}

interface Props { placements: PlacementCard[] }

const COLUMNS: { id: PlacementStatus; label: string; color: string }[] = [
  { id: 'pending_intake', label: 'Saisine', color: 'border-t-gray-400' },
  { id: 'documents_requested', label: 'Documents', color: 'border-t-blue-400' },
  { id: 'under_evaluation', label: 'Évaluation', color: 'border-t-yellow-400' },
  { id: 'pending_committee', label: 'Commission', color: 'border-t-orange-400' },
  { id: 'approved', label: 'Approuvé', color: 'border-t-green-400' },
  { id: 'in_placement', label: 'En placement', color: 'border-t-emerald-500' },
]

const TYPE_LABELS: Record<string, string> = {
  family_reunification: 'Réunification familiale',
  foster_family: 'Famille d\'accueil',
  group_home: 'Foyer de groupe',
  independent_living: 'Vie autonome',
  institution: 'Institution',
  emergency_shelter: 'Hébergement urgence',
}

export default function PlacementKanban({ placements }: Props) {
  const byStatus = (status: PlacementStatus) => placements.filter((p) => p.status === status)

  return (
    <div className="overflow-x-auto -mx-6 px-6">
      <div className="flex gap-4 min-w-max">
        {COLUMNS.map((col) => {
          const cards = byStatus(col.id)
          return (
            <div key={col.id} className="w-52">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide">{col.label}</h3>
                <span className="text-xs bg-gray-100 text-gray-500 rounded-full px-2 py-0.5">{cards.length}</span>
              </div>
              <div className="space-y-2">
                {cards.length === 0 && (
                  <div className="bg-gray-50 rounded-xl p-4 text-center text-xs text-gray-400 border-2 border-dashed border-gray-200">
                    Vide
                  </div>
                )}
                {cards.map((p) => (
                  <Link key={p.id} href={`/dashboard/placement/${p.id}`}>
                    <div className={`bg-white rounded-xl border border-gray-200 p-3 hover:shadow-md transition-shadow border-t-4 ${col.color}`}>
                      <p className="text-[10px] text-gray-400 font-mono mb-1">{p.reference_number}</p>
                      {p.child && (
                        <p className="text-sm font-semibold text-gray-800">
                          {p.child.last_name} {p.child.first_name}
                          <span className="text-gray-400 font-normal ml-1">({calculateAge(p.child.date_of_birth)} ans)</span>
                        </p>
                      )}
                      <p className="text-xs text-blue-600 mt-1">{TYPE_LABELS[p.placement_type] || p.placement_type}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-400">{formatDate(p.intake_date)}</span>
                        {!p.documents_complete && (
                          <span className="text-[10px] text-orange-500 font-medium">Docs manquants</span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

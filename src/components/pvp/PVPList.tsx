import Link from 'next/link'
import { Badge } from '@/components/ui/Badge'
import { calculateAge, formatDate } from '@/utils'
import type { PVPStatus } from '@/types'

interface PVPCard {
  id: string
  reference_number: string
  title: string
  status: PVPStatus
  exit_scenario?: string
  overall_progress: number
  target_exit_date?: string
  child?: { id: string; first_name: string; last_name: string; date_of_birth: string; status: string; risk_level: string }
  mentor?: { full_name: string }
}

interface Props { projects: PVPCard[] }

const STATUS_CONFIG: Record<PVPStatus, { label: string; color: string; bg: string }> = {
  draft: { label: 'Brouillon', color: 'text-gray-600', bg: 'bg-gray-100' },
  active: { label: 'Actif', color: 'text-blue-700', bg: 'bg-blue-100' },
  on_track: { label: 'En bonne voie', color: 'text-green-700', bg: 'bg-green-100' },
  at_risk: { label: 'À risque', color: 'text-orange-700', bg: 'bg-orange-100' },
  completed: { label: 'Terminé', color: 'text-purple-700', bg: 'bg-purple-100' },
  abandoned: { label: 'Abandonné', color: 'text-red-700', bg: 'bg-red-100' },
}

const EXIT_LABELS: Record<string, string> = {
  employment: '💼 Emploi',
  studies: '🎓 Études',
  apprenticeship: '🔧 Apprentissage',
  family_reintegration: '🏠 Famille',
  independent_living: '🗝 Autonomie',
  transfer: '➡ Transfert',
  other: '— Autre',
}

export default function PVPList({ projects }: Props) {
  if (projects.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        <p className="text-4xl mb-3">🎯</p>
        <p>Aucun projet de vie actif</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {projects.map((proj) => {
        const s = STATUS_CONFIG[proj.status]
        return (
          <Link key={proj.id} href={`/dashboard/pvp/${proj.id}`}>
            <div className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-all hover:border-purple-200">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-mono text-gray-400">{proj.reference_number}</span>
                    <Badge className={`${s.bg} ${s.color} border-0 text-[10px]`}>{s.label}</Badge>
                    {proj.exit_scenario && (
                      <span className="text-[10px] text-gray-500">{EXIT_LABELS[proj.exit_scenario] || proj.exit_scenario}</span>
                    )}
                  </div>
                  {proj.child && (
                    <p className="font-semibold text-gray-900">
                      {proj.child.last_name} {proj.child.first_name}
                      <span className="text-gray-400 font-normal ml-2 text-sm">
                        {calculateAge(proj.child.date_of_birth)} ans
                      </span>
                    </p>
                  )}
                  <p className="text-sm text-gray-600 mt-0.5">{proj.title}</p>
                </div>
                <div className="text-right shrink-0">
                  {proj.mentor && (
                    <p className="text-xs text-gray-400 mb-1">Mentor: {proj.mentor.full_name}</p>
                  )}
                  {proj.target_exit_date && (
                    <p className="text-xs text-gray-400">Sortie: {formatDate(proj.target_exit_date)}</p>
                  )}
                </div>
              </div>

              {/* Progress bar */}
              <div className="mt-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-400">Progression</span>
                  <span className="text-xs font-medium text-purple-600">{proj.overall_progress}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-all ${
                      proj.status === 'at_risk' ? 'bg-orange-400' : 'bg-purple-500'
                    }`}
                    style={{ width: `${proj.overall_progress}%` }}
                  />
                </div>
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}

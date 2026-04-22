import Link from 'next/link'
import { Badge } from '@/components/ui/Badge'
import { CHILD_STATUS_CONFIG, RISK_CONFIG, calculateAge } from '@/utils'
import type { ChildStatus, RiskLevel } from '@/types'

interface ChildCard {
  id: string
  first_name: string
  last_name: string
  reference_number: string
  date_of_birth: string
  gender: string
  status: ChildStatus
  risk_level: RiskLevel
  ai_risk_score: number
  intake_date: string
  primary_educator?: { full_name: string }
  social_worker?: { full_name: string }
}

interface Props { children: ChildCard[] }

export default function ChildrenGrid({ children }: Props) {
  if (children.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        <p className="text-4xl mb-3">👤</p>
        <p className="font-medium">Aucun enfant trouvé</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {children.map((child) => {
        const status = CHILD_STATUS_CONFIG[child.status]
        const risk = RISK_CONFIG[child.risk_level]
        const age = calculateAge(child.date_of_birth)

        return (
          <Link key={child.id} href={`/dashboard/children/${child.id}`}>
            <div className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-all hover:border-blue-200 cursor-pointer">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center text-blue-700 font-bold text-sm shrink-0">
                    {child.first_name[0]}{child.last_name[0]}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 text-sm">
                      {child.last_name} {child.first_name}
                    </p>
                    <p className="text-xs text-gray-400">{age} ans · {child.reference_number}</p>
                  </div>
                </div>
                <Badge className={`${risk.bg} ${risk.color} border-0 text-[10px] shrink-0`}>
                  {risk.label}
                </Badge>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Badge className={`${status.bg} ${status.color} border-0`}>{status.label}</Badge>
              </div>

              <div className="mt-3 pt-3 border-t border-gray-50 space-y-1">
                {child.primary_educator && (
                  <p className="text-xs text-gray-500">
                    <span className="text-gray-400">Éducateur:</span> {child.primary_educator.full_name}
                  </p>
                )}
                {child.social_worker && (
                  <p className="text-xs text-gray-500">
                    <span className="text-gray-400">AS:</span> {child.social_worker.full_name}
                  </p>
                )}
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}

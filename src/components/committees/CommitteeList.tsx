import Link from 'next/link'
import { Badge } from '@/components/ui/Badge'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { formatDateTime } from '@/utils'

interface CommitteeItem {
  id: string
  reference_number: string
  committee_type: string
  status: string
  scheduled_at: string
  location?: string
  is_virtual: boolean
  quorum_met?: boolean
  child?: { first_name: string; last_name: string }
  convener?: { full_name: string }
}

interface Props { upcoming: CommitteeItem[]; past: CommitteeItem[]; userRole?: string }

const TYPE_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  disciplinary: { label: 'Disciplinaire', icon: '⚠️', color: 'bg-red-100 text-red-700' },
  placement: { label: 'Placement', icon: '🏠', color: 'bg-green-100 text-green-700' },
  pvp: { label: 'PVP', icon: '🎯', color: 'bg-purple-100 text-purple-700' },
  emergency: { label: 'Urgence', icon: '🚨', color: 'bg-orange-100 text-orange-700' },
}

function CommitteeRow({ c }: { c: CommitteeItem }) {
  const type = TYPE_CONFIG[c.committee_type] || { label: c.committee_type, icon: '📋', color: 'bg-gray-100 text-gray-700' }
  return (
    <Link href={`/dashboard/committees/${c.id}`}>
      <div className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 transition-colors">
        <span className="text-xl shrink-0">{type.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${type.color}`}>{type.label}</span>
            <span className="text-[10px] font-mono text-gray-400">{c.reference_number}</span>
          </div>
          {c.child && (
            <p className="text-sm font-medium text-gray-800 mt-0.5">
              {c.child.first_name} {c.child.last_name}
            </p>
          )}
          <p className="text-xs text-gray-400">{formatDateTime(c.scheduled_at)}</p>
        </div>
        <div className="text-right shrink-0">
          {c.is_virtual && <p className="text-xs text-indigo-500 mb-0.5">Visio</p>}
          {c.location && <p className="text-xs text-gray-400">{c.location}</p>}
        </div>
      </div>
    </Link>
  )
}

export default function CommitteeList({ upcoming, past, userRole }: Props) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Commissions à venir ({upcoming.length})</CardTitle></CardHeader>
        <CardContent className="p-0">
          {upcoming.length === 0 ? (
            <p className="text-sm text-gray-400 px-5 py-6 text-center">Aucune commission planifiée</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {upcoming.map((c) => <CommitteeRow key={c.id} c={c} />)}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Historique</CardTitle></CardHeader>
        <CardContent className="p-0">
          {past.length === 0 ? (
            <p className="text-sm text-gray-400 px-5 py-6 text-center">Aucune commission passée</p>
          ) : (
            <div className="divide-y divide-gray-50">
              {past.map((c) => <CommitteeRow key={c.id} c={c} />)}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

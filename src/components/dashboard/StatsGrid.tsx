import { Card } from '@/components/ui/Card'

interface Stats {
  total_children: number
  open_incidents: number
  pending_tasks: number
  upcoming_committees: number
  at_risk_children: number
  active_placements: number
}

interface Props { stats: Stats }

export default function StatsGrid({ stats }: Props) {
  const cards = [
    { label: 'Enfants en suivi', value: stats.total_children, icon: '👶', color: 'blue', href: '/dashboard/childcare' },
    { label: 'Incidents ouverts', value: stats.open_incidents, icon: '⚠️', color: 'red', href: '/dashboard/discipline' },
    { label: 'Tâches en attente', value: stats.pending_tasks, icon: '✓', color: 'yellow', href: '/dashboard/tasks' },
    { label: 'Commissions à venir', value: stats.upcoming_committees, icon: '👥', color: 'purple', href: '/dashboard/committees' },
    { label: 'Enfants à risque', value: stats.at_risk_children, icon: '🚨', color: 'orange', href: '/dashboard/childcare' },
    { label: 'Placements actifs', value: stats.active_placements, icon: '🏠', color: 'green', href: '/dashboard/placement' },
  ]

  const colorMap: Record<string, string> = {
    blue: 'bg-blue-50 text-blue-700',
    red: 'bg-red-50 text-red-700',
    yellow: 'bg-yellow-50 text-yellow-700',
    purple: 'bg-purple-50 text-purple-700',
    orange: 'bg-orange-50 text-orange-700',
    green: 'bg-green-50 text-green-700',
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
      {cards.map((card) => (
        <a key={card.label} href={card.href}>
          <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
            <div className={`inline-flex p-2 rounded-lg ${colorMap[card.color]} text-lg mb-3`}>
              {card.icon}
            </div>
            <p className="text-2xl font-bold text-gray-900">{card.value}</p>
            <p className="text-xs text-gray-500 mt-0.5 leading-tight">{card.label}</p>
          </Card>
        </a>
      ))}
    </div>
  )
}

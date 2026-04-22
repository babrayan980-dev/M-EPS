import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import type { UserRole } from '@/types'

interface Props { role?: UserRole }

const MODULES = [
  {
    id: 'discipline',
    title: 'Discipline',
    description: 'Déclarer et gérer les incidents comportementaux',
    href: '/dashboard/discipline',
    newHref: '/dashboard/discipline/new',
    color: 'bg-red-50 border-red-200',
    iconBg: 'bg-red-100',
    icon: '⚠️',
    roles: ['admin', 'manager', 'educator', 'social_worker'],
  },
  {
    id: 'childcare',
    title: 'Prise en charge',
    description: 'Suivi quotidien et logs de vie',
    href: '/dashboard/childcare',
    newHref: null,
    color: 'bg-blue-50 border-blue-200',
    iconBg: 'bg-blue-100',
    icon: '📋',
    roles: ['admin', 'manager', 'educator', 'social_worker', 'psychologist'],
  },
  {
    id: 'placement',
    title: 'Placement',
    description: 'Instruction et suivi des dossiers de placement',
    href: '/dashboard/placement',
    newHref: '/dashboard/placement/new',
    color: 'bg-green-50 border-green-200',
    iconBg: 'bg-green-100',
    icon: '🏠',
    roles: ['admin', 'manager', 'social_worker'],
  },
  {
    id: 'pvp',
    title: 'Projet de Vie',
    description: 'Plans de vie personnalisés et sorties',
    href: '/dashboard/pvp',
    newHref: '/dashboard/pvp/new',
    color: 'bg-purple-50 border-purple-200',
    iconBg: 'bg-purple-100',
    icon: '🎯',
    roles: ['admin', 'manager', 'social_worker', 'psychologist'],
  },
]

export default function ModuleQuickAccess({ role }: Props) {
  const visible = role
    ? MODULES.filter((m) => m.roles.includes(role))
    : MODULES

  return (
    <Card>
      <CardHeader>
        <CardTitle>Accès rapide aux modules</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {visible.map((mod) => (
            <div key={mod.id} className={`rounded-xl border p-4 ${mod.color}`}>
              <div className="flex items-start justify-between">
                <div className={`p-2 rounded-lg ${mod.iconBg} text-xl`}>{mod.icon}</div>
                {mod.newHref && (
                  <Link
                    href={mod.newHref}
                    className="text-xs font-medium text-blue-600 hover:text-blue-800"
                  >
                    + Nouveau
                  </Link>
                )}
              </div>
              <h3 className="font-semibold text-gray-900 mt-3">{mod.title}</h3>
              <p className="text-xs text-gray-600 mt-1">{mod.description}</p>
              <Link
                href={mod.href}
                className="inline-block mt-3 text-xs font-medium text-blue-600 hover:underline"
              >
                Accéder →
              </Link>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

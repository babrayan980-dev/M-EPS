'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn, ROLE_LABELS, ROLE_COLORS } from '@/utils'
import type { User } from '@/types'
import { canAccess } from '@/lib/auth/rbac'

interface Props { user: User & { tenant?: { name: string; logo_url?: string } } }

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Tableau de bord', icon: '⊞', permission: null },
  { href: '/dashboard/childcare', label: 'Prise en charge', icon: '👶', permission: null },
  { href: '/dashboard/discipline', label: 'Discipline', icon: '⚠', permission: 'incidents:read_all' },
  { href: '/dashboard/placement', label: 'Placement', icon: '🏠', permission: 'placements:read' },
  { href: '/dashboard/pvp', label: 'Projets de Vie', icon: '🎯', permission: 'pvp:read' },
  { href: '/dashboard/committees', label: 'Commissions', icon: '👥', permission: 'committees:read' },
  { href: '/dashboard/tasks', label: 'Mes tâches', icon: '✓', permission: null },
  { href: '/dashboard/reports', label: 'Rapports', icon: '📊', permission: 'reports:generate' },
]

export default function Sidebar({ user }: Props) {
  const pathname = usePathname()

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.permission || canAccess(user.role, item.permission as Parameters<typeof canAccess>[1])
  )

  return (
    <aside className="w-60 bg-white border-r border-gray-200 flex flex-col h-full shrink-0">
      {/* Brand */}
      <div className="px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
            EPS
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-gray-900 text-sm truncate">
              {user.tenant?.name || 'EPS Bab-Ray-An'}
            </p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {visibleItems.map((item) => {
          const isActive = item.href === '/dashboard'
            ? pathname === '/dashboard'
            : pathname.startsWith(item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )}
            >
              <span className="text-base leading-none">{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* User */}
      <div className="px-4 py-4 border-t border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 text-xs font-semibold shrink-0">
            {user.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-gray-900 truncate">{user.full_name}</p>
            <span className={cn('text-xs px-1.5 py-0.5 rounded-full', ROLE_COLORS[user.role])}>
              {ROLE_LABELS[user.role]}
            </span>
          </div>
        </div>
      </div>
    </aside>
  )
}

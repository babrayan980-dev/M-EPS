import type { UserRole } from '@/types'

// Role hierarchy (higher index = more permissions)
const ROLE_HIERARCHY: UserRole[] = [
  'committee_member',
  'educator',
  'psychologist',
  'social_worker',
  'manager',
  'admin',
]

export function hasRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return ROLE_HIERARCHY.indexOf(userRole) >= ROLE_HIERARCHY.indexOf(requiredRole)
}

export function canAccess(userRole: UserRole, permission: Permission): boolean {
  return PERMISSIONS[permission]?.includes(userRole) ?? false
}

export type Permission =
  | 'children:read_all'
  | 'children:read_assigned'
  | 'children:write'
  | 'children:delete'
  | 'incidents:create'
  | 'incidents:read_all'
  | 'incidents:read_assigned'
  | 'incidents:update'
  | 'incidents:escalate'
  | 'sanctions:create'
  | 'sanctions:approve'
  | 'placements:read'
  | 'placements:write'
  | 'placements:approve'
  | 'pvp:read'
  | 'pvp:write'
  | 'pvp:approve'
  | 'committees:create'
  | 'committees:read'
  | 'committees:vote'
  | 'decisions:create'
  | 'decisions:approve'
  | 'reports:generate'
  | 'reports:export'
  | 'ai:use'
  | 'audit:read'
  | 'admin:users'
  | 'admin:settings'

const PERMISSIONS: Record<Permission, UserRole[]> = {
  'children:read_all': ['admin', 'manager', 'social_worker', 'psychologist', 'committee_member'],
  'children:read_assigned': ['educator'],
  'children:write': ['admin', 'manager', 'social_worker'],
  'children:delete': ['admin'],

  'incidents:create': ['admin', 'manager', 'educator', 'social_worker'],
  'incidents:read_all': ['admin', 'manager', 'social_worker', 'psychologist'],
  'incidents:read_assigned': ['educator'],
  'incidents:update': ['admin', 'manager', 'social_worker'],
  'incidents:escalate': ['admin', 'manager'],

  'sanctions:create': ['admin', 'manager'],
  'sanctions:approve': ['admin', 'manager'],

  'placements:read': ['admin', 'manager', 'social_worker', 'committee_member'],
  'placements:write': ['admin', 'manager', 'social_worker'],
  'placements:approve': ['admin', 'manager'],

  'pvp:read': ['admin', 'manager', 'social_worker', 'psychologist', 'committee_member', 'educator'],
  'pvp:write': ['admin', 'manager', 'social_worker'],
  'pvp:approve': ['admin', 'manager'],

  'committees:create': ['admin', 'manager'],
  'committees:read': ['admin', 'manager', 'social_worker', 'psychologist', 'committee_member'],
  'committees:vote': ['admin', 'manager', 'committee_member'],

  'decisions:create': ['admin', 'manager'],
  'decisions:approve': ['admin', 'manager'],

  'reports:generate': ['admin', 'manager', 'social_worker', 'psychologist'],
  'reports:export': ['admin', 'manager'],

  'ai:use': ['admin', 'manager', 'social_worker', 'psychologist'],

  'audit:read': ['admin', 'manager'],

  'admin:users': ['admin'],
  'admin:settings': ['admin'],
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrateur',
  manager: 'Chef de Service',
  educator: 'Éducateur',
  social_worker: 'Assistante Sociale',
  psychologist: 'Psychologue',
  committee_member: 'Membre du Comité',
}

export const ROLE_COLORS: Record<UserRole, string> = {
  admin: 'bg-red-100 text-red-800',
  manager: 'bg-orange-100 text-orange-800',
  educator: 'bg-blue-100 text-blue-800',
  social_worker: 'bg-green-100 text-green-800',
  psychologist: 'bg-purple-100 text-purple-800',
  committee_member: 'bg-gray-100 text-gray-800',
}

export function getDashboardRoute(role: UserRole): string {
  switch (role) {
    case 'admin':
    case 'manager':
      return '/dashboard'
    case 'educator':
      return '/dashboard/childcare'
    case 'social_worker':
      return '/dashboard/placement'
    case 'psychologist':
      return '/dashboard/pvp'
    case 'committee_member':
      return '/dashboard/committees'
    default:
      return '/dashboard'
  }
}

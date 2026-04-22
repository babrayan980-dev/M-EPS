import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, differenceInYears } from 'date-fns'
import { fr } from 'date-fns/locale'
import type { IncidentSeverity, RiskLevel, TaskStatus, TaskPriority, ChildStatus } from '@/types'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date, fmt = 'dd/MM/yyyy'): string {
  return format(new Date(date), fmt, { locale: fr })
}

export function formatDateTime(date: string | Date): string {
  return format(new Date(date), 'dd/MM/yyyy à HH:mm', { locale: fr })
}

export function formatRelative(date: string | Date): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true, locale: fr })
}

export function calculateAge(dateOfBirth: string): number {
  return differenceInYears(new Date(), new Date(dateOfBirth))
}

export function generateReference(prefix: string): string {
  const year = new Date().getFullYear()
  const random = Math.floor(Math.random() * 99999).toString().padStart(5, '0')
  return `${prefix}-${year}-${random}`
}

export const SEVERITY_CONFIG: Record<IncidentSeverity, {
  label: string
  color: string
  bg: string
  description: string
  routing: string
}> = {
  level_1: {
    label: 'Niveau 1 - Mineur',
    color: 'text-green-700',
    bg: 'bg-green-100',
    description: 'Gestion par l\'éducateur référent',
    routing: 'Éducateur',
  },
  level_2: {
    label: 'Niveau 2 - Modéré',
    color: 'text-yellow-700',
    bg: 'bg-yellow-100',
    description: 'Chef de service + Assistante Sociale',
    routing: 'Manager + AS',
  },
  level_3: {
    label: 'Niveau 3 - Grave',
    color: 'text-orange-700',
    bg: 'bg-orange-100',
    description: 'Passage en commission disciplinaire',
    routing: 'Commission',
  },
  level_4: {
    label: 'Niveau 4 - Critique',
    color: 'text-red-700',
    bg: 'bg-red-100',
    description: 'Commission d\'urgence immédiate',
    routing: 'Commission urgence',
  },
}

export const RISK_CONFIG: Record<RiskLevel, { label: string; color: string; bg: string }> = {
  low: { label: 'Faible', color: 'text-green-700', bg: 'bg-green-100' },
  medium: { label: 'Modéré', color: 'text-yellow-700', bg: 'bg-yellow-100' },
  high: { label: 'Élevé', color: 'text-orange-700', bg: 'bg-orange-100' },
  critical: { label: 'Critique', color: 'text-red-700', bg: 'bg-red-100' },
}

export const TASK_STATUS_CONFIG: Record<TaskStatus, { label: string; color: string }> = {
  todo: { label: 'À faire', color: 'text-gray-600' },
  in_progress: { label: 'En cours', color: 'text-blue-600' },
  blocked: { label: 'Bloqué', color: 'text-red-600' },
  done: { label: 'Terminé', color: 'text-green-600' },
  cancelled: { label: 'Annulé', color: 'text-gray-400' },
}

export const PRIORITY_CONFIG: Record<TaskPriority, { label: string; color: string; bg: string }> = {
  low: { label: 'Faible', color: 'text-gray-600', bg: 'bg-gray-100' },
  medium: { label: 'Moyenne', color: 'text-blue-600', bg: 'bg-blue-100' },
  high: { label: 'Haute', color: 'text-orange-600', bg: 'bg-orange-100' },
  urgent: { label: 'Urgente', color: 'text-red-600', bg: 'bg-red-100' },
}

export const CHILD_STATUS_CONFIG: Record<ChildStatus, { label: string; color: string; bg: string }> = {
  intake: { label: 'Admission', color: 'text-blue-700', bg: 'bg-blue-100' },
  active: { label: 'Actif', color: 'text-green-700', bg: 'bg-green-100' },
  placed: { label: 'Placé', color: 'text-purple-700', bg: 'bg-purple-100' },
  pvp_active: { label: 'PVP Actif', color: 'text-indigo-700', bg: 'bg-indigo-100' },
  exited: { label: 'Sorti', color: 'text-gray-700', bg: 'bg-gray-100' },
  transferred: { label: 'Transféré', color: 'text-orange-700', bg: 'bg-orange-100' },
  suspended: { label: 'Suspendu', color: 'text-red-700', bg: 'bg-red-100' },
}

// Re-exports so consumers can use a single '@/utils' import
export { ROLE_LABELS, ROLE_COLORS } from '@/lib/auth/rbac'
export { estimateSeverityFromCategory } from '@/lib/ai/openai'

export function truncate(str: string, maxLength = 80): string {
  if (str.length <= maxLength) return str
  return str.slice(0, maxLength) + '…'
}

export function getInitials(fullName: string): string {
  return fullName
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('')
}

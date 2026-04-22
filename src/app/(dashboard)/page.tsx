import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import StatsGrid from '@/components/dashboard/StatsGrid'
import RecentActivity from '@/components/dashboard/RecentActivity'
import RiskRadar from '@/components/dashboard/RiskRadar'
import UpcomingTasks from '@/components/dashboard/UpcomingTasks'
import UpcomingCommittees from '@/components/dashboard/UpcomingCommittees'
import ModuleQuickAccess from '@/components/dashboard/ModuleQuickAccess'

export const metadata: Metadata = { title: 'Tableau de bord' }

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('users').select('role, tenant_id').eq('id', user!.id).single()

  // Parallel data fetches for dashboard stats
  const [
    { count: totalChildren },
    { count: openIncidents },
    { count: pendingTasks },
    { count: upcomingCommittees },
    { count: atRiskChildren },
    { count: activePlacements },
  ] = await Promise.all([
    supabase.from('children').select('*', { count: 'exact', head: true }).in('status', ['active', 'intake', 'pvp_active']),
    supabase.from('incidents').select('*', { count: 'exact', head: true }).in('status', ['open', 'under_review', 'pending_committee']),
    supabase.from('tasks').select('*', { count: 'exact', head: true }).in('status', ['todo', 'in_progress']),
    supabase.from('committees').select('*', { count: 'exact', head: true }).eq('status', 'scheduled').gte('scheduled_at', new Date().toISOString()),
    supabase.from('children').select('*', { count: 'exact', head: true }).in('risk_level', ['high', 'critical']),
    supabase.from('placements').select('*', { count: 'exact', head: true }).in('status', ['approved', 'in_placement']),
  ])

  const stats = {
    total_children: totalChildren ?? 0,
    open_incidents: openIncidents ?? 0,
    pending_tasks: pendingTasks ?? 0,
    upcoming_committees: upcomingCommittees ?? 0,
    at_risk_children: atRiskChildren ?? 0,
    active_placements: activePlacements ?? 0,
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
        <p className="text-gray-500 text-sm mt-1">Vue d&apos;ensemble de l&apos;activité</p>
      </div>

      <StatsGrid stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <ModuleQuickAccess role={profile?.role} />
          <RecentActivity />
        </div>
        <div className="space-y-6">
          <RiskRadar />
          <UpcomingTasks />
          <UpcomingCommittees />
        </div>
      </div>
    </div>
  )
}

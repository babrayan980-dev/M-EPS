import { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import PVPList from '@/components/pvp/PVPList'
import PVPStats from '@/components/pvp/PVPStats'

export const metadata: Metadata = { title: 'Projets de Vie' }

export default async function PVPPage() {
  const supabase = await createClient()

  const { data: projects, count } = await supabase
    .from('life_projects')
    .select(`
      id, reference_number, title, status, exit_scenario,
      overall_progress, target_exit_date, start_date,
      child:children(id, first_name, last_name, date_of_birth, status, risk_level),
      mentor:users!life_projects_mentor_id_fkey(id, full_name)
    `, { count: 'exact' })
    .not('status', 'in', '(completed,abandoned)')
    .order('created_at', { ascending: false })
    .limit(50)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projets de Vie Personnalisés</h1>
          <p className="text-gray-500 text-sm mt-1">{count ?? 0} PVP actif(s)</p>
        </div>
        <Link
          href="/dashboard/pvp/new"
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          + Nouveau PVP
        </Link>
      </div>

      <PVPStats />
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <PVPList projects={(projects ?? []) as any} />
    </div>
  )
}

import { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import PlacementKanban from '@/components/placement/PlacementKanban'
import PlacementStats from '@/components/placement/PlacementStats'

export const metadata: Metadata = { title: 'Placements' }

export default async function PlacementPage() {
  const supabase = await createClient()

  const { data: placements, count } = await supabase
    .from('placements')
    .select(`
      id, reference_number, placement_type, status, intake_date,
      target_placement_date, documents_complete,
      child:children(id, first_name, last_name, date_of_birth, gender),
      case_manager:users!placements_case_manager_id_fkey(id, full_name)
    `, { count: 'exact' })
    .not('status', 'in', '(closed)')
    .order('intake_date', { ascending: false })
    .limit(60)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Module Placement</h1>
          <p className="text-gray-500 text-sm mt-1">{count ?? 0} dossier(s) actif(s)</p>
        </div>
        <Link
          href="/dashboard/placement/new"
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          + Nouveau dossier
        </Link>
      </div>

      <PlacementStats />
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <PlacementKanban placements={(placements ?? []) as any} />
    </div>
  )
}

import { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import IncidentKanban from '@/components/discipline/IncidentKanban'
import IncidentStats from '@/components/discipline/IncidentStats'

export const metadata: Metadata = { title: 'Discipline' }

export default async function DisciplinePage() {
  const supabase = await createClient()

  const [
    { data: incidents },
    { count: level3Plus },
    { count: openCount },
  ] = await Promise.all([
    supabase
      .from('incidents')
      .select(`
        id, reference_number, title, severity, status, occurred_at,
        child:children(id, first_name, last_name),
        reporter:users!incidents_reported_by_fkey(full_name)
      `)
      .not('status', 'in', '(closed)')
      .order('occurred_at', { ascending: false })
      .limit(50),
    supabase.from('incidents').select('*', { count: 'exact', head: true })
      .in('severity', ['level_3', 'level_4']).not('status', 'eq', 'closed'),
    supabase.from('incidents').select('*', { count: 'exact', head: true })
      .eq('status', 'open'),
  ])

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Module Discipline</h1>
          <p className="text-gray-500 text-sm mt-1">
            {openCount} incident(s) ouvert(s) · {level3Plus} nécessitant une commission
          </p>
        </div>
        <Link
          href="/dashboard/discipline/new"
          className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          + Nouvel incident
        </Link>
      </div>

      <IncidentStats />

      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <IncidentKanban incidents={(incidents ?? []) as any} />
    </div>
  )
}

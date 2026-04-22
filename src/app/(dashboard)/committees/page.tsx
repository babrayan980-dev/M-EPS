import { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import CommitteeList from '@/components/committees/CommitteeList'

export const metadata: Metadata = { title: 'Commissions' }

export default async function CommitteesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('users').select('role').eq('id', user!.id).single()

  const { data: upcoming } = await supabase
    .from('committees')
    .select(`
      id, reference_number, committee_type, status, scheduled_at,
      location, is_virtual, quorum_met,
      child:children(id, first_name, last_name),
      convener:users!committees_convened_by_fkey(id, full_name)
    `)
    .in('status', ['scheduled', 'in_progress'])
    .gte('scheduled_at', new Date().toISOString())
    .order('scheduled_at')
    .limit(20)

  const { data: past } = await supabase
    .from('committees')
    .select(`
      id, reference_number, committee_type, status, scheduled_at,
      child:children(id, first_name, last_name)
    `)
    .eq('status', 'completed')
    .order('scheduled_at', { ascending: false })
    .limit(20)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Commissions</h1>
          <p className="text-gray-500 text-sm mt-1">{upcoming?.length ?? 0} commission(s) à venir</p>
        </div>
        {['admin', 'manager'].includes(profile?.role || '') && (
          <Link
            href="/dashboard/committees/new"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            + Convoquer une commission
          </Link>
        )}
      </div>

      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <CommitteeList upcoming={(upcoming ?? []) as any} past={(past ?? []) as any} userRole={profile?.role} />
    </div>
  )
}

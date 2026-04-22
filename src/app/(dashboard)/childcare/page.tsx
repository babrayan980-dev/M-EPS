import { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import ChildrenGrid from '@/components/children/ChildrenGrid'
import ChildrenFilters from '@/components/children/ChildrenFilters'

export const metadata: Metadata = { title: 'Prise en charge' }

export default async function ChildcarePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('users').select('role').eq('id', user!.id).single()

  const { data: children, count } = await supabase
    .from('children')
    .select(`
      id, first_name, last_name, reference_number, date_of_birth, gender,
      status, risk_level, ai_risk_score, intake_date,
      primary_educator:users!children_primary_educator_id_fkey(id, full_name),
      social_worker:users!children_social_worker_id_fkey(id, full_name)
    `, { count: 'exact' })
    .eq('is_anonymized', false)
    .in('status', ['intake', 'active', 'pvp_active'])
    .order('last_name')
    .limit(50)

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Prise en charge</h1>
          <p className="text-gray-500 text-sm mt-1">{count ?? 0} enfant(s) en suivi actif</p>
        </div>
        {['admin', 'manager', 'social_worker'].includes(profile?.role || '') && (
          <Link
            href="/dashboard/children/new"
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            + Nouvelle admission
          </Link>
        )}
      </div>

      <ChildrenFilters />
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <ChildrenGrid children={(children ?? []) as any} />
    </div>
  )
}

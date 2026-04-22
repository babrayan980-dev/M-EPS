import { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import IncidentForm from '@/components/discipline/IncidentForm'

export const metadata: Metadata = { title: 'Déclarer un incident' }

export default async function NewIncidentPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('users').select('role').eq('id', user!.id).single()

  const { data: children } = await supabase
    .from('children')
    .select('id, first_name, last_name, reference_number')
    .in('status', ['active', 'intake', 'pvp_active'])
    .order('last_name')

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Déclarer un incident</h1>
        <p className="text-gray-500 text-sm mt-1">
          Le niveau de gravité sera calculé automatiquement et le dossier routé vers les personnes concernées.
        </p>
      </div>
      <IncidentForm children={children ?? []} userRole={profile?.role} />
    </div>
  )
}

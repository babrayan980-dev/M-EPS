import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ChildProfile from '@/components/children/ChildProfile'

interface Props { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from('children')
    .select('first_name, last_name')
    .eq('id', id)
    .single()
  return { title: data ? `${data.first_name} ${data.last_name}` : 'Profil enfant' }
}

export default async function ChildDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: child } = await supabase
    .from('children')
    .select(`
      *,
      primary_educator:users!children_primary_educator_id_fkey(id, full_name, role, avatar_url),
      social_worker:users!children_social_worker_id_fkey(id, full_name, role, avatar_url),
      psychologist:users!children_psychologist_id_fkey(id, full_name, role, avatar_url)
    `)
    .eq('id', id)
    .single()

  if (!child) notFound()

  const [
    { data: incidents },
    { data: careLogs },
    { data: placements },
    { data: lifeProjects },
    { data: evaluations },
    { data: tasks },
  ] = await Promise.all([
    supabase.from('incidents').select('id, title, severity, status, occurred_at').eq('child_id', id).order('occurred_at', { ascending: false }).limit(10),
    supabase.from('care_logs').select('id, log_date, log_type, mood_score, behavior_score, notes').eq('child_id', id).order('log_date', { ascending: false }).limit(10),
    supabase.from('placements').select('id, reference_number, placement_type, status, intake_date').eq('child_id', id).order('intake_date', { ascending: false }),
    supabase.from('life_projects').select('id, reference_number, title, status, overall_progress').eq('child_id', id).order('created_at', { ascending: false }),
    supabase.from('evaluations').select('id, evaluation_type, evaluation_date, overall_score, status').eq('child_id', id).order('evaluation_date', { ascending: false }).limit(5),
    supabase.from('tasks').select('id, title, status, priority, due_date').eq('child_id', id).not('status', 'in', '(done,cancelled)').order('due_date', { ascending: true }).limit(10),
  ])

  return (
    <ChildProfile
      child={child}
      incidents={incidents ?? []}
      careLogs={careLogs ?? []}
      placements={placements ?? []}
      lifeProjects={lifeProjects ?? []}
      evaluations={evaluations ?? []}
      tasks={tasks ?? []}
    />
  )
}

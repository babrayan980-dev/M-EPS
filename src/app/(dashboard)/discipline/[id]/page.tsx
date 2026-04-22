import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import IncidentDetail from '@/components/discipline/IncidentDetail'

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('incidents').select('title').eq('id', id).single()
  return { title: data?.title || 'Incident' }
}

export default async function IncidentDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: incident } = await supabase
    .from('incidents')
    .select(`
      *,
      child:children(*),
      reporter:users!incidents_reported_by_fkey(id, full_name, role, avatar_url),
      assignee:users!incidents_assigned_to_fkey(id, full_name, role, avatar_url),
      sanctions(*)
    `)
    .eq('id', id)
    .single()

  if (!incident) notFound()

  const { data: comments } = await supabase
    .from('comments')
    .select(`*, author:users!comments_author_id_fkey(id, full_name, role, avatar_url)`)
    .eq('incident_id', id)
    .order('created_at', { ascending: true })

  const { data: timeline } = await supabase
    .from('activity_logs')
    .select('*')
    .eq('resource_type', 'incidents')
    .eq('resource_id', id)
    .order('created_at', { ascending: false })
    .limit(20)

  return (
    <IncidentDetail
      incident={incident}
      comments={comments ?? []}
      timeline={timeline ?? []}
    />
  )
}

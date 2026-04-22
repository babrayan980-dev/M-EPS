import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PVPDetail from '@/components/pvp/PVPDetail'

interface Props { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('life_projects').select('title').eq('id', id).single()
  return { title: data?.title || 'Projet de vie' }
}

export default async function PVPDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: project } = await supabase
    .from('life_projects')
    .select(`
      *,
      child:children(*),
      mentor:users!life_projects_mentor_id_fkey(id, full_name, role, avatar_url)
    `)
    .eq('id', id)
    .single()

  if (!project) notFound()

  const [{ data: milestones }, { data: comments }, { data: documents }] = await Promise.all([
    supabase.from('pvp_milestones').select(`*, created_by:users!pvp_milestones_created_by_fkey(full_name)`).eq('life_project_id', id).order('target_date'),
    supabase.from('comments').select(`*, author:users!comments_author_id_fkey(id, full_name, avatar_url)`).eq('life_project_id', id).order('created_at'),
    supabase.from('documents').select('*').eq('related_life_project_id', id).order('created_at', { ascending: false }),
  ])

  return (
    <PVPDetail
      project={project}
      milestones={milestones ?? []}
      comments={comments ?? []}
      documents={documents ?? []}
    />
  )
}

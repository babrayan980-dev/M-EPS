import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import PlacementDetail from '@/components/placement/PlacementDetail'

interface Props { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('placements').select('reference_number').eq('id', id).single()
  return { title: `Placement ${data?.reference_number || ''}` }
}

export default async function PlacementDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: placement } = await supabase
    .from('placements')
    .select(`
      *,
      child:children(*),
      case_manager:users!placements_case_manager_id_fkey(id, full_name, role, avatar_url),
      social_worker:users!placements_social_worker_id_fkey(id, full_name, role, avatar_url)
    `)
    .eq('id', id)
    .single()

  if (!placement) notFound()

  const [{ data: documents }, { data: comments }, { data: decisions }] = await Promise.all([
    supabase.from('documents').select('*').eq('related_placement_id', id).order('created_at', { ascending: false }),
    supabase.from('comments').select(`*, author:users!comments_author_id_fkey(id, full_name, avatar_url)`).eq('placement_id', id).order('created_at'),
    supabase.from('decisions').select('*').eq('committee_id', placement.committee_id ?? '00000000-0000-0000-0000-000000000000').limit(5),
  ])

  return (
    <PlacementDetail
      placement={placement}
      documents={documents ?? []}
      comments={comments ?? []}
      decisions={decisions ?? []}
    />
  )
}

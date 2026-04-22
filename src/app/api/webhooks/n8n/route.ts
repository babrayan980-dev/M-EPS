import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

// n8n calls back here after completing a workflow
export async function POST(request: NextRequest) {
  const secret = request.headers.get('x-webhook-secret')
  if (secret !== process.env.N8N_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { workflow_name, workflow_id, tenant_id, status, output, error_message,
    child_id, related_resource_type, related_resource_id, trigger_payload } = body

  const supabase = await createAdminClient()

  await supabase.from('workflow_runs').insert({
    tenant_id,
    workflow_name,
    workflow_id,
    trigger_type: trigger_payload?.trigger || 'unknown',
    trigger_payload,
    status: status || 'success',
    error_message,
    output,
    child_id,
    related_resource_type,
    related_resource_id,
    completed_at: new Date().toISOString(),
  })

  // Handle post-workflow side effects
  if (status === 'success' && workflow_name === 'document-generation' && output?.document_url) {
    await supabase.from('documents').insert({
      tenant_id,
      uploaded_by: output.requested_by,
      child_id,
      [related_resource_type ? `related_${related_resource_type.slice(0, -1)}_id` : 'related_incident_id']: related_resource_id,
      document_type: output.document_type || 'other',
      title: output.document_title || 'Document généré',
      file_name: output.file_name || 'document.pdf',
      file_url: output.document_url,
      mime_type: 'application/pdf',
      is_generated: true,
    })
  }

  return NextResponse.json({ received: true })
}

'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Textarea'
import { SEVERITY_CONFIG, formatDateTime, formatDate } from '@/utils'
import type { Incident } from '@/types'

interface Props {
  incident: Incident & { child?: { id: string; first_name: string; last_name: string } }
  comments: { id: string; content: string; created_at: string; author?: { full_name: string; avatar_url?: string } }[]
  timeline: { id: string; action: string; created_at: string; description?: string }[]
}

export default function IncidentDetail({ incident, comments, timeline }: Props) {
  const [aiLoading, setAiLoading] = useState(false)
  const [aiSummary, setAiSummary] = useState(incident.ai_summary)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const sev = SEVERITY_CONFIG[incident.severity]

  async function requestAISummary() {
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incident_id: incident.id }),
      })
      const data = await res.json()
      setAiSummary(data.summary)
    } finally {
      setAiLoading(false)
    }
  }

  async function submitComment() {
    if (!comment.trim()) return
    setSubmitting(true)
    await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ incident_id: incident.id, content: comment }),
    })
    setComment('')
    setSubmitting(false)
    window.location.reload()
  }

  return (
    <div className="space-y-6 max-w-5xl animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/dashboard/discipline" className="text-sm text-gray-400 hover:text-gray-600">← Discipline</Link>
            <span className="text-gray-300">/</span>
            <span className="text-sm text-gray-500 font-mono">{incident.reference_number}</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{incident.title}</h1>
          <div className="flex items-center gap-3 mt-2">
            <span className={`text-sm font-medium px-2 py-0.5 rounded-full ${sev.bg} ${sev.color}`}>
              {sev.label}
            </span>
            <span className="text-xs text-gray-500">
              {formatDateTime(incident.occurred_at)}
            </span>
            {incident.child && (
              <Link href={`/dashboard/children/${incident.child.id}`} className="text-sm text-blue-600 font-medium hover:underline">
                {incident.child.first_name} {incident.child.last_name}
              </Link>
            )}
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={requestAISummary} loading={aiLoading}>
            ✦ Analyse IA
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* AI Summary */}
          {aiSummary && (
            <Card className="border-l-4 border-l-indigo-500 bg-indigo-50/30">
              <CardContent className="pt-4">
                <p className="text-xs font-semibold text-indigo-600 mb-2">✦ Analyse IA</p>
                <p className="text-sm text-gray-700 leading-relaxed">{aiSummary}</p>
                {incident.ai_suggested_actions?.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-medium text-gray-600 mb-1">Actions suggérées:</p>
                    <ul className="space-y-1">
                      {incident.ai_suggested_actions.map((a, i) => (
                        <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5">
                          <span className="text-indigo-400 mt-0.5">→</span>
                          {a.action}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Description */}
          <Card>
            <CardHeader><CardTitle>Description des faits</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{incident.description}</p>
              {incident.location && (
                <p className="text-sm text-gray-500 mt-3">📍 {incident.location}</p>
              )}
            </CardContent>
          </Card>

          {/* Sanctions */}
          {incident.sanctions && incident.sanctions.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Sanctions prononcées</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {incident.sanctions.map((s) => (
                  <div key={s.id} className="bg-red-50 rounded-lg p-3 border border-red-100">
                    <p className="text-sm font-medium text-red-800">{s.sanction_type.replace(/_/g, ' ')}</p>
                    <p className="text-sm text-gray-600 mt-1">{s.description}</p>
                    {s.start_date && (
                      <p className="text-xs text-gray-400 mt-1">
                        Du {formatDate(s.start_date)}{s.end_date ? ` au ${formatDate(s.end_date)}` : ''}
                      </p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Comments */}
          <Card>
            <CardHeader><CardTitle>Commentaires ({comments.length})</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-3">
                  <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium text-gray-600 shrink-0">
                    {c.author?.full_name?.split(' ').map((n) => n[0]).join('').slice(0, 2) || '?'}
                  </div>
                  <div className="flex-1 bg-gray-50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-gray-800">{c.author?.full_name}</span>
                      <span className="text-xs text-gray-400">{formatDateTime(c.created_at)}</span>
                    </div>
                    <p className="text-sm text-gray-700">{c.content}</p>
                  </div>
                </div>
              ))}
              <div className="space-y-2">
                <Textarea
                  placeholder="Ajouter un commentaire..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                />
                <Button size="sm" onClick={submitComment} loading={submitting} disabled={!comment.trim()}>
                  Commenter
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Statut</p>
                <Badge variant="default" className="mt-1">{incident.status.replace(/_/g, ' ')}</Badge>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Déclaré par</p>
                <p className="text-sm text-gray-700 mt-1">{(incident as any).reporter?.full_name || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Routage</p>
                <p className="text-sm font-medium text-gray-800 mt-1">{sev.routing}</p>
              </div>
              {incident.is_recurring && (
                <div className="bg-orange-50 rounded-lg p-2 text-xs text-orange-700 font-medium">
                  ⚠ Comportement récidiviste
                </div>
              )}
              {incident.escalated_to_committee && (
                <div className="bg-red-50 rounded-lg p-2 text-xs text-red-700 font-medium">
                  Commission saisie
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

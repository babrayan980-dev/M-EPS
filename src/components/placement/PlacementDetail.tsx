'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { formatDate, calculateAge } from '@/utils'
import type { Placement, Document, Decision } from '@/types'

interface Props {
  placement: Placement
  documents: Document[]
  comments: { id: string; content: string; created_at: string; author?: { full_name: string } }[]
  decisions: Decision[]
}

const STATUS_STEPS = [
  { id: 'pending_intake', label: 'Saisine' },
  { id: 'documents_requested', label: 'Documents' },
  { id: 'under_evaluation', label: 'Évaluation' },
  { id: 'pending_committee', label: 'Commission' },
  { id: 'approved', label: 'Approuvé' },
  { id: 'in_placement', label: 'Placement' },
  { id: 'post_placement', label: 'Suivi' },
]

export default function PlacementDetail({ placement, documents, comments, decisions }: Props) {
  const [aiLoading, setAiLoading] = useState(false)
  const [aiReco, setAiReco] = useState(placement.ai_placement_recommendation)

  const currentStepIndex = STATUS_STEPS.findIndex((s) => s.id === placement.status)

  async function getAIReco() {
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai/placement-recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ placement_id: placement.id }),
      })
      const data = await res.json()
      setAiReco(data.recommendation)
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-5xl animate-fade-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/dashboard/placement" className="text-sm text-gray-400 hover:text-gray-600">← Placement</Link>
            <span className="text-gray-300">/</span>
            <span className="text-sm text-gray-500 font-mono">{placement.reference_number}</span>
          </div>
          {placement.child && (
            <h1 className="text-2xl font-bold text-gray-900">
              {(placement.child as any).last_name} {(placement.child as any).first_name}
            </h1>
          )}
          <p className="text-sm text-gray-500 mt-1">Dossier de placement · {placement.placement_type.replace(/_/g, ' ')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={getAIReco} loading={aiLoading}>✦ Analyse IA</Button>
      </div>

      {/* Progress stepper */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex items-center gap-0">
            {STATUS_STEPS.map((step, i) => {
              const done = i < currentStepIndex
              const active = i === currentStepIndex
              return (
                <div key={step.id} className="flex items-center flex-1 min-w-0">
                  <div className={`flex flex-col items-center min-w-0 ${i === 0 ? '' : ''}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 shrink-0 ${
                      done ? 'bg-green-500 border-green-500 text-white'
                      : active ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-white border-gray-200 text-gray-400'
                    }`}>
                      {done ? '✓' : i + 1}
                    </div>
                    <p className={`text-[10px] mt-1 text-center truncate max-w-[60px] ${active ? 'text-blue-600 font-medium' : 'text-gray-400'}`}>
                      {step.label}
                    </p>
                  </div>
                  {i < STATUS_STEPS.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-1 mt-[-14px] ${done ? 'bg-green-400' : 'bg-gray-200'}`} />
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* AI Recommendation */}
      {aiReco && (
        <Card className="border-l-4 border-l-indigo-500 bg-indigo-50/30">
          <CardContent className="pt-4">
            <p className="text-xs font-semibold text-indigo-600 mb-2">✦ Recommandation IA</p>
            <p className="text-sm text-gray-700">{aiReco}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Documents checklist */}
          <Card>
            <CardHeader><CardTitle>Documents requis</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {(placement.documents_checklist || []).map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                      item.uploaded ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
                    }`}>
                      {item.uploaded ? '✓' : '○'}
                    </span>
                    <span className={`text-sm ${item.uploaded ? 'text-gray-700' : 'text-gray-500'}`}>
                      {item.name}
                      {item.required && !item.uploaded && <span className="text-red-400 ml-1">*</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Post-placement visits */}
          {placement.post_placement_visits?.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Visites de suivi</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {placement.post_placement_visits.map((visit, i) => (
                  <div key={i} className="border border-gray-100 rounded-lg p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-800">{formatDate(visit.date)}</span>
                      {visit.child_wellbeing_score && (
                        <span className="text-xs text-gray-400">Bien-être: {visit.child_wellbeing_score}/10</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600">{visit.notes}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div>
                <p className="text-xs text-gray-400">Type de placement</p>
                <p className="text-sm font-medium text-gray-800 mt-0.5 capitalize">
                  {placement.placement_type.replace(/_/g, ' ')}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Date d&apos;entrée</p>
                <p className="text-sm font-medium text-gray-800 mt-0.5">{formatDate(placement.intake_date)}</p>
              </div>
              {placement.target_placement_date && (
                <div>
                  <p className="text-xs text-gray-400">Date visée</p>
                  <p className="text-sm font-medium text-gray-800 mt-0.5">{formatDate(placement.target_placement_date)}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-gray-400">Référent dossier</p>
                <p className="text-sm font-medium text-gray-800 mt-0.5">
                  {(placement.case_manager as any)?.full_name || '—'}
                </p>
              </div>
              {placement.rationale && (
                <div>
                  <p className="text-xs text-gray-400">Motivation</p>
                  <p className="text-sm text-gray-600 mt-0.5">{placement.rationale}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {decisions.length > 0 && (
            <Card>
              <CardHeader><CardTitle>Décisions</CardTitle></CardHeader>
              <CardContent className="space-y-2 pt-0">
                {decisions.map((d) => (
                  <div key={d.id} className="bg-gray-50 rounded-lg p-2">
                    <p className="text-xs font-medium text-gray-800">{d.title}</p>
                    <Badge variant={d.status === 'approved' ? 'success' : 'default'} className="mt-1 text-[10px]">
                      {d.status}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

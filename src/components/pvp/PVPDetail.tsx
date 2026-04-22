'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { formatDate, calculateAge } from '@/utils'
import type { LifeProject } from '@/types'

interface Milestone {
  id: string
  title: string
  category: string
  target_date: string
  status: string
  completed_date?: string
  description?: string
}

interface Props {
  project: LifeProject
  milestones: Milestone[]
  comments: { id: string; content: string; created_at: string; author?: { full_name: string } }[]
  documents: { id: string; title: string; document_type: string; file_url: string; created_at: string }[]
}

const CATEGORY_ICONS: Record<string, string> = {
  education: '🎓', employment: '💼', housing: '🏠',
  social: '👥', health: '❤️', family: '👨‍👩‍👧', financial: '💰', other: '📌',
}

export default function PVPDetail({ project, milestones, comments, documents }: Props) {
  const [aiLoading, setAiLoading] = useState(false)
  const [aiPlan, setAiPlan] = useState(project.ai_action_plan || [])

  async function generateAIPlan() {
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai/action-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ life_project_id: project.id }),
      })
      const data = await res.json()
      setAiPlan(data.actions)
    } finally {
      setAiLoading(false)
    }
  }

  const completedMilestones = milestones.filter((m) => m.status === 'done').length

  return (
    <div className="space-y-6 max-w-5xl animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/dashboard/pvp" className="text-sm text-gray-400 hover:text-gray-600">← PVP</Link>
            <span className="text-gray-300">/</span>
            <span className="text-sm text-gray-500 font-mono">{project.reference_number}</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{project.title}</h1>
          {project.child && (
            <p className="text-gray-500 text-sm mt-1">
              {(project.child as any).last_name} {(project.child as any).first_name} ·{' '}
              {calculateAge((project.child as any).date_of_birth)} ans
            </p>
          )}
        </div>
        <Button variant="outline" size="sm" onClick={generateAIPlan} loading={aiLoading}>
          ✦ Plan IA
        </Button>
      </div>

      {/* Progress */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-gray-700">Progression globale</p>
            <span className="text-lg font-bold text-purple-600">{project.overall_progress}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-3">
            <div className="bg-purple-500 h-3 rounded-full transition-all" style={{ width: `${project.overall_progress}%` }} />
          </div>
          <div className="flex items-center justify-between mt-2 text-xs text-gray-400">
            <span>{completedMilestones}/{milestones.length} jalons complétés</span>
            {project.target_exit_date && <span>Sortie visée: {formatDate(project.target_exit_date)}</span>}
          </div>
        </CardContent>
      </Card>

      {/* AI Action Plan */}
      {aiPlan.length > 0 && (
        <Card className="border-l-4 border-l-indigo-500 bg-indigo-50/30">
          <CardHeader><CardTitle>✦ Plan d&apos;actions IA</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {aiPlan.map((action: any, i: number) => (
              <div key={i} className="flex items-start gap-3 bg-white rounded-lg p-3 border border-indigo-100">
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0 ${
                  action.priority === 'high' ? 'bg-red-100 text-red-700' :
                  action.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'
                }`}>{action.priority}</span>
                <div>
                  <p className="text-sm font-medium text-gray-800">{action.action}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{action.rationale}</p>
                  {action.timeline && <p className="text-xs text-indigo-500 mt-0.5">⏱ {action.timeline}</p>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {/* Milestones */}
          <Card>
            <CardHeader>
              <CardTitle>Jalons ({milestones.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {milestones.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-4">Aucun jalon défini</p>
              )}
              {milestones.map((m) => (
                <div key={m.id} className={`flex items-start gap-3 p-3 rounded-lg border ${
                  m.status === 'done' ? 'bg-green-50 border-green-100' : 'bg-white border-gray-100'
                }`}>
                  <span className="text-lg shrink-0">{CATEGORY_ICONS[m.category] || '📌'}</span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-medium ${m.status === 'done' ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                      {m.title}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Cible: {formatDate(m.target_date)}
                      {m.completed_date && ` · Complété: ${formatDate(m.completed_date)}`}
                    </p>
                  </div>
                  <Badge className={m.status === 'done' ? 'bg-green-100 text-green-700 border-0' : 'bg-gray-100 text-gray-600 border-0'}>
                    {m.status === 'done' ? '✓' : m.status.replace(/_/g, ' ')}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div>
                <p className="text-xs text-gray-400">Scénario de sortie</p>
                <p className="text-sm font-medium text-gray-800 mt-0.5 capitalize">
                  {project.exit_scenario?.replace(/_/g, ' ') || '—'}
                </p>
              </div>
              {project.mentor && (
                <div>
                  <p className="text-xs text-gray-400">Mentor</p>
                  <p className="text-sm font-medium text-gray-800 mt-0.5">{(project.mentor as any).full_name}</p>
                </div>
              )}
              {project.family_support_level && (
                <div>
                  <p className="text-xs text-gray-400">Soutien familial</p>
                  <p className="text-sm font-medium text-gray-800 mt-0.5 capitalize">{project.family_support_level}</p>
                </div>
              )}
              {project.child_interests?.length ? (
                <div>
                  <p className="text-xs text-gray-400">Intérêts</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {project.child_interests.map((i) => (
                      <span key={i} className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full">{i}</span>
                    ))}
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

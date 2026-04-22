'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { CHILD_STATUS_CONFIG, RISK_CONFIG, SEVERITY_CONFIG, calculateAge, formatDate } from '@/utils'
import type { Child, IncidentSeverity, ChildStatus, RiskLevel } from '@/types'

interface Props {
  child: Child
  incidents: { id: string; title: string; severity: IncidentSeverity; status: string; occurred_at: string }[]
  careLogs: { id: string; log_date: string; log_type: string; mood_score?: number; behavior_score?: number; notes: string }[]
  placements: { id: string; reference_number: string; placement_type: string; status: string; intake_date: string }[]
  lifeProjects: { id: string; reference_number: string; title: string; status: string; overall_progress: number }[]
  evaluations: { id: string; evaluation_type: string; evaluation_date: string; overall_score?: number; status: string }[]
  tasks: { id: string; title: string; status: string; priority: string; due_date?: string }[]
}

const TABS = [
  { id: 'overview', label: 'Vue d\'ensemble' },
  { id: 'discipline', label: 'Discipline' },
  { id: 'logs', label: 'Logs de vie' },
  { id: 'placements', label: 'Placements' },
  { id: 'pvp', label: 'PVP' },
  { id: 'timeline', label: 'Timeline' },
]

export default function ChildProfile({ child, incidents, careLogs, placements, lifeProjects, evaluations, tasks }: Props) {
  const [tab, setTab] = useState('overview')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiRisk, setAiRisk] = useState<string | null>(child.ai_profile_summary || null)

  const age = calculateAge(child.date_of_birth)
  const status = CHILD_STATUS_CONFIG[child.status as ChildStatus]
  const risk = RISK_CONFIG[child.risk_level as RiskLevel]

  async function runRiskAssessment() {
    setAiLoading(true)
    try {
      const res = await fetch('/api/ai/risk-assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ child_id: child.id }),
      })
      const data = await res.json()
      setAiRisk(data.summary)
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <div className="space-y-6 max-w-6xl animate-fade-in">
      {/* Profile header */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="flex items-start gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-200 flex items-center justify-center text-blue-700 font-bold text-xl shrink-0">
            {child.first_name[0]}{child.last_name[0]}
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{child.last_name} {child.first_name}</h1>
                <div className="flex items-center gap-3 mt-1 flex-wrap">
                  <span className="text-sm text-gray-500">{age} ans · Né(e) le {formatDate(child.date_of_birth)}</span>
                  <Badge className={`${status.bg} ${status.color} border-0`}>{status.label}</Badge>
                  <Badge className={`${risk.bg} ${risk.color} border-0`}>Risque: {risk.label}</Badge>
                </div>
                <p className="text-xs text-gray-400 mt-1 font-mono">{child.reference_number}</p>
              </div>
              <Button variant="outline" size="sm" onClick={runRiskAssessment} loading={aiLoading}>
                ✦ Évaluation IA
              </Button>
            </div>

            {/* AI Risk Summary */}
            {aiRisk && (
              <div className="mt-4 bg-indigo-50 rounded-xl p-3 border border-indigo-100">
                <p className="text-xs font-semibold text-indigo-600 mb-1">✦ Profil IA</p>
                <p className="text-sm text-gray-700">{aiRisk}</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick info */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-5 border-t border-gray-100">
          <div>
            <p className="text-xs text-gray-400">Éducateur référent</p>
            <p className="text-sm font-medium text-gray-700 mt-0.5">
              {child.primary_educator?.full_name || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Assistante Sociale</p>
            <p className="text-sm font-medium text-gray-700 mt-0.5">
              {child.social_worker?.full_name || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Psychologue</p>
            <p className="text-sm font-medium text-gray-700 mt-0.5">
              {child.psychologist?.full_name || '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400">Entrée le</p>
            <p className="text-sm font-medium text-gray-700 mt-0.5">{formatDate(child.intake_date)}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-1 -mb-px overflow-x-auto scrollbar-hide">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { label: 'Incidents actifs', value: incidents.filter(i => i.status !== 'closed').length, color: 'text-red-600', href: `/dashboard/discipline?child_id=${child.id}` },
            { label: 'Tâches ouvertes', value: tasks.length, color: 'text-yellow-600', href: `/dashboard/tasks?child_id=${child.id}` },
            { label: 'PVP actif', value: lifeProjects.filter(p => ['active','on_track','at_risk'].includes(p.status)).length, color: 'text-purple-600', href: `/dashboard/pvp?child_id=${child.id}` },
          ].map((stat) => (
            <a key={stat.label} href={stat.href}>
              <Card className="p-4 hover:shadow-md transition-shadow text-center">
                <p className={`text-3xl font-bold ${stat.color}`}>{stat.value}</p>
                <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
              </Card>
            </a>
          ))}
        </div>
      )}

      {tab === 'discipline' && (
        <Card>
          <CardHeader>
            <CardTitle>Incidents ({incidents.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {incidents.length === 0 ? (
              <p className="text-sm text-gray-400 px-5 py-6 text-center">Aucun incident enregistré</p>
            ) : (
              <ul className="divide-y divide-gray-50">
                {incidents.map((inc) => {
                  const sev = SEVERITY_CONFIG[inc.severity]
                  return (
                    <li key={inc.id}>
                      <Link href={`/dashboard/discipline/${inc.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50">
                        <div>
                          <p className="text-sm font-medium text-gray-800">{inc.title}</p>
                          <p className="text-xs text-gray-400">{formatDate(inc.occurred_at)}</p>
                        </div>
                        <Badge className={`${sev.bg} ${sev.color} border-0 shrink-0`}>N{inc.severity.slice(-1)}</Badge>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'logs' && (
        <Card>
          <CardHeader><CardTitle>Logs de vie ({careLogs.length})</CardTitle></CardHeader>
          <CardContent className="p-0">
            {careLogs.length === 0 ? (
              <p className="text-sm text-gray-400 px-5 py-6 text-center">Aucun log enregistré</p>
            ) : (
              <ul className="divide-y divide-gray-50">
                {careLogs.map((log) => (
                  <li key={log.id} className="px-5 py-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-gray-600 capitalize">{log.log_type.replace(/_/g, ' ')}</span>
                      <span className="text-xs text-gray-400">{formatDate(log.log_date)}</span>
                    </div>
                    <p className="text-sm text-gray-700 line-clamp-2">{log.notes}</p>
                    {log.mood_score && (
                      <div className="flex gap-3 mt-1">
                        <span className="text-xs text-gray-400">Humeur: <strong>{log.mood_score}/10</strong></span>
                        {log.behavior_score && <span className="text-xs text-gray-400">Comportement: <strong>{log.behavior_score}/10</strong></span>}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'pvp' && (
        <div className="space-y-4">
          {lifeProjects.map((proj) => (
            <Link key={proj.id} href={`/dashboard/pvp/${proj.id}`}>
              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-medium text-gray-900">{proj.title}</p>
                      <p className="text-xs text-gray-400 font-mono">{proj.reference_number}</p>
                    </div>
                    <Badge>{proj.status.replace(/_/g, ' ')}</Badge>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5">
                    <div className="bg-purple-500 h-1.5 rounded-full" style={{ width: `${proj.overall_progress}%` }} />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{proj.overall_progress}% complété</p>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

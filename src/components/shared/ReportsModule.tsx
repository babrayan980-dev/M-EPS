'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { Input } from '@/components/ui/Input'

interface ChildOption { id: string; first_name: string; last_name: string; reference_number: string }

export default function ReportsModule() {
  const [children, setChildren] = useState<ChildOption[]>([])
  const [childId, setChildId] = useState('')
  const [periodFrom, setPeriodFrom] = useState('')
  const [periodTo, setPeriodTo] = useState('')
  const [loading, setLoading] = useState(false)
  const [report, setReport] = useState<any>(null)
  const supabase = createClient()

  useEffect(() => {
    supabase.from('children').select('id, first_name, last_name, reference_number')
      .in('status', ['active', 'intake', 'pvp_active'])
      .order('last_name')
      .then(({ data }) => setChildren(data ?? []))

    const now = new Date()
    const threeMonthsAgo = new Date()
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
    setPeriodTo(now.toISOString().split('T')[0])
    setPeriodFrom(threeMonthsAgo.toISOString().split('T')[0])
  }, [])

  async function generateReport() {
    if (!childId || !periodFrom || !periodTo) return
    setLoading(true)
    setReport(null)
    try {
      const res = await fetch('/api/ai/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ child_id: childId, period_from: periodFrom, period_to: periodTo }),
      })
      const data = await res.json()
      setReport(data)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div>
        <Card>
          <CardHeader><CardTitle>Générer un rapport IA</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Select
              label="Enfant"
              required
              value={childId}
              onChange={(e) => setChildId(e.target.value)}
              options={children.map((c) => ({
                value: c.id,
                label: `${c.last_name} ${c.first_name} (${c.reference_number})`,
              }))}
              placeholder="Sélectionner..."
            />
            <Input
              label="Période du"
              type="date"
              value={periodFrom}
              onChange={(e) => setPeriodFrom(e.target.value)}
            />
            <Input
              label="Au"
              type="date"
              value={periodTo}
              onChange={(e) => setPeriodTo(e.target.value)}
            />
            <Button
              className="w-full"
              onClick={generateReport}
              loading={loading}
              disabled={!childId || !periodFrom || !periodTo}
            >
              ✦ Générer le rapport
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-2">
        {loading && (
          <Card>
            <CardContent className="py-12 text-center">
              <div className="animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-3" />
              <p className="text-gray-500 text-sm">Génération du rapport en cours...</p>
            </CardContent>
          </Card>
        )}

        {report && !loading && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{report.title}</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.print()}
                >
                  Exporter
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 prose prose-sm max-w-none">
              {report.sections?.map((section: any, i: number) => (
                <div key={i}>
                  <h3 className="font-semibold text-gray-900 mb-2">{section.heading}</h3>
                  <p className="text-gray-700 leading-relaxed">{section.content}</p>
                </div>
              ))}

              {report.recommendations?.length > 0 && (
                <div className="bg-blue-50 rounded-xl p-4 mt-4">
                  <h3 className="font-semibold text-blue-800 mb-2">Recommandations</h3>
                  <ul className="space-y-1">
                    {report.recommendations.map((r: string, i: number) => (
                      <li key={i} className="text-sm text-blue-700 flex items-start gap-2">
                        <span className="mt-0.5">→</span>{r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {!report && !loading && (
          <div className="flex items-center justify-center h-64 bg-white rounded-xl border-2 border-dashed border-gray-200">
            <div className="text-center text-gray-400">
              <p className="text-4xl mb-3">📊</p>
              <p className="font-medium">Sélectionnez un enfant et une période</p>
              <p className="text-sm mt-1">Le rapport sera généré par IA</p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

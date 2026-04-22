'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Textarea } from '@/components/ui/Textarea'
import { SEVERITY_CONFIG, estimateSeverityFromCategory } from '@/utils'
import type { IncidentSeverity } from '@/types'

const schema = z.object({
  child_id: z.string().min(1, 'Sélectionner un enfant'),
  title: z.string().min(5, 'Titre trop court'),
  description: z.string().min(10, 'Description trop courte'),
  category: z.string().min(1, 'Catégorie requise'),
  occurred_at: z.string().min(1, 'Date requise'),
  location: z.string().optional(),
  is_recurring: z.boolean().default(false),
})

type FormValues = z.infer<typeof schema>

const CATEGORIES = [
  { value: 'violence_physical', label: 'Violence physique' },
  { value: 'violence_verbal', label: 'Violence verbale' },
  { value: 'self_harm', label: 'Auto-mutilation' },
  { value: 'property_damage', label: 'Dégradation de biens' },
  { value: 'absconding', label: 'Fugue' },
  { value: 'substance_use', label: 'Usage de substances' },
  { value: 'sexual_misconduct', label: 'Comportement sexuel inapproprié' },
  { value: 'rule_violation', label: 'Infraction au règlement' },
  { value: 'peer_conflict', label: 'Conflit entre pairs' },
  { value: 'other', label: 'Autre' },
]

interface ChildOption { id: string; first_name: string; last_name: string; reference_number: string }
interface Props { children: ChildOption[]; userRole?: string }

export default function IncidentForm({ children: childOptions, userRole }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [previewSeverity, setPreviewSeverity] = useState<IncidentSeverity | null>(null)
  const [aiLoading, setAiLoading] = useState(false)

  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { is_recurring: false, occurred_at: new Date().toISOString().slice(0, 16) },
  })

  const watchCategory = watch('category')
  const watchRecurring = watch('is_recurring')

  // Live severity preview
  const liveSeverity = watchCategory
    ? estimateSeverityFromCategory(watchCategory, watchRecurring)
    : null

  async function onSubmit(values: FormValues) {
    setLoading(true)
    try {
      const res = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, occurred_at: new Date(values.occurred_at).toISOString() }),
      })
      if (!res.ok) throw new Error('Erreur lors de la création')
      const incident = await res.json()
      router.push(`/dashboard/discipline/${incident.id}`)
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Erreur inconnue')
    } finally {
      setLoading(false)
    }
  }

  const sev = liveSeverity ? SEVERITY_CONFIG[liveSeverity] : null

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Severity preview */}
      {sev && (
        <div className={`rounded-xl p-4 border ${sev.bg} border-opacity-50`}>
          <div className="flex items-center gap-3">
            <span className={`text-sm font-bold ${sev.color}`}>{sev.label}</span>
            <span className="text-sm text-gray-600">→ Routage: <strong>{sev.routing}</strong></span>
          </div>
          <p className="text-xs text-gray-500 mt-1">{sev.description}</p>
        </div>
      )}

      <Card>
        <CardContent className="space-y-4 pt-5">
          <h2 className="font-semibold text-gray-900">Informations de l&apos;incident</h2>

          <Select
            label="Enfant concerné"
            required
            {...register('child_id')}
            error={errors.child_id?.message}
            options={childOptions.map((c) => ({
              value: c.id,
              label: `${c.last_name} ${c.first_name} (${c.reference_number})`,
            }))}
            placeholder="Sélectionner un enfant..."
          />

          <Input
            label="Titre de l'incident"
            required
            placeholder="Résumé en une phrase"
            {...register('title')}
            error={errors.title?.message}
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Catégorie"
              required
              {...register('category')}
              error={errors.category?.message}
              options={CATEGORIES}
              placeholder="Sélectionner..."
            />
            <Input
              label="Date et heure"
              type="datetime-local"
              required
              {...register('occurred_at')}
              error={errors.occurred_at?.message}
            />
          </div>

          <Input
            label="Lieu"
            placeholder="Chambre, salle commune, extérieur..."
            {...register('location')}
          />

          <Textarea
            label="Description détaillée"
            required
            rows={5}
            placeholder="Décrivez les faits de manière objective et précise..."
            {...register('description')}
            error={errors.description?.message}
          />

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" {...register('is_recurring')} className="rounded text-blue-600" />
            <span className="text-sm text-gray-700">Comportement récidiviste (incidents similaires antérieurs)</span>
          </label>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => router.back()}>
          Annuler
        </Button>
        <Button type="submit" loading={loading}>
          Déclarer l&apos;incident
        </Button>
      </div>
    </form>
  )
}

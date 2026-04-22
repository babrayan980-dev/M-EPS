'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { useCallback } from 'react'

const STATUS_OPTIONS = [
  { value: '', label: 'Tous statuts' },
  { value: 'intake', label: 'Admission' },
  { value: 'active', label: 'Actif' },
  { value: 'pvp_active', label: 'PVP Actif' },
  { value: 'placed', label: 'Placé' },
]

const RISK_OPTIONS = [
  { value: '', label: 'Tous risques' },
  { value: 'low', label: 'Faible' },
  { value: 'medium', label: 'Modéré' },
  { value: 'high', label: 'Élevé' },
  { value: 'critical', label: 'Critique' },
]

export default function ChildrenFilters() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const update = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    router.push(`?${params.toString()}`)
  }, [searchParams, router])

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <div className="flex-1 min-w-[200px] max-w-sm">
        <Input
          placeholder="Rechercher par nom ou référence..."
          defaultValue={searchParams.get('search') || ''}
          onChange={(e) => update('search', e.target.value)}
        />
      </div>
      <div className="w-44">
        <Select
          options={STATUS_OPTIONS}
          defaultValue={searchParams.get('status') || ''}
          onChange={(e) => update('status', e.target.value)}
        />
      </div>
      <div className="w-44">
        <Select
          options={RISK_OPTIONS}
          defaultValue={searchParams.get('risk_level') || ''}
          onChange={(e) => update('risk_level', e.target.value)}
        />
      </div>
    </div>
  )
}

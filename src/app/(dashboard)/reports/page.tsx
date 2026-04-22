import { Metadata } from 'next'
import ReportsModule from '@/components/shared/ReportsModule'

export const metadata: Metadata = { title: 'Rapports' }

export default function ReportsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Rapports & Statistiques</h1>
        <p className="text-gray-500 text-sm mt-1">Génération de rapports assistée par IA · Exportation PDF</p>
      </div>
      <ReportsModule />
    </div>
  )
}

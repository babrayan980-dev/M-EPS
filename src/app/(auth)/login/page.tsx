import { Metadata } from 'next'
import LoginForm from '@/components/shared/LoginForm'

export const metadata: Metadata = { title: 'Connexion' }

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo / Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 text-white text-2xl font-bold mb-4 shadow-lg">
            EPS
          </div>
          <h1 className="text-2xl font-bold text-gray-900">EPS Bab-Ray-An</h1>
          <p className="text-gray-500 mt-1 text-sm">Plateforme de protection de l&apos;enfance</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">Connexion</h2>
          <LoginForm />
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Accès réservé au personnel autorisé · Données confidentielles
        </p>
      </div>
    </div>
  )
}

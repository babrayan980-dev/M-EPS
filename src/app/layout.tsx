import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

// This is an authenticated SaaS app — all routes must be dynamic
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: {
    default: 'EPS Bab-Ray-An',
    template: '%s | EPS Bab-Ray-An',
  },
  description: 'Plateforme de gestion de la protection de l\'enfance',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className={inter.className}>{children}</body>
    </html>
  )
}

import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/context/AuthContext'
import { LanguageProvider } from '@/context/LanguageContext'
import { ToastProvider } from '@/components/ui/Toast'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'Posemod — Ürün Fotoğrafçılığı',
  description:
    'E-ticaret satıcıları için profesyonel ürün görseli stüdyosu. Tek fotoğraftan manken, model ve satışa hazır 6 kareli ürün seti üretin.',
  metadataBase: new URL('https://posemod.com'),
  openGraph: {
    title: 'Posemod — Ürün Fotoğrafçılığı',
    description:
      'Tek ürün fotoğrafından profesyonel çekimler. Manken, model ve satışa hazır set — dakikalar içinde. Tüm pazaryerlerine uygun.',
    type: 'website',
    locale: 'tr_TR',
    siteName: 'Posemod',
  },
  icons: { icon: '/favicon.ico' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" className={`${geist.variable} ${geistMono.variable} h-full`}>
      <body className="min-h-full bg-canvas text-ink antialiased">
        <AuthProvider>
          <LanguageProvider>
            <ToastProvider>{children}</ToastProvider>
          </LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  )
}

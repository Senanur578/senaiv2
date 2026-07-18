import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/context/AuthContext'
import { LanguageProvider } from '@/context/LanguageContext'
import { ToastProvider } from '@/components/ui/Toast'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'Posemod — AI Ürün Fotoğrafçılığı',
  description:
    'Trendyol satıcıları için yapay zekâ ürün görseli stüdyosu. Tek fotoğraftan profesyonel manken, model ve 8 kareli hazır set üretin.',
  metadataBase: new URL('https://posemod.com'),
  openGraph: {
    title: 'Posemod — AI Ürün Fotoğrafçılığı',
    description:
      'Tek ürün fotoğrafından profesyonel Trendyol çekimleri. Manken, model ve 8 kareli set — dakikalar içinde.',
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

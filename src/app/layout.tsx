import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/context/AuthContext'
import { LanguageProvider } from '@/context/LanguageContext'
import { ToastProvider } from '@/components/ui/Toast'
import { WhatsAppFab } from '@/components/site/WhatsAppFab'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'Posemod — Ürün Çekim Hizmeti',
  description:
    'E-ticaret ve pazaryeri satıcıları için ürün çekim hizmeti. Ürün fotoğraflarınızı stüdyo kalitesinde görsellere dönüştürüyoruz; üyelik ya da yazılım yok.',
  metadataBase: new URL('https://posemod.com'),
  openGraph: {
    title: 'Posemod — Ürün Çekim Hizmeti',
    description:
      'Ürünleriniz için stüdyo kalitesinde çekim — fotoğrafçı maliyeti olmadan. Talebinizi bırakın ya da WhatsApp\'tan yazın.',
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
            <ToastProvider>
              {children}
              <WhatsAppFab />
            </ToastProvider>
          </LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  )
}

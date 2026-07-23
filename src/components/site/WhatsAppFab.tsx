'use client'

import { MessageCircle } from 'lucide-react'

const WHATSAPP_HREF = `https://wa.me/905307240834?text=${encodeURIComponent('Merhaba, ürün çekimi için bilgi almak istiyorum')}`

// Sabit sağ-alt yüzen WhatsApp butonu. LOCAL_MODE'da (stüdyo) görünmez.
export function WhatsAppFab() {
  if (process.env.NEXT_PUBLIC_LOCAL_MODE === 'true') return null

  return (
    <a
      href={WHATSAPP_HREF}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp'tan yazın"
      className="fixed bottom-5 right-5 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full text-white shadow-[0_10px_30px_-8px_rgba(0,0,0,0.6)] transition-transform duration-150 hover:scale-105 active:scale-95"
      style={{ backgroundColor: '#25D366' }}
    >
      <MessageCircle size={26} />
    </a>
  )
}

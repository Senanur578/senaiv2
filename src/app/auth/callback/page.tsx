'use client'

import { useEffect, useState } from 'react'

// Google OAuth köprüsü: sunucu callback token'ı #fragment ile buraya yollar; burada mevcut
// localStorage oturumuna (ps_token/ps_user) yazıp dashboard'a tam sayfa yönlendirme yaparız
// (AuthContext yeniden mount olup oturumu okur). Session mekanizması değişmez.
export default function AuthCallbackPage() {
  const [msg, setMsg] = useState('Giriş tamamlanıyor…')

  useEffect(() => {
    try {
      const hash = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : ''
      const params = new URLSearchParams(hash)
      const token = params.get('token')
      const userRaw = params.get('user')
      if (token && userRaw) {
        localStorage.setItem('ps_token', token)
        localStorage.setItem('ps_user', userRaw)
        // Fragment'ı geçmişten temizle, sonra tam yönlendirme.
        window.history.replaceState(null, '', '/auth/callback')
        window.location.replace('/dashboard')
        return
      }
      setMsg('Giriş bilgisi bulunamadı, yönlendiriliyorsunuz…')
      window.location.replace('/login?error=google_bridge')
    } catch {
      window.location.replace('/login?error=google_bridge')
    }
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-canvas">
      <div className="flex items-center gap-3 text-ink-muted">
        <div className="w-5 h-5 border-2 border-white/20 border-t-brand rounded-full animate-spin" />
        <span className="text-sm">{msg}</span>
      </div>
    </div>
  )
}

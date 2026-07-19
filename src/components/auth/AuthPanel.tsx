'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertCircle, ArrowLeft, Mail, KeyRound } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { Input, Label } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'

// Resmi Google "G" logosu (4 renk) — branding kurallarına uygun.
function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

const OAUTH_ERRORS: Record<string, { tr: string; en: string }> = {
  google_unavailable: { tr: 'Google ile giriş şu an kullanılamıyor.', en: 'Google sign-in is unavailable right now.' },
  google_cancelled: { tr: 'Google girişi iptal edildi.', en: 'Google sign-in was cancelled.' },
  google_email_unverified: { tr: 'Google hesabınızın e-postası doğrulanmamış.', en: 'Your Google email is not verified.' },
  google_bridge: { tr: 'Giriş tamamlanamadı, tekrar deneyin.', en: 'Sign-in could not complete, please retry.' },
}

interface Methods { password: boolean; otp: boolean; google: boolean }

export function AuthPanel({ mode }: { mode: 'login' | 'register' }) {
  const { login, register, applySession } = useAuth()
  const { t, language } = useLanguage()
  const router = useRouter()
  const searchParams = useSearchParams()
  const tr = language === 'tr'

  const [methods, setMethods] = useState<Methods>({ password: true, otp: false, google: false })
  const [sub, setSub] = useState<'choose' | 'password' | 'code'>('choose')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [terms, setTerms] = useState(false)
  const [code, setCode] = useState('')
  const [needTerms, setNeedTerms] = useState(false)
  const [resendLeft, setResendLeft] = useState(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    fetch('/api/auth/methods').then((r) => r.json()).then((d) => setMethods({ password: true, otp: !!d.otp, google: !!d.google })).catch(() => {})
  }, [])

  useEffect(() => {
    const err = searchParams.get('error')
    if (err && OAUTH_ERRORS[err]) setError(tr ? OAUTH_ERRORS[err]!.tr : OAUTH_ERRORS[err]!.en)
  }, [searchParams, tr])

  const startCountdown = () => {
    setResendLeft(60)
    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setResendLeft((v) => { if (v <= 1) { clearInterval(timerRef.current!); return 0 } return v - 1 })
    }, 1000)
  }
  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current) }, [])

  const emailValid = useMemo(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()), [email])

  const sendCode = async () => {
    if (!emailValid) { setError(tr ? 'Geçerli bir e-posta girin' : 'Enter a valid email'); return }
    setError(''); setLoading(true)
    try {
      const res = await fetch('/api/auth/otp/request', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? (tr ? 'Kod gönderilemedi' : 'Could not send code')); return }
      setSub('code'); setCode(''); setNeedTerms(false); startCountdown()
    } catch {
      setError(tr ? 'Kod gönderilemedi' : 'Could not send code')
    } finally { setLoading(false) }
  }

  const verifyCode = async () => {
    if (!/^\d{6}$/.test(code.trim())) { setError(tr ? '6 haneli kodu girin' : 'Enter the 6-digit code'); return }
    if (needTerms && !terms) { setError(tr ? 'Devam etmek için onay kutusunu işaretleyin' : 'Please accept the terms'); return }
    setError(''); setLoading(true)
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), code: code.trim(), name: name.trim() || undefined, termsAccepted: terms }),
      })
      const data = await res.json()
      if (data?.needTerms) { setNeedTerms(true); setError(data.error ?? (tr ? 'Yasal onay gerekli' : 'Terms required')); return }
      if (!res.ok) { setError(data.error ?? (tr ? 'Doğrulama başarısız' : 'Verification failed')); return }
      applySession(data.token, data.user)
    } catch {
      setError(tr ? 'Doğrulama başarısız' : 'Verification failed')
    } finally { setLoading(false) }
  }

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(''); setLoading(true)
    try {
      if (mode === 'register') await register(name, email.trim().toLowerCase(), password, terms)
      else await login(email.trim().toLowerCase(), password)
    } catch (err) {
      setError(err instanceof Error ? err.message : (mode === 'register' ? t.auth.registerFailed : t.auth.loginFailed))
    } finally { setLoading(false) }
  }

  const TermsCheckbox = (
    <label className="flex items-start gap-2 text-xs text-ink-muted leading-snug cursor-pointer">
      <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-0.5 accent-[var(--brand)]" />
      <span>
        <Link href="/legal/kullanim-kosullari" target="_blank" className="text-brand-hi hover:underline">Kullanım Koşulları</Link>
        {tr ? ' ve ' : ' & '}
        <Link href="/legal/kvkk" target="_blank" className="text-brand-hi hover:underline">KVKK Aydınlatma Metni</Link>
        {tr ? '’ni okudum, onaylıyorum.' : ' — I accept.'}
      </span>
    </label>
  )

  const errorBox = error && (
    <div className="flex items-start gap-2.5 bg-danger/10 border border-danger/30 rounded-xl p-3 mb-4 text-danger text-sm">
      <AlertCircle size={16} className="mt-0.5 shrink-0" /><span>{error}</span>
    </div>
  )

  // ---- CODE step ----
  if (sub === 'code') {
    return (
      <div>
        {errorBox}
        <button onClick={() => { setSub('choose'); setError('') }} className="flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink mb-4 transition">
          <ArrowLeft size={13} /> {tr ? 'E-postayı değiştir' : 'Change email'}
        </button>
        <p className="text-sm text-ink-muted mb-1">{tr ? 'Kod gönderildi:' : 'Code sent to:'}</p>
        <p className="text-sm text-ink font-medium mb-4">{email}</p>
        <Label>{tr ? '6 haneli kod' : '6-digit code'}</Label>
        <Input
          inputMode="numeric" maxLength={6} value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="••••••" autoFocus
          className="text-center tracking-[0.5em] text-lg font-mono"
          onKeyDown={(e) => { if (e.key === 'Enter') verifyCode() }}
        />
        {needTerms && (
          <div className="mt-3 space-y-2">
            <div>
              <Label>{t.auth.name}</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.auth.namePlaceholder} />
            </div>
            {TermsCheckbox}
          </div>
        )}
        <Button onClick={verifyCode} loading={loading} className="w-full mt-4" size="lg">
          {tr ? 'Doğrula ve gir' : 'Verify & sign in'}
        </Button>
        <div className="text-center mt-4">
          {resendLeft > 0 ? (
            <span className="text-xs text-ink-faint">{tr ? `Yeniden gönder (${resendLeft}s)` : `Resend in ${resendLeft}s`}</span>
          ) : (
            <button onClick={sendCode} disabled={loading} className="text-xs text-brand-hi hover:text-brand transition">{tr ? 'Kodu yeniden gönder' : 'Resend code'}</button>
          )}
        </div>
      </div>
    )
  }

  // ---- PASSWORD step ----
  if (sub === 'password') {
    return (
      <div>
        {errorBox}
        <button onClick={() => { setSub('choose'); setError('') }} className="flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink mb-4 transition">
          <ArrowLeft size={13} /> {tr ? 'Geri' : 'Back'}
        </button>
        <form onSubmit={submitPassword} className="space-y-4">
          {mode === 'register' && (
            <div>
              <Label>{t.auth.name}</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.auth.namePlaceholder} />
            </div>
          )}
          <div>
            <Label>{t.auth.email}</Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.auth.emailPlaceholder} required />
          </div>
          <div>
            <Label>{t.auth.password}</Label>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t.auth.passwordPlaceholder} required />
          </div>
          {mode === 'register' && TermsCheckbox}
          <Button type="submit" loading={loading} className="w-full" size="lg">
            {mode === 'register' ? t.auth.register : t.auth.login}
          </Button>
        </form>
      </div>
    )
  }

  // ---- CHOOSE step ----
  return (
    <div>
      {errorBox}

      {methods.google && (
        <button
          onClick={() => { window.location.href = '/api/auth/google/start' }}
          className="w-full flex items-center justify-center gap-2.5 h-11 rounded-xl bg-white text-[#1f1f1f] font-medium text-sm border border-line hover:bg-white/90 transition"
        >
          <GoogleG /> {tr ? 'Google ile devam et' : 'Continue with Google'}
        </button>
      )}

      {methods.google && (
        <div className="flex items-center gap-3 my-5">
          <div className="flex-1 h-px bg-line" />
          <span className="text-xs text-ink-faint uppercase tracking-wide">{tr ? 'veya' : 'or'}</span>
          <div className="flex-1 h-px bg-line" />
        </div>
      )}

      <div className="space-y-2">
        <Label>{t.auth.email}</Label>
        <Input
          type="email" value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder={t.auth.emailPlaceholder}
          onKeyDown={(e) => { if (e.key === 'Enter' && methods.otp) sendCode() }}
        />
      </div>

      <div className="mt-4 space-y-2">
        {methods.otp ? (
          <Button onClick={sendCode} loading={loading} className="w-full" size="lg">
            <Mail size={16} /> {tr ? 'E-postaya kod gönder' : 'Send code to email'}
          </Button>
        ) : (
          <div className="w-full h-11 rounded-xl border border-dashed border-line flex items-center justify-center gap-2 text-xs text-ink-faint">
            <Mail size={14} /> {tr ? 'E-posta ile kod — yakında' : 'Email code — coming soon'}
          </div>
        )}
        <Button onClick={() => { setSub('password'); setError('') }} variant="secondary" className="w-full" size="lg">
          <KeyRound size={16} /> {tr ? 'Şifre ile gir' : 'Sign in with password'}
        </Button>
      </div>

      <p className="text-center text-ink-muted text-sm mt-6">
        {mode === 'login' ? (
          <>{t.auth.noAccount}{' '}<Link href="/register" className="text-brand-hi hover:text-brand transition font-medium">{t.auth.register}</Link></>
        ) : (
          <>{t.auth.hasAccount}{' '}<Link href="/login" className="text-brand-hi hover:text-brand transition font-medium">{t.auth.login}</Link></>
        )}
      </p>
    </div>
  )
}

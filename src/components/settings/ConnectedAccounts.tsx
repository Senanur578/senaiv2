'use client'

import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle, KeyRound, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label } from '@/components/ui/Field'

interface Account { email: string; hasPassword: boolean; googleLinked: boolean }

export function ConnectedAccounts() {
  const { token } = useAuth()
  const { language } = useLanguage()
  const tr = language === 'tr'
  const [acc, setAcc] = useState<Account | null>(null)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const load = () => {
    if (!token) return
    fetch('/api/auth/account', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.ok ? r.json() : null).then((d) => d && setAcc(d)).catch(() => {})
  }
  useEffect(load, [token])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(''); setMsg(''); setBusy(true)
    try {
      const res = await fetch('/api/auth/set-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ currentPassword: current || undefined, newPassword: next }),
      })
      const d = await res.json()
      if (!res.ok) { setErr(d.error ?? (tr ? 'Güncellenemedi' : 'Failed')); return }
      setMsg(tr ? 'Şifre kaydedildi.' : 'Password saved.')
      setCurrent(''); setNext(''); load()
    } catch {
      setErr(tr ? 'Güncellenemedi' : 'Failed')
    } finally { setBusy(false) }
  }

  if (!acc) return null

  const Row = ({ ok, label, hint }: { ok: boolean; label: string; hint: string }) => (
    <div className="flex items-center gap-3 py-2.5">
      {ok ? <CheckCircle2 size={18} className="text-ok shrink-0" /> : <XCircle size={18} className="text-ink-faint shrink-0" />}
      <div className="min-w-0">
        <p className="text-sm text-ink">{label}</p>
        <p className="text-xs text-ink-faint">{hint}</p>
      </div>
      <span className={`ml-auto text-xs font-medium ${ok ? 'text-ok' : 'text-ink-faint'}`}>{ok ? (tr ? 'Bağlı' : 'Connected') : (tr ? 'Yok' : 'None')}</span>
    </div>
  )

  return (
    <Card className="p-6 mt-5">
      <h2 className="text-sm font-medium text-ink-muted mb-2 uppercase tracking-wider flex items-center gap-2">
        <ShieldCheck size={15} /> {tr ? 'Bağlı Hesaplar' : 'Connected Accounts'}
      </h2>
      <div className="divide-y divide-line-soft">
        <Row ok={acc.googleLinked} label="Google" hint={tr ? 'Google ile giriş' : 'Sign in with Google'} />
        <Row ok={acc.hasPassword} label={tr ? 'Şifre' : 'Password'} hint={tr ? 'E-posta + şifre ile giriş' : 'Email + password sign-in'} />
      </div>

      <form onSubmit={submit} className="mt-5 pt-5 border-t border-line-soft space-y-3">
        <p className="text-sm font-medium text-ink flex items-center gap-1.5">
          <KeyRound size={14} className="text-brand-hi" />
          {acc.hasPassword ? (tr ? 'Şifreyi değiştir' : 'Change password') : (tr ? 'Şifre belirle' : 'Set a password')}
        </p>
        {!acc.hasPassword && (
          <p className="text-xs text-ink-faint">{tr ? 'Şifresiz (Google/e-posta kodu) hesabınıza şifre ekleyin — böylece şifreyle de girebilirsiniz.' : 'Add a password so you can also sign in with email + password.'}</p>
        )}
        {acc.hasPassword && (
          <div>
            <Label>{tr ? 'Mevcut şifre' : 'Current password'}</Label>
            <Input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="••••••••" />
          </div>
        )}
        <div>
          <Label>{tr ? 'Yeni şifre (en az 8 karakter)' : 'New password (min 8 chars)'}</Label>
          <Input type="password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="••••••••" minLength={8} required />
        </div>
        {err && <p className="text-sm text-danger">{err}</p>}
        {msg && <p className="text-sm text-ok flex items-center gap-1"><CheckCircle2 size={13} /> {msg}</p>}
        <Button type="submit" loading={busy} disabled={next.length < 8}>
          {acc.hasPassword ? (tr ? 'Şifreyi güncelle' : 'Update password') : (tr ? 'Şifre belirle' : 'Set password')}
        </Button>
      </form>
    </Card>
  )
}

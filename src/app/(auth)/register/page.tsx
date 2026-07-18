'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { AuthShell } from '@/components/layout/AuthShell'
import { Input, Label } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Toggle'

export default function RegisterPage() {
  const { register } = useAuth()
  const { t } = useLanguage()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [terms, setTerms] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!terms) { setError('Devam etmek için Kullanım Koşulları ve KVKK Aydınlatma Metni’ni onaylayın'); return }
    setError('')
    setLoading(true)
    try {
      await register(name, email, password, terms)
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.registerFailed)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title={t.auth.registerTitle} subtitle={t.auth.registerSubtitle}>
      {error && (
        <div className="flex items-start gap-2.5 bg-danger/10 border border-danger/30 rounded-xl p-3 mb-5 text-danger text-sm">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label>{t.auth.name}</Label>
          <Input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.auth.namePlaceholder}
            required
          />
        </div>
        <div>
          <Label>{t.auth.email}</Label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.auth.emailPlaceholder}
            required
          />
        </div>
        <div>
          <Label>{t.auth.password}</Label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.auth.passwordMinLength}
            minLength={6}
            required
          />
        </div>
        <div className="flex items-start gap-2.5 pt-1">
          <Checkbox checked={terms} onChange={setTerms} className="mt-0.5" />
          <label className="text-xs text-ink-muted leading-relaxed cursor-pointer" onClick={() => setTerms(!terms)}>
            <Link href="/legal/kullanim-kosullari" target="_blank" className="text-brand-hi hover:text-brand transition" onClick={(e) => e.stopPropagation()}>Kullanım Koşulları</Link>
            {' '}ve{' '}
            <Link href="/legal/kvkk" target="_blank" className="text-brand-hi hover:text-brand transition" onClick={(e) => e.stopPropagation()}>KVKK Aydınlatma Metni</Link>
            &apos;ni okudum, kabul ediyorum.
          </label>
        </div>

        <Button type="submit" loading={loading} disabled={!terms} className="w-full" size="lg">
          {loading ? t.auth.registering : t.auth.register}
        </Button>
      </form>

      <p className="text-center text-ink-muted text-sm mt-6">
        {t.auth.hasAccount}{' '}
        <Link href="/login" className="text-brand-hi hover:text-brand transition font-medium">
          {t.auth.login}
        </Link>
      </p>
    </AuthShell>
  )
}

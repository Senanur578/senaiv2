'use client'

import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { AuthShell } from '@/components/layout/AuthShell'
import { Input, Label } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'

export default function LoginPage() {
  const { login } = useAuth()
  const { t } = useLanguage()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.loginFailed)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title={t.auth.loginTitle} subtitle={t.auth.loginSubtitle}>
      {error && (
        <div className="flex items-start gap-2.5 bg-danger/10 border border-danger/30 rounded-xl p-3 mb-5 text-danger text-sm">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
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
            placeholder={t.auth.passwordPlaceholder}
            required
          />
        </div>
        <Button type="submit" loading={loading} className="w-full" size="lg">
          {loading ? t.auth.loggingIn : t.auth.login}
        </Button>
      </form>

      <p className="text-center text-ink-muted text-sm mt-6">
        {t.auth.noAccount}{' '}
        <Link href="/register" className="text-brand-hi hover:text-brand transition font-medium">
          {t.auth.register}
        </Link>
      </p>
    </AuthShell>
  )
}

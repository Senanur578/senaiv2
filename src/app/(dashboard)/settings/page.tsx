'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/context/LanguageContext'
import { Settings as SettingsIcon, Save, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input, Label } from '@/components/ui/Field'
import { ConnectedAccounts } from '@/components/settings/ConnectedAccounts'

export default function SettingsPage() {
  const { user, logout } = useAuth()
  const { t } = useLanguage()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user) {
      setName(user.name ?? '')
      setEmail(user.email ?? '')
    }
  }, [user])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaved(false)
    setError('')
    try {
      const storedUser = localStorage.getItem('ps_user')
      if (storedUser) {
        const parsed = JSON.parse(storedUser) as { id: string; email: string; name: string | null; credits: number }
        localStorage.setItem('ps_user', JSON.stringify({ ...parsed, name }))
      }
      await new Promise((r) => setTimeout(r, 300))
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (err) {
      setError(err instanceof Error ? err.message : t.common.error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <SettingsIcon size={20} className="text-ink-muted" />
        <h1 className="text-2xl font-bold text-ink tracking-tight">{t.settings.title}</h1>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSave} className="space-y-6">
          <div>
            <h2 className="text-sm font-medium text-ink-muted mb-4 uppercase tracking-wider">{t.settings.accountInfo}</h2>
            <div className="space-y-4">
              <div>
                <Label>{t.settings.fullName}</Label>
                <Input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.settings.fullNamePlaceholder}
                />
              </div>
              <div>
                <Label>{t.settings.email}</Label>
                <Input
                  type="email"
                  value={email}
                  disabled
                  className="cursor-not-allowed"
                />
                <p className="text-xs text-ink-faint mt-1">{t.settings.emailNote}</p>
              </div>
              <div>
                <Label>{t.settings.creditBalance}</Label>
                <div className="bg-elevated border border-line-soft rounded-xl px-4 py-3 text-warn text-sm font-medium">
                  {user?.credits.toFixed(1) ?? '0.0'} {t.common.credits}
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-danger/10 border border-danger/20 rounded-xl px-4 py-3">
              <p className="text-sm text-danger">{error}</p>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2 border-t border-line-soft">
            <Button type="submit" disabled={saving}>
              <Save size={14} />
              {saving ? t.settings.saving : t.common.save}
            </Button>
            {saved && (
              <span className="flex items-center gap-1 text-ok text-sm">
                <CheckCircle2 size={14} /> {t.settings.saved}
              </span>
            )}
            <Button type="button" variant="destructive" onClick={logout} className="ml-auto">
              {t.common.logout}
            </Button>
          </div>
        </form>
      </Card>

      <ConnectedAccounts />
    </div>
  )
}

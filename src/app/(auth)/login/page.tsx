'use client'

import { Suspense } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { AuthShell } from '@/components/layout/AuthShell'
import { AuthPanel } from '@/components/auth/AuthPanel'

export default function LoginPage() {
  const { t } = useLanguage()
  return (
    <AuthShell title={t.auth.loginTitle} subtitle={t.auth.loginSubtitle}>
      <Suspense fallback={<div className="h-40" />}>
        <AuthPanel mode="login" />
      </Suspense>
    </AuthShell>
  )
}

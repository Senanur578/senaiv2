'use client'

import { Suspense } from 'react'
import { useLanguage } from '@/context/LanguageContext'
import { AuthShell } from '@/components/layout/AuthShell'
import { AuthPanel } from '@/components/auth/AuthPanel'

export default function RegisterPage() {
  const { t } = useLanguage()
  return (
    <AuthShell title={t.auth.registerTitle} subtitle={t.auth.registerSubtitle}>
      <Suspense fallback={<div className="h-40" />}>
        <AuthPanel mode="register" />
      </Suspense>
    </AuthShell>
  )
}

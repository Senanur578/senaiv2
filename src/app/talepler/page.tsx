'use client'

// LOCAL_MODE talep görünümü — /iletisim formundan gelen kayıtlar (ortak Neon,
// iki Mac'te aynı görünür). Okundu işareti. Kamuda middleware ile anasayfaya yönlenir.
import { useCallback, useEffect, useState } from 'react'
import { Card, CardBody } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Feedback'

interface Talep {
  id: string
  name: string
  phone: string
  email: string | null
  company: string | null
  category: string | null
  message: string
  isRead: boolean
  createdAt: string
}

function fmt(d: string): string {
  try {
    return new Date(d).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return d
  }
}

export default function TaleplerPage() {
  const [items, setItems] = useState<Talep[]>([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/talepler', { cache: 'no-store' })
      if (!res.ok) throw new Error('yüklenemedi')
      const data = await res.json()
      setItems(data.items ?? [])
      setUnread(data.unread ?? 0)
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const toggleRead = useCallback(
    async (t: Talep) => {
      setBusy(t.id)
      try {
        await fetch('/api/talepler', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: t.id, isRead: !t.isRead }),
        })
        await load()
      } finally {
        setBusy(null)
      }
    },
    [load],
  )

  return (
    <main className="min-h-screen bg-canvas text-ink">
      <div className="mx-auto max-w-4xl px-5 py-10">
        <header className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Talepler</h1>
            <p className="mt-1 text-sm text-ink-muted">
              İletişim formundan gelen çekim talepleri (ortak — iki Mac'te aynı görünür).
            </p>
          </div>
          <div className="flex items-center gap-3">
            {unread > 0 && <Badge tone="brand">{unread} okunmamış</Badge>}
            <Button variant="secondary" size="sm" onClick={() => load()}>
              Yenile
            </Button>
          </div>
        </header>

        {loading ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : items.length === 0 ? (
          <Card>
            <CardBody>
              <p className="text-center text-ink-muted">Henüz talep yok.</p>
            </CardBody>
          </Card>
        ) : (
          <div className="space-y-3">
            {items.map((t) => (
              <Card key={t.id} className={t.isRead ? 'opacity-70' : 'border-line-strong'}>
                <CardBody>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{t.name}</span>
                        {!t.isRead && <Badge tone="brand">Yeni</Badge>}
                        {t.category && <Badge tone="neutral">{t.category}</Badge>}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
                        <a href={`tel:${t.phone.replace(/\s/g, '')}`} className="hover:text-brand-hi">
                          {t.phone}
                        </a>
                        {t.email && (
                          <a href={`mailto:${t.email}`} className="hover:text-brand-hi">
                            {t.email}
                          </a>
                        )}
                        {t.company && <span>{t.company}</span>}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="whitespace-nowrap text-xs text-ink-faint">{fmt(t.createdAt)}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={busy === t.id}
                        onClick={() => toggleRead(t)}
                      >
                        {t.isRead ? 'Okunmadı işaretle' : 'Okundu işaretle'}
                      </Button>
                    </div>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap border-t border-line pt-3 text-sm text-ink">
                    {t.message}
                  </p>
                  <div className="mt-3">
                    <a
                      href={`https://wa.me/${t.phone.replace(/\D/g, '').replace(/^0/, '90')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-brand-hi hover:underline"
                    >
                      WhatsApp'tan yaz →
                    </a>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}

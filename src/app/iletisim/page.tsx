'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, MessageCircle, Sparkles } from 'lucide-react'
import { SiteHeader } from '@/components/site/SiteHeader'
import { SiteFooter } from '@/components/site/SiteFooter'
import { Card, CardBody } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Input, Textarea, Select, Label } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { CONTACT_CATEGORIES } from '@/config/categories'

const WHATSAPP_HREF = `https://wa.me/905307240834?text=${encodeURIComponent('Merhaba, ürün çekimi için bilgi almak istiyorum')}`

export default function IletisimPage() {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting) return

    const form = e.currentTarget
    const fd = new FormData(form)
    const payload = {
      name: String(fd.get('name') || ''),
      phone: String(fd.get('phone') || ''),
      email: String(fd.get('email') || ''),
      company: String(fd.get('company') || ''),
      category: String(fd.get('category') || ''),
      message: String(fd.get('message') || ''),
      website: String(fd.get('website') || ''),
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/iletisim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data?.ok) {
        setDone(true)
      } else {
        toast(data?.error || 'Talep gönderilemedi. Lütfen tekrar deneyin.', 'error')
      }
    } catch {
      toast('Bağlantı hatası. Lütfen tekrar deneyin.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      <SiteHeader />

      <main className="flex-1">
        <div className="max-w-3xl mx-auto px-5 py-12 sm:py-16">
          <section className="text-center">
            <div className="flex justify-center">
              <Badge tone="brand">
                <Sparkles size={13} /> İletişim
              </Badge>
            </div>
            <h1 className="mt-5 text-3xl sm:text-4xl font-bold tracking-tight">
              Talebinizi bırakın, size dönelim
            </h1>
            <p className="mt-4 text-base text-ink-muted max-w-xl mx-auto leading-relaxed">
              Kısa formu doldurun; ürünleriniz ve ihtiyacınız için 1–2 iş günü içinde size ulaşalım.
              Dilerseniz doğrudan WhatsApp'tan da yazabilirsiniz.
            </p>
          </section>

          <Card className="mt-10">
            <CardBody className="p-6 sm:p-8">
              {done ? (
                <div className="text-center py-6">
                  <div className="flex justify-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ok/15 text-ok">
                      <CheckCircle2 size={30} />
                    </span>
                  </div>
                  <h2 className="mt-5 text-xl font-bold tracking-tight">Talebiniz alındı</h2>
                  <p className="mt-3 text-sm text-ink-muted max-w-md mx-auto leading-relaxed">
                    Teşekkürler! Talebinizi aldık ve 1–2 iş günü içinde size geri döneceğiz.
                    Daha hızlı ilerlemek isterseniz WhatsApp'tan devam edebilirsiniz.
                  </p>
                  <div className="mt-7 flex justify-center">
                    <ButtonLink href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" size="lg">
                      <MessageCircle size={18} /> WhatsApp'tan devam et
                    </ButtonLink>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Honeypot — insanlar doldurmamalı */}
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="absolute -left-[9999px] h-0 w-0 opacity-0"
                  />

                  <div className="grid sm:grid-cols-2 gap-5">
                    <div>
                      <Label htmlFor="name">Ad Soyad *</Label>
                      <Input id="name" name="name" required autoComplete="name" placeholder="Ad Soyad" />
                    </div>
                    <div>
                      <Label htmlFor="phone">Telefon *</Label>
                      <Input id="phone" name="phone" required type="tel" autoComplete="tel" placeholder="05xx xxx xx xx" />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-5">
                    <div>
                      <Label htmlFor="email">E-posta</Label>
                      <Input id="email" name="email" type="email" autoComplete="email" placeholder="ornek@eposta.com" />
                    </div>
                    <div>
                      <Label htmlFor="company">Firma / Marka</Label>
                      <Input id="company" name="company" autoComplete="organization" placeholder="Firma veya marka adı" />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="category">Ürün kategorisi</Label>
                    <Select id="category" name="category" defaultValue="">
                      <option value="" disabled>Seçin</option>
                      {CONTACT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="message">Mesaj *</Label>
                    <Textarea
                      id="message"
                      name="message"
                      required
                      rows={5}
                      placeholder="Kaç ürün, hangi tür çekim (pazaryeri seti, model üzerinde, sosyal medya) ve teslim beklentiniz hakkında kısaca yazın."
                    />
                  </div>

                  <Button type="submit" size="lg" loading={submitting} className="w-full">
                    Talebi gönder
                  </Button>

                  <p className="text-xs text-ink-faint text-center leading-relaxed">
                    Formu göndererek{' '}
                    <Link href="/legal/kvkk" className="text-brand-hi hover:underline">KVKK Aydınlatma Metni</Link>
                    'ni okuduğunuzu kabul edersiniz.
                  </p>
                </form>
              )}
            </CardBody>
          </Card>

          {!done && (
            <div className="mt-8 rounded-2xl border border-line bg-surface/40 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="font-semibold text-ink">Formu doldurmak istemiyor musunuz?</p>
                <p className="mt-1 text-sm text-ink-muted">WhatsApp'tan yazın, hemen yardımcı olalım.</p>
              </div>
              <ButtonLink href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" variant="outline">
                <MessageCircle size={18} /> WhatsApp'tan yaz
              </ButtonLink>
            </div>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}

import Link from 'next/link'
import { ArrowLeft, Sparkles, Zap, Camera, Wallet, Layers, Mail, Building2 } from 'lucide-react'
import { LogoMark } from '@/components/layout/DashboardLayout'
import { Card, CardBody } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { PaymentBar } from '@/components/legal/PaymentBar'

export const metadata = {
  title: 'Hakkımızda — Posemod',
}

const values = [
  {
    icon: Zap,
    title: 'Dakikalar içinde hız',
    body: 'Ajans planlaması, stüdyo kirası ve çekim günü beklemeden; ürününüzü yükleyin, satışa hazır görseller dakikalar içinde elinizde olsun.',
  },
  {
    icon: Camera,
    title: 'Stüdyo kalitesi',
    body: 'Profesyonel manken, model ve stüdyo çekimleri; ürününüzün rengi, deseni ve dokusu birebir korunarak yüksek çözünürlükte üretilir.',
  },
  {
    icon: Wallet,
    title: 'Maliyet avantajı',
    body: 'Kredili kullanım modeli sayesinde sabit gidere girmeden, yalnızca ürettiğiniz görsel kadar ödersiniz. Küçük satıcı için de ölçeklenebilir.',
  },
  {
    icon: Layers,
    title: 'Tek tıkla hazır set',
    body: 'Tek üründen çok kareli pazaryeri seti üretin; farklı açı ve kompozisyonlar tek işlemde hazırlanır, listelemeniz eksiksiz görünür.',
  },
]

const companyInfo = [
  { label: 'Unvan', value: 'Senanur Aydın (şahıs işletmesi)' },
  { label: 'Adres', value: 'Ataköy 7-8-9-10. Kısım Mah. Çobançeşme E-5 Yan Yol Cad. A No: 22/1 İç Kapı No: 198 Bakırköy / İstanbul' },
  { label: 'Vergi Dairesi / No', value: 'Bakırköy V.D. – 1151269909' },
  { label: 'Telefon', value: '+90 530 724 08 34' },
]

export default function Page() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Üst bar */}
      <header className="sticky top-0 z-40 bg-canvas/80 backdrop-blur-xl border-b border-line">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark />
            <span className="font-bold text-lg tracking-tight">Posemod</span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink transition">
            <ArrowLeft size={15} /> Ana sayfa
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 py-12 sm:py-16">
        {/* Hero */}
        <section>
          <Badge tone="brand">
            <Sparkles size={13} /> Hakkımızda
          </Badge>
          <h1 className="mt-5 text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl leading-[1.1]">
            E-ticaret görsellerini{' '}
            <span className="bg-gradient-to-r from-brand-hi to-brand-lo bg-clip-text text-transparent">
              satışa hazır
            </span>{' '}
            hale getiriyoruz
          </h1>
          <p className="mt-5 text-base sm:text-lg text-ink-muted max-w-2xl leading-relaxed">
            Posemod, e-ticaret satıcılarının ürün fotoğraflarını stüdyo kalitesinde, dakikalar içinde satışa hazır
            görsellere dönüştürmesini sağlar. Amacımız; her satıcının bütçesine ve ölçeğine uygun, profesyonel ürün
            görsellerine hızla ulaşabilmesidir.
          </p>
        </section>

        {/* Ne yapıyoruz */}
        <section className="mt-16">
          <h2 className="text-2xl font-bold tracking-tight">Ne yapıyoruz?</h2>
          <p className="mt-3 text-ink-muted max-w-3xl leading-relaxed">
            Tek bir ürün fotoğrafından profesyonel manken, model ve stüdyo çekimleri ile çok kareli pazaryeri setleri
            üretiyoruz. Ürününüzün rengi, deseni ve dokusu birebir korunur; böylece müşteriye gösterdiğiniz görsel,
            kutudan çıkan ürünle tutarlı olur.
          </p>
          <p className="mt-4 text-ink-muted max-w-3xl leading-relaxed">
            Platform, kredili kullanım modeliyle çalışır: kredi paketinizi satın alır, kredilerinizi yalnızca üretim
            sırasında harcarsınız. Sabit stüdyo maliyeti ya da aylık taahhüt yoktur. Ürettiğiniz görseller Trendyol,
            Hepsiburada, Amazon, Etsy, Shopify ve kendi web siteniz gibi tüm satış kanallarında kullanıma uygundur.
          </p>
          <p className="mt-4 text-ink-muted max-w-3xl leading-relaxed">
            Arka planda yapay zekâ destekli üretim teknolojisi çalışsa da bizim için önemli olan sonuçtur: daha hızlı
            listeleme, daha düşük görsel maliyeti ve dönüşümü artıran daha güçlü ürün sayfaları.
          </p>

          <div className="mt-8 grid sm:grid-cols-3 gap-4">
            <Card>
              <CardBody className="p-5">
                <div className="text-sm font-semibold text-brand-hi">Tek üründen profesyonel çekim</div>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                  Manken, model ve stüdyo kompozisyonları; ürününüz elinizdeyken tek fotoğrafla başlar.
                </p>
              </CardBody>
            </Card>
            <Card>
              <CardBody className="p-5">
                <div className="text-sm font-semibold text-brand-hi">Çok kareli pazaryeri seti</div>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                  Farklı açı ve kurgular tek işlemde üretilir; listelemeniz eksiksiz ve tutarlı görünür.
                </p>
              </CardBody>
            </Card>
            <Card>
              <CardBody className="p-5">
                <div className="text-sm font-semibold text-brand-hi">Kredili, esnek kullanım</div>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                  Satın alın, üretimde harcayın. Küçük satıcıdan büyük mağazaya kadar ölçeklenir.
                </p>
              </CardBody>
            </Card>
          </div>
        </section>

        {/* Neden Posemod */}
        <section className="mt-16">
          <h2 className="text-2xl font-bold tracking-tight">Neden Posemod?</h2>
          <div className="mt-8 grid sm:grid-cols-2 gap-4">
            {values.map((v) => {
              const Icon = v.icon
              return (
                <Card key={v.title} interactive>
                  <CardBody className="p-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/15 text-brand-hi">
                      <Icon size={18} />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-ink">{v.title}</h3>
                    <p className="mt-2 text-sm text-ink-muted leading-relaxed">{v.body}</p>
                  </CardBody>
                </Card>
              )
            })}
          </div>
        </section>

        {/* Şirket bilgisi */}
        <section className="mt-16">
          <h2 className="text-2xl font-bold tracking-tight">Şirket bilgileri</h2>
          <p className="mt-3 text-ink-muted max-w-3xl leading-relaxed">
            Posemod hizmetleri aşağıdaki tüzel kişilik tarafından sunulmaktadır.
          </p>
          <Card className="mt-6">
            <CardBody className="p-6 sm:p-8">
              <div className="flex items-center gap-2.5 text-ink-muted">
                <Building2 size={18} className="text-brand-hi" />
                <span className="text-sm font-semibold text-ink">Yasal bilgiler</span>
              </div>
              <dl className="mt-5 divide-y divide-line">
                {companyInfo.map((row) => (
                  <div key={row.label} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-4">
                    <dt className="w-full shrink-0 text-sm text-ink-faint sm:w-52">{row.label}</dt>
                    <dd className="text-sm text-ink">{row.value}</dd>
                  </div>
                ))}
                <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-4">
                  <dt className="w-full shrink-0 text-sm text-ink-faint sm:w-52">E-posta</dt>
                  <dd className="text-sm">
                    <a href="mailto:info@posemod.com" className="text-brand-hi hover:underline">
                      info@posemod.com
                    </a>
                  </dd>
                </div>
              </dl>
            </CardBody>
          </Card>
        </section>

        {/* İletişim */}
        <section className="mt-16">
          <h2 className="text-2xl font-bold tracking-tight">İletişim</h2>
          <p className="mt-3 text-ink-muted max-w-2xl leading-relaxed">
            Sorularınız, iş birliği talepleriniz veya destek ihtiyaçlarınız için bize e-posta ile ulaşabilirsiniz.
            En kısa sürede geri dönüş yaparız.
          </p>
          <a
            href="mailto:info@posemod.com"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            <Mail size={16} /> info@posemod.com
          </a>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-surface/40">
        <div className="max-w-5xl mx-auto px-5 py-12">
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-muted">
            <Link href="/legal/kvkk" className="hover:text-ink transition">KVKK Aydınlatma Metni</Link>
            <Link href="/legal/gizlilik" className="hover:text-ink transition">Gizlilik Politikası</Link>
            <Link href="/legal/kullanim-kosullari" className="hover:text-ink transition">Kullanım Koşulları</Link>
            <Link href="/legal/mesafeli-satis" className="hover:text-ink transition">Mesafeli Satış Sözleşmesi</Link>
            <Link href="/legal/teslimat-iade" className="hover:text-ink transition">Teslimat ve İade</Link>
            <Link href="/hakkimizda" className="hover:text-ink transition">Hakkımızda</Link>
          </div>

          <div className="mt-8">
            <PaymentBar className="sm:items-start" />
          </div>

          <p className="mt-8 text-xs text-ink-faint">© 2026 Posemod</p>
        </div>
      </footer>
    </div>
  )
}

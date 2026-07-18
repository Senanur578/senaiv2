'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Sparkles,
  ShoppingBag,
  Users,
  LayoutGrid,
  Layers,
  Wand2,
  ArrowRight,
  Check,
  Zap,
  Star,
  ChevronDown,
  Shirt,
} from 'lucide-react'
import { useLanguage } from '@/context/LanguageContext'
import { Navbar } from '@/components/layout/Navbar'
import { LogoMark } from '@/components/layout/DashboardLayout'
import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { PaymentBar } from '@/components/legal/PaymentBar'
import { cn } from '@/lib/cn'

interface CreditPackage {
  id: string
  name: string
  credits: number
  priceTRY: number
  highlight: boolean
}
const fmtTRY = (kurus: number) => `₺${(kurus / 100).toLocaleString('tr-TR')}`

// Public karşılama/tanıtım anasayfası — tüm e-ticaret satıcılarına yönelik.
const CONTENT = {
  tr: {
    navLinks: [
      { href: '#features', label: 'Özellikler' },
      { href: '#how', label: 'Nasıl çalışır' },
      { href: '#pricing', label: 'Fiyatlar' },
      { href: '#faq', label: 'SSS' },
    ],
    navLabels: { login: 'Giriş Yap', signup: 'Ücretsiz Başla', dashboard: 'Panele Git' },
    hero: {
      badge: 'Stüdyo kalitesinde ürün çekimi • Saniyeler içinde',
      title: 'Ürün fotoğrafçılığını',
      titleAccent: 'dakikalar içinde çözün',
      subtitle:
        'Tek bir ürün fotoğrafı yükleyin; profesyonel manken, model ve stüdyo çekimlerini saniyeler içinde üretin. Trendyol, Hepsiburada, Amazon, Etsy, Shopify veya kendi siteniz için satışa hazır görseller — tek tıkla indirin.',
      ctaPrimary: 'Ücretsiz Dene',
      ctaSecondary: 'Nasıl çalışır?',
      trust: 'Kredi kartı gerekmez • Kayıt olun, ilk üretiminizi hemen yapın',
    },
    frames: ['Ana', 'Arka', 'Yan', 'Kumaş', 'Yaka', 'Model', 'Model arka', 'Ghost'],
    strip: ['1200×1800 pazaryeri oranı', '8 kareli hazır set', 'Ürün rengi & deseni korunur', 'ZIP olarak indir'],
    featuresTitle: 'Bir stüdyo kadar güçlü',
    featuresSubtitle: 'Ürününüzü yükleyin, gerisini Posemod halletsin.',
    features: [
      { icon: ShoppingBag, title: 'Trendyol 8 Kareli Set', desc: 'Ana, arka, yan, kumaş & yaka detayı, modelli ön/arka ve ghost mankeni tek akışta üretin. Trendyol ve diğer pazaryerlerine sıralı isimlerle ZIP indirin.' },
      { icon: Sparkles, title: 'Hızlı Set', desc: 'Tek ürün görselinden temiz stüdyo arka planlı, satışa hazır profesyonel çekim.' },
      { icon: Layers, title: 'Çoklu Referans', desc: 'Ürün + model/poz + stil/sahne referanslarını ayrı besleyin. Ürün birebir korunur, poz ve ortam sizin belirlediğiniz gibi.' },
      { icon: Users, title: 'Manken & Model', desc: 'Ürününüzü gerçekçi bir modelin üzerinde, doğal pozlarla gösterin.' },
      { icon: LayoutGrid, title: '4 Alternatif', desc: 'Tek üründen tek seferde 4 farklı alternatif üretin; en iyisini seçin, beğendiğinizi baz alıp yeniden üretin.' },
      { icon: Wand2, title: 'Akıllı Otomatik Prompt', desc: 'Ürün adı ve stili seçin; yapay zekâ destekli motor üretim yönergesini sizin için yazsın. Gelişmiş modda düzenleyin.' },
    ],
    howTitle: 'Üç adımda hazır',
    steps: [
      { title: 'Ürünü yükle', desc: 'Ürün fotoğrafınızı sürükleyin; isterseniz model ve sahne referansı ekleyin.' },
      { title: 'Stil & kare seç', desc: 'Stili seçin, 8 kareden istediklerinizi işaretleyin. Kredi maliyeti anında görünür.' },
      { title: 'Paketi indir', desc: 'Kareler tek tek üretilir, beğenmediğinizi yeniden üretin, satışa hazır paketi ZIP indirin.' },
    ],
    qualityTitle: 'Kalite ödün vermez',
    quality: [
      { stat: '1200×1800', label: 'Pazaryeri dikey oranı, keskin 4:4:4 kalite' },
      { stat: '8 kare', label: 'Tam ürün seti, sıralı dosya adlarıyla' },
      { stat: '%100', label: 'Ürün rengi, deseni ve kumaşı korunur' },
    ],
    pricingTitle: 'Basit, kredi bazlı fiyatlandırma',
    pricingSubtitle: 'Sadece ürettiğiniz kadar ödeyin. Her üretimden önce maliyet net gösterilir.',
    plans: [
      { name: 'Başlangıç', price: '₺249', credits: 50, popular: false, features: ['50 kredi', 'Tüm üretim türleri', 'ZIP indirme'] },
      { name: 'Pro', price: '₺599', credits: 150, popular: true, features: ['150 kredi', 'Öncelikli üretim', 'Çoklu referans', 'ZIP indirme'] },
      { name: 'Stüdyo', price: '₺1.299', credits: 400, popular: false, features: ['400 kredi', 'Öncelikli üretim', 'Tüm özellikler', 'Toplu indirme'] },
    ],
    perCredit: 'kredi',
    choosePlan: 'Başla',
    popular: 'Popüler',
    faqTitle: 'Sık sorulan sorular',
    faq: [
      { q: 'Ürünümün rengi veya deseni değişir mi?', a: 'Hayır. Ürün kilidi sistemi, ürünün rengini, desenini ve kumaşını birebir korur; sadece poz, model ve ortam değişir.' },
      { q: 'Hangi pazaryerleri için uygun?', a: 'Çıktılar 1200×1800 dikey oranda, keskin 4:4:4 kalitede ve temiz arka planlarla üretilir; Trendyol, Hepsiburada, Amazon, Etsy, Shopify ve kendi siteniz dâhil tüm kanallar için uygundur.' },
      { q: 'Kredi sistemi nasıl işliyor?', a: 'Her üretim türünün kredi maliyeti üretimden önce net gösterilir. 8 kareli set için yalnızca seçtiğiniz kare kadar ödersiniz.' },
      { q: 'Kendi model/poz referansımı kullanabilir miyim?', a: 'Evet. Ürünün yanına ayrı bir model/poz ve stil/sahne referansı yükleyebilirsiniz; sistem bunları rollere göre uygular.' },
    ],
    finalTitle: 'İlk ürün setinizi bugün oluşturun',
    finalSubtitle: 'Kayıt olun, dakikalar içinde satışa hazır ürün çekimlerinizi indirin.',
    finalCta: 'Ücretsiz Hesap Oluştur',
    footerTagline: 'E-ticaret satıcıları için profesyonel ürün görseli üretim platformu.',
  },
  en: {
    navLinks: [
      { href: '#features', label: 'Features' },
      { href: '#how', label: 'How it works' },
      { href: '#pricing', label: 'Pricing' },
      { href: '#faq', label: 'FAQ' },
    ],
    navLabels: { login: 'Log In', signup: 'Get Started', dashboard: 'Go to Dashboard' },
    hero: {
      badge: 'Studio-quality product shots • In seconds',
      title: 'Solve product photography',
      titleAccent: 'in minutes',
      subtitle:
        'Upload one product photo and generate professional mannequin, model and studio shots in seconds. Ready-to-list images for Trendyol, Amazon, Etsy, Shopify or your own store — download in one click.',
      ctaPrimary: 'Try for Free',
      ctaSecondary: 'How it works',
      trust: 'No credit card required • Sign up and generate right away',
    },
    frames: ['Main', 'Back', 'Side', 'Fabric', 'Collar', 'Model', 'Model back', 'Ghost'],
    strip: ['1200×1800 marketplace ratio', '8-frame ready set', 'Product color & pattern preserved', 'Download as ZIP'],
    featuresTitle: 'As powerful as a studio',
    featuresSubtitle: 'Upload your product, let Posemod do the rest.',
    features: [
      { icon: ShoppingBag, title: 'Trendyol 8-Frame Set', desc: 'Main, back, side, fabric & collar detail, model front/back and ghost mannequin in one flow. Download as ZIP for Trendyol and other marketplaces.' },
      { icon: Sparkles, title: 'Quick Set', desc: 'From a single product image to a clean studio-background, ready-to-sell shot.' },
      { icon: Layers, title: 'Multi Reference', desc: 'Feed product + model/pose + style/scene references separately. The product stays identical while pose and setting follow your refs.' },
      { icon: Users, title: 'Mannequin & Model', desc: 'Show your product on a realistic model with natural poses.' },
      { icon: LayoutGrid, title: '4 Variations', desc: 'Generate 4 different alternatives from one product at once; pick the best and regenerate from the one you like.' },
      { icon: Wand2, title: 'Smart Auto Prompt', desc: 'Pick product name and style; the AI-assisted engine writes the prompt for you. Edit it in advanced mode.' },
    ],
    howTitle: 'Ready in three steps',
    steps: [
      { title: 'Upload product', desc: 'Drag your product photo; optionally add model and scene references.' },
      { title: 'Pick style & frames', desc: 'Choose a style, select which of the 8 frames you want. Credit cost shows instantly.' },
      { title: 'Download package', desc: 'Frames render one by one, regenerate any you dislike, download the ready-to-sell ZIP.' },
    ],
    qualityTitle: 'No compromise on quality',
    quality: [
      { stat: '1200×1800', label: 'Marketplace portrait ratio, sharp 4:4:4 quality' },
      { stat: '8 frames', label: 'Full product set with ordered filenames' },
      { stat: '100%', label: 'Product color, pattern and fabric preserved' },
    ],
    pricingTitle: 'Simple, credit-based pricing',
    pricingSubtitle: 'Pay only for what you generate. Cost is always shown before generation.',
    plans: [
      { name: 'Başlangıç', price: '₺249', credits: 50, popular: false, features: ['50 credits', 'All generation types', 'ZIP download'] },
      { name: 'Pro', price: '₺599', credits: 150, popular: true, features: ['150 credits', 'Priority generation', 'Multi reference', 'ZIP download'] },
      { name: 'Stüdyo', price: '₺1.299', credits: 400, popular: false, features: ['400 credits', 'Priority generation', 'All features', 'Bulk download'] },
    ],
    perCredit: 'credits',
    choosePlan: 'Start',
    popular: 'Popular',
    faqTitle: 'Frequently asked questions',
    faq: [
      { q: 'Will my product color or pattern change?', a: 'No. The product-lock system preserves your product’s color, pattern and fabric exactly; only pose, model and setting change.' },
      { q: 'Which marketplaces is it for?', a: 'Outputs are 1200×1800 portrait, sharp 4:4:4 quality with clean backgrounds — suitable for Trendyol, Amazon, Etsy, Shopify and your own store.' },
      { q: 'How does the credit system work?', a: 'Each generation type shows its credit cost before you generate. For the 8-frame set you only pay for the frames you select.' },
      { q: 'Can I use my own model/pose reference?', a: 'Yes. Alongside the product you can upload a separate model/pose and style/scene reference; the system applies them by role.' },
    ],
    finalTitle: 'Create your first product set today',
    finalSubtitle: 'Sign up and download ready-to-sell product shots in minutes.',
    finalCta: 'Create Free Account',
    footerTagline: 'Professional product image generation platform for e-commerce sellers.',
  },
} as const

const LEGAL_LINKS = [
  { href: '/legal/kvkk', label: 'KVKK Aydınlatma Metni' },
  { href: '/legal/gizlilik', label: 'Gizlilik Politikası' },
  { href: '/legal/kullanim-kosullari', label: 'Kullanım Koşulları' },
  { href: '/legal/mesafeli-satis', label: 'Mesafeli Satış Sözleşmesi' },
  { href: '/legal/teslimat-iade', label: 'Teslimat ve İade' },
]

export default function Home() {
  const { language } = useLanguage()
  const c = CONTENT[language]
  const [loggedIn, setLoggedIn] = useState(false)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [packages, setPackages] = useState<CreditPackage[]>([])

  useEffect(() => {
    setLoggedIn(!!localStorage.getItem('ps_token'))
    fetch('/api/packages')
      .then((r) => r.json())
      .then((d) => setPackages(d.packages ?? []))
      .catch(() => {})
  }, [])

  const primaryHref = loggedIn ? '/dashboard' : '/register'

  // Paket özelliklerini dilden + krediye göre üret (DB'de metin yok).
  const featuresFor = (pkg: CreditPackage): string[] =>
    language === 'tr'
      ? [
          `${pkg.credits} kredi`,
          'Tüm üretim türleri',
          pkg.highlight ? 'Öncelikli üretim' : 'ZIP indirme',
          ...(pkg.highlight ? ['Çoklu referans', 'ZIP indirme'] : []),
        ]
      : [
          `${pkg.credits} credits`,
          'All generation types',
          pkg.highlight ? 'Priority generation' : 'ZIP download',
          ...(pkg.highlight ? ['Multi reference', 'ZIP download'] : []),
        ]

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <Navbar links={c.navLinks} loggedIn={loggedIn} labels={c.navLabels} />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-grid [mask-image:radial-gradient(ellipse_at_top,black,transparent_65%)]" />
        <div className="absolute top-[-15%] left-1/2 -translate-x-1/2 w-[720px] h-[720px] -z-10 bg-brand/20 rounded-full blur-[140px]" />

        <div className="max-w-5xl mx-auto px-5 pt-16 pb-20 text-center">
          <div className="flex justify-center animate-[rise_0.5s_ease]">
            <Badge tone="brand">
              <Sparkles size={13} /> {c.hero.badge}
            </Badge>
          </div>
          <h1 className="mt-6 text-4xl sm:text-6xl font-bold leading-[1.05] tracking-tight animate-[rise_0.5s_ease_0.05s_both]">
            {c.hero.title}{' '}
            <span className="text-gradient">{c.hero.titleAccent}</span>
          </h1>
          <p className="mt-6 text-lg text-ink-muted max-w-2xl mx-auto leading-relaxed animate-[rise_0.5s_ease_0.1s_both]">
            {c.hero.subtitle}
          </p>
          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3 animate-[rise_0.5s_ease_0.15s_both]">
            <ButtonLink href={primaryHref} size="lg">
              {loggedIn ? c.navLabels.dashboard : c.hero.ctaPrimary}
              <ArrowRight size={18} />
            </ButtonLink>
            <ButtonLink href="#how" size="lg" variant="secondary">
              {c.hero.ctaSecondary}
            </ButtonLink>
          </div>
          <p className="mt-5 text-sm text-ink-faint">{c.hero.trust}</p>

          {/* Hero görsel: 8 kareli set mockup */}
          <div className="mt-14 relative animate-[rise_0.6s_ease_0.2s_both]">
            <Card className="p-4 sm:p-5 max-w-3xl mx-auto bg-surface/80 backdrop-blur">
              <div className="flex items-center gap-1.5 px-1 pb-3">
                <span className="w-2.5 h-2.5 rounded-full bg-danger/60" />
                <span className="w-2.5 h-2.5 rounded-full bg-warn/60" />
                <span className="w-2.5 h-2.5 rounded-full bg-ok/60" />
                <span className="ml-3 text-xs text-ink-faint">posemod.com/studio/ecommerce</span>
              </div>
              <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
                {c.frames.map((f, i) => (
                  <FrameTile key={f} index={i} label={f} model={i === 5 || i === 6} />
                ))}
              </div>
            </Card>
          </div>

          {/* Trust strip */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5">
            {c.strip.map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5 text-sm text-ink-faint">
                <Check size={14} className="text-ok" />
                {s}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-5 py-24 scroll-mt-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">{c.featuresTitle}</h2>
          <p className="mt-3 text-ink-muted">{c.featuresSubtitle}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {c.features.map((f) => {
            const Icon = f.icon
            return (
              <Card key={f.title} interactive className="p-6">
                <div className="w-11 h-11 rounded-xl bg-brand/12 border border-brand/20 flex items-center justify-center mb-4">
                  <Icon size={20} className="text-brand-hi" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-sm text-ink-muted leading-relaxed">{f.desc}</p>
              </Card>
            )
          })}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="max-w-5xl mx-auto px-5 py-24 scroll-mt-20">
        <h2 className="text-3xl sm:text-4xl font-bold text-center tracking-tight mb-14">{c.howTitle}</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {c.steps.map((s, i) => (
            <Card key={s.title} className="p-7 relative">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-hi to-brand-lo flex items-center justify-center font-bold text-white mb-4">
                {i + 1}
              </div>
              <h3 className="font-semibold text-lg mb-2">{s.title}</h3>
              <p className="text-sm text-ink-muted leading-relaxed">{s.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Quality band */}
      <section className="max-w-6xl mx-auto px-5 py-14">
        <div className="relative overflow-hidden rounded-3xl border border-brand/20 bg-gradient-to-br from-brand/12 to-brand-deep/5 p-8 sm:p-14">
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-brand/20 rounded-full blur-[120px]" />
          <h2 className="text-2xl sm:text-3xl font-bold text-center tracking-tight mb-10">{c.qualityTitle}</h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {c.quality.map((q) => (
              <div key={q.stat} className="text-center">
                <p className="text-3xl sm:text-4xl font-bold text-gradient">{q.stat}</p>
                <p className="mt-2 text-sm text-ink-muted">{q.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-5xl mx-auto px-5 py-24 scroll-mt-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">{c.pricingTitle}</h2>
          <p className="mt-3 text-ink-muted max-w-2xl mx-auto">{c.pricingSubtitle}</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 items-start">
          {(packages.length ? packages : c.plans.map((p, i) => ({ id: String(i), name: p.name, credits: p.credits, priceTRY: 0, highlight: p.popular, _static: p }))).map((p: any) => {
            const isPkg = !p._static
            const price = isPkg ? fmtTRY(p.priceTRY) : p._static.price
            const features = isPkg ? featuresFor(p) : p._static.features
            return (
              <Card
                key={p.id ?? p.name}
                className={cn('p-7 relative', p.highlight && 'border-brand/60 shadow-[var(--shadow-glow)]')}
              >
                {p.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge tone="brand" className="bg-brand text-white border-brand">
                      <Star size={11} /> {c.popular}
                    </Badge>
                  </div>
                )}
                <h3 className="text-lg font-bold mb-1">{p.name}</h3>
                <div className="flex items-end gap-1 mt-3">
                  <span className="text-3xl font-bold">{price}</span>
                </div>
                <div className="flex items-center gap-1.5 mt-2">
                  <Zap size={14} className="text-warn" />
                  <span className="text-warn text-sm font-medium">{p.credits} {c.perCredit}</span>
                </div>
                <ul className="space-y-3 my-6">
                  {features.map((f: string) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-ink-muted">
                      <Check size={14} className="text-ok flex-shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <ButtonLink
                  href={loggedIn ? '/pricing' : '/register'}
                  variant={p.highlight ? 'primary' : 'secondary'}
                  className="w-full"
                >
                  {c.choosePlan}
                </ButtonLink>
              </Card>
            )
          })}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-3xl mx-auto px-5 py-24 scroll-mt-20">
        <h2 className="text-3xl sm:text-4xl font-bold text-center tracking-tight mb-12">{c.faqTitle}</h2>
        <div className="space-y-3">
          {c.faq.map((item, i) => {
            const open = openFaq === i
            return (
              <Card key={item.q} className="overflow-hidden">
                <button
                  onClick={() => setOpenFaq(open ? null : i)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <span className="font-medium text-ink">{item.q}</span>
                  <ChevronDown
                    size={18}
                    className={cn('text-ink-faint transition-transform duration-200 shrink-0', open && 'rotate-180')}
                  />
                </button>
                <div className={cn('grid transition-all duration-200', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                  <div className="overflow-hidden">
                    <p className="px-5 pb-4 text-sm text-ink-muted leading-relaxed">{item.a}</p>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-4xl mx-auto px-5 pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-surface p-10 sm:p-16 text-center">
          <div className="absolute bottom-[-40%] left-1/2 -translate-x-1/2 w-[520px] h-[420px] bg-brand/20 rounded-full blur-[120px]" />
          <div className="relative">
            <div className="flex justify-center mb-5">
              <LogoMark size={48} />
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{c.finalTitle}</h2>
            <p className="mt-3 text-ink-muted max-w-xl mx-auto">{c.finalSubtitle}</p>
            <div className="mt-8 flex justify-center">
              <ButtonLink href={primaryHref} size="lg">
                {loggedIn ? c.navLabels.dashboard : c.finalCta}
                <ArrowRight size={18} />
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line">
        <div className="max-w-6xl mx-auto px-5 py-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <LogoMark size={24} />
              <span className="font-bold tracking-tight">Posemod</span>
            </div>
            <p className="mt-3 text-sm text-ink-faint max-w-xs leading-relaxed">{c.footerTagline}</p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint mb-3">
              {language === 'tr' ? 'Ürün' : 'Product'}
            </p>
            <ul className="space-y-2 text-sm">
              <li><a href="#features" className="text-ink-muted hover:text-ink transition">{language === 'tr' ? 'Özellikler' : 'Features'}</a></li>
              <li><a href="#pricing" className="text-ink-muted hover:text-ink transition">{language === 'tr' ? 'Fiyatlar' : 'Pricing'}</a></li>
              <li><Link href="/hakkimizda" className="text-ink-muted hover:text-ink transition">{language === 'tr' ? 'Hakkımızda' : 'About'}</Link></li>
              <li><Link href="/login" className="text-ink-muted hover:text-ink transition">{c.navLabels.login}</Link></li>
              <li><Link href="/register" className="text-ink-muted hover:text-ink transition">{c.navLabels.signup}</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint mb-3">
              {language === 'tr' ? 'Yasal' : 'Legal'}
            </p>
            <ul className="space-y-2 text-sm">
              {LEGAL_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-ink-muted hover:text-ink transition">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="max-w-6xl mx-auto px-5 py-6">
            <PaymentBar />
          </div>
        </div>
        <div className="border-t border-line">
          <div className="max-w-6xl mx-auto px-5 py-5 text-xs text-ink-faint">
            © {'2026'} Posemod. {language === 'tr' ? 'Tüm hakları saklıdır.' : 'All rights reserved.'}
          </div>
        </div>
      </footer>
    </div>
  )
}

// Hero mockup kare t’ı — dolgun stüdyo görünümü (boş kutu değil): gradyan + ürün ikonu + etiket.
function FrameTile({ index, label, model }: { index: number; label: string; model?: boolean }) {
  return (
    <div className="relative aspect-[2/3] rounded-lg overflow-hidden border border-line bg-gradient-to-b from-elevated to-canvas">
      {/* stüdyo zemin ışığı */}
      <div
        className="absolute inset-0"
        style={{ background: `radial-gradient(140px 120px at 50% 22%, rgba(139,92,246,${0.16 + (index % 4) * 0.05}), transparent 72%)` }}
      />
      {/* zemin çizgisi */}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/40 to-transparent" />
      {/* ürün silüeti */}
      <div className="absolute inset-0 flex items-center justify-center">
        {model ? (
          <Users size={30} className="text-brand-hi/70" strokeWidth={1.4} />
        ) : (
          <Shirt size={30} className="text-ink-muted/70" strokeWidth={1.4} />
        )}
      </div>
      {/* etiket */}
      <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center gap-1">
        <span className="text-[9px] sm:text-[10px] font-medium text-ink px-1.5 py-0.5 rounded bg-black/45 backdrop-blur-sm truncate">
          {String(index + 1).padStart(2, '0')} · {label}
        </span>
      </div>
    </div>
  )
}

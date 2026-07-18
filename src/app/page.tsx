'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useLanguage } from '@/context/LanguageContext'
import {
  Camera,
  Sparkles,
  ShoppingBag,
  Users,
  Trash2,
  Layers,
  Wand2,
  ArrowRight,
  Check,
  Zap,
  Star,
  Download,
  ImageIcon,
} from 'lucide-react'

// Landing / karşılama anasayfası — public. Trendyol satıcılarına yönelik.
// İçerik burada iki dilli tutulur; paylaşılan locale dosyalarına dokunulmaz.
const CONTENT = {
  tr: {
    nav: { login: 'Giriş Yap', signup: 'Ücretsiz Başla', dashboard: 'Panele Git' },
    hero: {
      badge: 'Nano Banana Pro • Yapay Zekâ Görsel Üretimi',
      title: 'Trendyol ürün çekimlerinizi',
      titleAccent: 'dakikalar içinde üretin',
      subtitle:
        'Tek bir ürün fotoğrafı yükleyin; profesyonel manken, model ve stüdyo çekimlerini yapay zekâ ile oluşturun. Trendyol’a hazır 8 kareli set tek tıkla indirilebilir.',
      ctaPrimary: 'Ücretsiz Dene',
      ctaSecondary: 'Nasıl çalışır?',
      trust: 'Kredi kartı gerekmez • Kayıt olun, ilk üretiminizi hemen yapın',
    },
    strip: [
      '1200×1800 Trendyol oranı',
      '8 kareli hazır set',
      'Ürün rengi & deseni korunur',
      'ZIP olarak indir',
    ],
    featuresTitle: 'Bir mağaza kadar güçlü stüdyo',
    featuresSubtitle: 'Ürününüzü yükleyin, gerisini yapay zekâ halletsin.',
    features: [
      {
        icon: ShoppingBag,
        title: 'Trendyol 8 Kareli Set',
        desc: 'Ana, arka, yan, kumaş & yaka detayı, modelli ön/arka ve ghost mankeni tek akışta üretin. Sıralı isimlerle ZIP indirin.',
      },
      {
        icon: Sparkles,
        title: 'Hızlı Set',
        desc: 'Tek ürün görselinden temiz stüdyo arka planlı, pazar yerine hazır profesyonel çekim.',
      },
      {
        icon: Layers,
        title: 'Çoklu Referans',
        desc: 'Ürün + model/poz + stil/sahne referanslarını ayrı ayrı besleyin. Ürün birebir korunur, poz ve ortam sizin belirlediğiniz gibi olur.',
      },
      {
        icon: Users,
        title: 'Manken & Model',
        desc: 'Ürününüzü gerçekçi bir modelin üzerinde, doğal pozlarla gösterin.',
      },
      {
        icon: Trash2,
        title: 'Arka Plan Kaldırma',
        desc: 'Tek tıkla temiz, beyaz veya şeffaf arka plan. Pazar yeri kurallarına uygun.',
      },
      {
        icon: Wand2,
        title: 'Otomatik Prompt',
        desc: 'Ürün adı + stil seçin, sistem prompt’u sizin için yazsın. Gelişmiş modda düzenleyin.',
      },
    ],
    howTitle: 'Üç adımda hazır',
    steps: [
      { n: '1', title: 'Ürünü yükle', desc: 'Ürün fotoğrafınızı sürükleyin; isterseniz model ve sahne referansı ekleyin.' },
      { n: '2', title: 'Stil & kare seç', desc: 'Stili seçin, 8 kareden istediklerinizi işaretleyin. Kredi maliyeti anında görünür.' },
      { n: '3', title: 'Paketi indir', desc: 'Kareler tek tek üretilir, beğenmediğinizi yeniden üretin, Trendyol paketini ZIP indirin.' },
    ],
    qualityTitle: 'Kalite ödün vermez',
    quality: [
      { stat: '1200×1800', label: 'Trendyol dikey oranı, keskin 4:4:4 kalite' },
      { stat: '8 kare', label: 'Tam ürün seti, sıralı dosya adlarıyla' },
      { stat: '%100', label: 'Ürün rengi, deseni ve kumaşı korunur' },
    ],
    pricingTitle: 'Basit, kredi bazlı fiyatlandırma',
    pricingSubtitle: 'Sadece ürettiğiniz kadar ödeyin. Her üretimden önce maliyet net gösterilir.',
    plans: [
      { name: 'Başlangıç', price: '₺99', credits: 50, popular: false, features: ['50 kredi', 'Tüm üretim türleri', 'ZIP indirme'] },
      { name: 'Standart', price: '₺249', credits: 150, popular: true, features: ['150 kredi', 'Öncelikli üretim', 'Çoklu referans', 'ZIP indirme'] },
      { name: 'Pro', price: '₺699', credits: 500, popular: false, features: ['500 kredi', 'Öncelikli üretim', 'Tüm özellikler', 'Toplu indirme'] },
    ],
    perCredit: 'kredi',
    choosePlan: 'Başla',
    finalTitle: 'Ürün çekimini bugün yapay zekâya bırakın',
    finalSubtitle: 'Kayıt olun, ilk Trendyol setinizi dakikalar içinde oluşturun.',
    finalCta: 'Ücretsiz Hesap Oluştur',
    footer: 'Trendyol satıcıları için yapay zekâ ürün görseli üretim platformu.',
  },
  en: {
    nav: { login: 'Log In', signup: 'Get Started', dashboard: 'Go to Dashboard' },
    hero: {
      badge: 'Nano Banana Pro • AI Image Generation',
      title: 'Create your Trendyol product shots',
      titleAccent: 'in minutes',
      subtitle:
        'Upload one product photo and generate professional mannequin, model and studio shots with AI. Download a ready-to-list 8-frame set in one click.',
      ctaPrimary: 'Try for Free',
      ctaSecondary: 'How it works',
      trust: 'No credit card required • Sign up and generate right away',
    },
    strip: [
      '1200×1800 Trendyol ratio',
      '8-frame ready set',
      'Product color & pattern preserved',
      'Download as ZIP',
    ],
    featuresTitle: 'A studio as powerful as a store',
    featuresSubtitle: 'Upload your product, let AI do the rest.',
    features: [
      {
        icon: ShoppingBag,
        title: 'Trendyol 8-Frame Set',
        desc: 'Main, back, side, fabric & collar detail, model front/back and ghost mannequin in one flow. Download as ZIP with ordered names.',
      },
      {
        icon: Sparkles,
        title: 'Quick Set',
        desc: 'From a single product image to a clean studio-background, marketplace-ready shot.',
      },
      {
        icon: Layers,
        title: 'Multi Reference',
        desc: 'Feed product + model/pose + style/scene references separately. The product stays identical while pose and setting follow your refs.',
      },
      {
        icon: Users,
        title: 'Mannequin & Model',
        desc: 'Show your product on a realistic model with natural poses.',
      },
      {
        icon: Trash2,
        title: 'Background Removal',
        desc: 'One-click clean, white or transparent background. Marketplace compliant.',
      },
      {
        icon: Wand2,
        title: 'Auto Prompt',
        desc: 'Pick product name + style and let the system write the prompt. Edit it in advanced mode.',
      },
    ],
    howTitle: 'Ready in three steps',
    steps: [
      { n: '1', title: 'Upload product', desc: 'Drag your product photo; optionally add model and scene references.' },
      { n: '2', title: 'Pick style & frames', desc: 'Choose a style, select which of the 8 frames you want. Credit cost shows instantly.' },
      { n: '3', title: 'Download package', desc: 'Frames render one by one, regenerate any you dislike, download the Trendyol ZIP.' },
    ],
    qualityTitle: 'No compromise on quality',
    quality: [
      { stat: '1200×1800', label: 'Trendyol portrait ratio, sharp 4:4:4 quality' },
      { stat: '8 frames', label: 'Full product set with ordered filenames' },
      { stat: '100%', label: 'Product color, pattern and fabric preserved' },
    ],
    pricingTitle: 'Simple, credit-based pricing',
    pricingSubtitle: 'Pay only for what you generate. Cost is always shown before generation.',
    plans: [
      { name: 'Starter', price: '₺99', credits: 50, popular: false, features: ['50 credits', 'All generation types', 'ZIP download'] },
      { name: 'Standard', price: '₺249', credits: 150, popular: true, features: ['150 credits', 'Priority generation', 'Multi reference', 'ZIP download'] },
      { name: 'Pro', price: '₺699', credits: 500, popular: false, features: ['500 credits', 'Priority generation', 'All features', 'Bulk download'] },
    ],
    perCredit: 'credits',
    choosePlan: 'Start',
    finalTitle: 'Hand your product photography to AI today',
    finalSubtitle: 'Sign up and build your first Trendyol set in minutes.',
    finalCta: 'Create Free Account',
    footer: 'AI product image generation platform for Trendyol sellers.',
  },
} as const

export default function Home() {
  const { language, setLanguage } = useLanguage()
  const c = CONTENT[language]
  const [loggedIn, setLoggedIn] = useState(false)

  useEffect(() => {
    setLoggedIn(!!localStorage.getItem('ps_token'))
  }, [])

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#0A0A0A]/80 border-b border-white/5">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="text-purple-500" size={24} />
            <span className="font-bold text-lg">Product Studio</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex gap-1 p-1 bg-white/5 rounded-lg">
              <button
                onClick={() => setLanguage('tr')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                  language === 'tr' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                🇹🇷 TR
              </button>
              <button
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                  language === 'en' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                🇬🇧 EN
              </button>
            </div>

            {loggedIn ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
              >
                {c.nav.dashboard}
                <ArrowRight size={15} />
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-sm text-gray-300 hover:text-white transition px-2">
                  {c.nav.login}
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
                >
                  {c.nav.signup}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[120px]" />
        </div>
        <div className="max-w-4xl mx-auto px-5 pt-20 pb-16 text-center">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-purple-300 bg-purple-500/10 border border-purple-500/20 rounded-full px-3 py-1.5 mb-6">
            <Sparkles size={13} />
            {c.hero.badge}
          </span>
          <h1 className="text-4xl sm:text-6xl font-bold leading-tight tracking-tight">
            {c.hero.title}{' '}
            <span className="bg-gradient-to-r from-purple-400 to-purple-600 bg-clip-text text-transparent">
              {c.hero.titleAccent}
            </span>
          </h1>
          <p className="mt-6 text-lg text-gray-400 max-w-2xl mx-auto leading-relaxed">{c.hero.subtitle}</p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href={loggedIn ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white font-semibold px-7 py-3.5 rounded-xl transition text-base"
            >
              {loggedIn ? c.nav.dashboard : c.hero.ctaPrimary}
              <ArrowRight size={18} />
            </Link>
            <a
              href="#how"
              className="inline-flex items-center gap-2 border border-white/15 hover:border-white/30 text-gray-200 font-medium px-7 py-3.5 rounded-xl transition text-base"
            >
              {c.hero.ctaSecondary}
            </a>
          </div>
          <p className="mt-5 text-sm text-gray-500">{c.hero.trust}</p>

          {/* Trust strip */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {c.strip.map((s) => (
              <span key={s} className="inline-flex items-center gap-1.5 text-sm text-gray-500">
                <Check size={14} className="text-green-400" />
                {s}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-5 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl sm:text-4xl font-bold">{c.featuresTitle}</h2>
          <p className="mt-3 text-gray-400">{c.featuresSubtitle}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {c.features.map((f) => {
            const Icon = f.icon
            return (
              <div
                key={f.title}
                className="bg-[#111111] border border-white/10 hover:border-purple-500/40 rounded-2xl p-6 transition"
              >
                <div className="w-11 h-11 rounded-xl bg-purple-600/15 flex items-center justify-center mb-4">
                  <Icon size={20} className="text-purple-400" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-sm text-gray-400 leading-relaxed">{f.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="max-w-5xl mx-auto px-5 py-20">
        <h2 className="text-3xl sm:text-4xl font-bold text-center mb-14">{c.howTitle}</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {c.steps.map((s) => (
            <div key={s.n} className="relative bg-[#111111] border border-white/10 rounded-2xl p-7">
              <div className="w-10 h-10 rounded-full bg-purple-600 flex items-center justify-center font-bold mb-4">
                {s.n}
              </div>
              <h3 className="font-semibold text-lg mb-2">{s.title}</h3>
              <p className="text-sm text-gray-400 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Quality band */}
      <section className="max-w-6xl mx-auto px-5 py-14">
        <div className="bg-gradient-to-br from-purple-600/15 to-purple-900/10 border border-purple-500/20 rounded-3xl p-8 sm:p-12">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-10">{c.qualityTitle}</h2>
          <div className="grid sm:grid-cols-3 gap-8">
            {c.quality.map((q) => (
              <div key={q.stat} className="text-center">
                <p className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-purple-300 to-purple-500 bg-clip-text text-transparent">
                  {q.stat}
                </p>
                <p className="mt-2 text-sm text-gray-400">{q.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-5xl mx-auto px-5 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold">{c.pricingTitle}</h2>
          <p className="mt-3 text-gray-400 max-w-2xl mx-auto">{c.pricingSubtitle}</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {c.plans.map((p) => (
            <div
              key={p.name}
              className={`relative bg-[#111111] rounded-2xl p-7 border ${
                p.popular ? 'border-purple-500' : 'border-white/10'
              }`}
            >
              {p.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="inline-flex items-center gap-1 bg-purple-600 text-white text-xs font-bold px-3 py-1 rounded-full">
                    <Star size={11} /> Popüler
                  </span>
                </div>
              )}
              <h3 className="text-lg font-bold mb-1">{p.name}</h3>
              <div className="flex items-end gap-1 mt-3">
                <span className="text-3xl font-bold">{p.price}</span>
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <Zap size={14} className="text-yellow-400" />
                <span className="text-yellow-400 text-sm font-medium">
                  {p.credits} {c.perCredit}
                </span>
              </div>
              <ul className="space-y-3 my-6">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-gray-400">
                    <Check size={14} className="text-green-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={loggedIn ? '/pricing' : '/register'}
                className={`block text-center w-full font-semibold py-2.5 rounded-lg transition ${
                  p.popular
                    ? 'bg-purple-600 hover:bg-purple-700 text-white'
                    : 'bg-white/5 hover:bg-white/10 text-white'
                }`}
              >
                {c.choosePlan}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-4xl mx-auto px-5 pb-24">
        <div className="relative overflow-hidden bg-[#111111] border border-white/10 rounded-3xl p-10 sm:p-14 text-center">
          <div className="absolute inset-0 -z-10">
            <div className="absolute bottom-[-30%] left-1/2 -translate-x-1/2 w-[500px] h-[400px] bg-purple-600/20 rounded-full blur-[100px]" />
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-600/20 flex items-center justify-center mx-auto mb-5">
            <ImageIcon size={22} className="text-purple-400" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold">{c.finalTitle}</h2>
          <p className="mt-3 text-gray-400 max-w-xl mx-auto">{c.finalSubtitle}</p>
          <Link
            href={loggedIn ? '/dashboard' : '/register'}
            className="inline-flex items-center gap-2 mt-8 bg-purple-600 hover:bg-purple-700 text-white font-semibold px-8 py-3.5 rounded-xl transition"
          >
            <Download size={18} />
            {loggedIn ? c.nav.dashboard : c.finalCta}
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5">
        <div className="max-w-6xl mx-auto px-5 py-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Camera className="text-purple-500" size={18} />
            <span className="text-sm text-gray-400">Product Studio</span>
          </div>
          <p className="text-xs text-gray-600 text-center">{c.footer}</p>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <Link href="/login" className="hover:text-white transition">
              {c.nav.login}
            </Link>
            <Link href="/register" className="hover:text-white transition">
              {c.nav.signup}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

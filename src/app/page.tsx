import {
  Sparkles,
  ArrowRight,
  MessageCircle,
  LayoutGrid,
  UserRound,
  ChevronDown,
} from 'lucide-react'
import { SiteHeader } from '@/components/site/SiteHeader'
import { SiteFooter } from '@/components/site/SiteFooter'
import { Card, CardBody } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ButtonLink } from '@/components/ui/Button'

const WHATSAPP_HREF = `https://wa.me/905307240834?text=${encodeURIComponent('Merhaba, ürün çekimi için bilgi almak istiyorum')}`

const SHOWCASE = [
  { src: '/showcase/elbise-pembe-poz.jpg', ratio: 'aspect-[3/4]', alt: 'Pembe elbise — model pozu' },
  { src: '/showcase/ayakkabi-hero.jpg', ratio: 'aspect-square', alt: 'Ayakkabı ürün çekimi' },
  { src: '/showcase/canta-model.jpg', ratio: 'aspect-[3/4]', alt: 'Çanta — model üzerinde' },
  { src: '/showcase/elbise-beyaz-on.jpg', ratio: 'aspect-[3/4]', alt: 'Beyaz elbise — ön görünüm' },
  { src: '/showcase/canta-hero.jpg', ratio: 'aspect-square', alt: 'Çanta ürün çekimi' },
  { src: '/showcase/elbise-pembe-on.jpg', ratio: 'aspect-[3/4]', alt: 'Pembe elbise — ön görünüm' },
  { src: '/showcase/mayo-hero.jpg', ratio: 'aspect-[3/4]', alt: 'Mayo ürün çekimi' },
  { src: '/showcase/ayakkabi-cift.jpg', ratio: 'aspect-square', alt: 'Ayakkabı çifti çekimi' },
]

const STEPS = [
  {
    title: 'Talep bırakın',
    desc: 'İletişim formunu doldurun ya da WhatsApp\'tan yazın; ihtiyacınızı kısaca anlatın.',
  },
  {
    title: 'Ürününüzü iletin',
    desc: 'Ürün fotoğraflarınızı WhatsApp\'tan gönderin; çekim türünü ve beklentinizi birlikte netleştirelim.',
  },
  {
    title: 'Çekimler teslim',
    desc: 'Satışa hazır görselleriniz 1–2 iş günü içinde teslim edilir.',
  },
]

const SERVICES = [
  {
    icon: LayoutGrid,
    title: 'Pazaryeri seti',
    desc: 'Trendyol ve Hepsiburada uyumlu çoklu kare: ön, arka, yan ve detay görünümleri tutarlı bir set olarak.',
  },
  {
    icon: UserRound,
    title: 'Model üzerinde çekim',
    desc: 'Ürününüz gerçekçi bir model üzerinde, doğal pozlarla; müşterinin ürünü giyilirken görmesini sağlayın.',
  },
  {
    icon: Sparkles,
    title: 'Sosyal medya görselleri',
    desc: 'Instagram ve reklam için dikey ve kare kompozisyonlar; markanıza uygun, dikkat çeken kareler.',
  },
]

const FAQ = [
  {
    q: 'Çekimleri nasıl teslim alıyorum?',
    a: 'Görselleriniz WhatsApp üzerinden teslim edilir. Dosyaları doğrudan indirebilir, listelemelerinizde kullanabilirsiniz.',
  },
  {
    q: 'Fiyatlandırma nasıl?',
    a: 'Fiyat, ürün sayısına ve çekim türüne göre projeye özel belirlenir. Detayları WhatsApp\'tan hızlıca netleştiriyoruz.',
  },
  {
    q: 'Ne kadar sürede teslim ediyorsunuz?',
    a: 'Çekimler genellikle 1–2 iş günü içinde teslim edilir. Yoğunluğa göre süreyi baştan bildiririz.',
  },
  {
    q: 'Hangi ürünler için çekim yapıyorsunuz?',
    a: 'Giyim, ayakkabı, çanta ve aksesuar, iç giyim ve mayo, takı, kozmetik, ev ürünleri ve daha fazlası için çalışıyoruz.',
  },
  {
    q: 'Üyelik ya da yazılım kullanmam gerekiyor mu?',
    a: 'Hayır. Üyelik, yükleme ya da yazılım yok. Siz ürününüzü iletiyorsunuz, işi biz yapıyoruz.',
  },
  {
    q: 'Beğenmezsem düzeltme yapıyor musunuz?',
    a: 'Evet. Teslim ettiğimiz görsellerde makul kapsamda revizyon yapıyoruz; beklentinize uygun olana kadar birlikte netleştiriyoruz.',
  },
]

export default function HomePage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-grid [mask-image:radial-gradient(ellipse_at_top,black,transparent_65%)]" />
        <div className="absolute top-[-15%] left-1/2 -translate-x-1/2 w-[720px] h-[720px] max-w-full -z-10 bg-brand/20 rounded-full blur-[140px]" />

        <div className="max-w-4xl mx-auto px-5 pt-16 pb-16 sm:pt-20 text-center">
          <div className="flex justify-center animate-rise">
            <Badge tone="brand">
              <Sparkles size={13} /> Ürün çekim hizmeti
            </Badge>
          </div>
          <h1 className="mt-6 text-3xl sm:text-5xl font-bold leading-[1.1] tracking-tight animate-rise">
            Ürünleriniz için stüdyo kalitesinde çekim —{' '}
            <span className="text-gradient">fotoğrafçı maliyeti olmadan</span>
          </h1>
          <p className="mt-6 text-base sm:text-lg text-ink-muted max-w-2xl mx-auto leading-relaxed animate-fade-in">
            E-ticaret ve pazaryeri satıcıları için ürün fotoğraflarınızı stüdyo kalitesinde görsellere dönüştürüyoruz.
            Üyelik ya da yazılım yok; işi biz yapıyoruz.
          </p>
          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3 animate-fade-in">
            <ButtonLink href="/iletisim" size="lg">
              İletişim / Talep bırak
              <ArrowRight size={18} />
            </ButtonLink>
            <ButtonLink href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" size="lg" variant="secondary">
              <MessageCircle size={18} /> WhatsApp'tan yaz
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Örnekler */}
      <section id="ornekler" className="max-w-6xl mx-auto px-5 py-20 sm:py-24 scroll-mt-20">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">Örnek çekimlerimiz</h2>
          <p className="mt-3 text-ink-muted max-w-2xl mx-auto">
            Farklı kategorilerde teslim ettiğimiz görsellerden bir seçki.
          </p>
        </div>
        <div className="columns-2 md:columns-3 lg:columns-4 gap-4 [column-fill:balance]">
          {SHOWCASE.map((img) => (
            <div
              key={img.src}
              className="mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-line bg-surface"
            >
              <img
                src={img.src}
                alt={img.alt}
                loading="lazy"
                className={`w-full ${img.ratio} object-cover`}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Nasıl çalışır */}
      <section id="nasil" className="max-w-5xl mx-auto px-5 py-20 sm:py-24 scroll-mt-20">
        <div className="text-center mb-14">
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">Nasıl çalışır?</h2>
          <p className="mt-3 text-ink-muted max-w-2xl mx-auto">Üç adımda, sizin için hazırlıyoruz.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {STEPS.map((s, i) => (
            <Card key={s.title} className="p-7">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-hi to-brand-lo flex items-center justify-center font-bold text-white mb-4">
                {i + 1}
              </div>
              <h3 className="font-semibold text-lg mb-2">{s.title}</h3>
              <p className="text-sm text-ink-muted leading-relaxed">{s.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Hizmetler */}
      <section id="hizmetler" className="max-w-6xl mx-auto px-5 py-20 sm:py-24 scroll-mt-20">
        <div className="text-center mb-14">
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">Hizmetlerimiz</h2>
          <p className="mt-3 text-ink-muted max-w-2xl mx-auto">İhtiyacınıza göre farklı çekim türleri.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SERVICES.map((s) => {
            const Icon = s.icon
            return (
              <Card key={s.title} interactive>
                <CardBody className="p-6">
                  <div className="w-11 h-11 rounded-xl bg-brand/12 border border-brand/20 flex items-center justify-center mb-4">
                    <Icon size={20} className="text-brand-hi" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{s.title}</h3>
                  <p className="text-sm text-ink-muted leading-relaxed">{s.desc}</p>
                </CardBody>
              </Card>
            )
          })}
        </div>
      </section>

      {/* SSS */}
      <section id="sss" className="max-w-3xl mx-auto px-5 py-20 sm:py-24 scroll-mt-20">
        <h2 className="text-2xl sm:text-4xl font-bold text-center tracking-tight mb-12">Sık sorulan sorular</h2>
        <div className="space-y-3">
          {FAQ.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl border border-line bg-surface overflow-hidden [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none">
                <span className="font-medium text-ink">{item.q}</span>
                <ChevronDown
                  size={18}
                  className="text-ink-faint transition-transform duration-200 shrink-0 group-open:rotate-180"
                />
              </summary>
              <p className="px-5 pb-4 text-sm text-ink-muted leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-4xl mx-auto px-5 pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-surface p-10 sm:p-16 text-center">
          <div className="absolute bottom-[-40%] left-1/2 -translate-x-1/2 w-[520px] h-[420px] max-w-full bg-brand/20 rounded-full blur-[120px]" />
          <div className="relative">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Hemen başlayalım</h2>
            <p className="mt-3 text-ink-muted max-w-xl mx-auto">
              Talebinizi bırakın ya da WhatsApp'tan yazın; ürünlerinizi stüdyo kalitesinde görsellere dönüştürelim.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
              <ButtonLink href="/iletisim" size="lg">
                İletişim / Talep bırak
                <ArrowRight size={18} />
              </ButtonLink>
              <ButtonLink href={WHATSAPP_HREF} target="_blank" rel="noopener noreferrer" size="lg" variant="secondary">
                <MessageCircle size={18} /> WhatsApp'tan yaz
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  )
}

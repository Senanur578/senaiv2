import { LegalPage, LegalSection } from '@/components/legal/LegalPage'

export const metadata = { title: 'Mesafeli Satış Sözleşmesi — Posemod' }

export default function Page() {
  const sections: LegalSection[] = [
    {
      id: 'taraflar',
      heading: 'Taraflar',
      paragraphs: [
        'İşbu Mesafeli Satış Sözleşmesi ("Sözleşme"), aşağıda bilgileri yer alan SATICI ile Posemod platformuna üye olan ve kredi paketi satın alan ALICI arasında elektronik ortamda kurulmuştur.',
        'SATICI: Unvan: Senanur Aydın (şahıs işletmesi) — Adres: Ataköy 7-8-9-10. Kısım Mah. Çobançeşme E-5 Yan Yol Cad. A No: 22/1 İç Kapı No: 198 Bakırköy / İstanbul — Vergi Dairesi/No: Bakırköy V.D. – 1151269909 — E-posta: info@posemod.com — Telefon: +90 530 724 08 34.',
        'ALICI: Posemod platformuna üye olan ve satın alma işlemini gerçekleştiren tüketici. ALICI, satın alma sırasında beyan ettiği ad, soyad, e-posta ve fatura bilgileri ile bu Sözleşme kapsamında taraf sıfatını kazanır.',
      ],
    },
    {
      id: 'konu',
      heading: 'Sözleşmenin Konusu',
      paragraphs: [
        'İşbu Sözleşmenin konusu, ALICI\'nın Posemod platformu üzerinden elektronik ortamda siparişini verdiği, aşağıda nitelik ve satış bedeli belirtilen dijital hizmetin (kredi paketi) satışı ve ifasına ilişkin olarak tarafların hak ve yükümlülüklerinin, 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği hükümleri uyarınca belirlenmesidir.',
        'Satışa konu ürün fiziksel bir mal olmayıp, tamamen dijital ortamda sunulan bir hizmettir. Satın alınan krediler, Posemod platformunda ürün görseli üretimi işlemlerinde harcanır.',
      ],
    },
    {
      id: 'urun-bilgileri',
      heading: 'Hizmet ve Bedel Bilgileri',
      paragraphs: [
        'Posemod, farklı kredi miktarları içeren dijital hizmet paketleri sunar. Örnek kredi paketleri ve güncel satış bedelleri aşağıdaki gibidir (tüm fiyatlara KDV dahildir):',
        '• Başlangıç Paketi: ₺99 / 50 kredi (KDV dahil)',
        '• Standart Paket: ₺249 / 150 kredi (KDV dahil)',
        '• Pro Paket: ₺699 / 500 kredi (KDV dahil)',
        'Fiyatlar örnek niteliğinde olup, satın alma anında platformda gösterilen güncel bedel ve kredi miktarı esas alınır. Ödeme, online olarak ve üçüncü taraf ödeme kuruluşu (ödeme sağlayıcı) altyapısı üzerinden gerçekleştirilir. SATICI, ALICI\'nın kredi kartı veya banka kartı bilgilerini saklamaz; ödeme işlemleri ilgili ödeme kuruluşunun güvenli altyapısı aracılığıyla yürütülür.',
      ],
    },
    {
      id: 'ifa',
      heading: 'İfa ve Teslimat',
      paragraphs: [
        'Satışa konu hizmet dijital nitelikte olduğundan herhangi bir fiziksel teslimat söz konusu değildir. Ödeme onayının alınmasının ardından satın alınan krediler ANINDA ALICI\'nın Posemod hesabına tanımlanır ve kullanıma hazır hale gelir.',
        'Kredilerin hesaba tanımlanmasıyla birlikte hizmetin ifasına başlanmış ve büyük ölçüde ifa gerçekleşmiş sayılır. ALICI, satın alma işlemini onaylayarak hizmetin bu şekilde anında ifa edilmesini talep ve kabul etmiş olur.',
      ],
    },
    {
      id: 'cayma-istisnasi',
      heading: 'Cayma Hakkı ve İstisnası',
      paragraphs: [
        'Mesafeli Sözleşmeler Yönetmeliği\'nin 15\'inci maddesinin birinci fıkrasının (ğ) bendi uyarınca, elektronik ortamda anında ifa edilen hizmetler ile tüketiciye anında teslim edilen gayrimaddi mallara ilişkin sözleşmelerde tüketici CAYMA HAKKINI KULLANAMAZ.',
        'Posemod kredi paketleri, ödeme onayının ardından ANINDA hesaba tanımlanan ve ifasına derhal başlanan dijital bir hizmettir. Bu nedenle ALICI, satın alma işlemini onaylarken hizmetin anında ifasına başlanmasına açık şekilde onay verdiğini ve bu onayla birlikte 14 (on dört) günlük cayma hakkının SONA ERDİĞİNİ kabul, beyan ve taahhüt eder.',
        'ALICI, işbu maddeyi okuyup onaylayarak, anında ifa edilen dijital hizmet niteliğindeki kredi paketi için cayma hakkının bulunmadığını bildiğini teyit eder.',
      ],
    },
    {
      id: 'iade',
      heading: 'İade ve İptal',
      paragraphs: [
        'Cayma hakkının istisna kapsamında olması nedeniyle kullanılmış krediler için iade yapılmaz. Kullanılmamış (harcanmamış) kredilere ilişkin iade ve iptal talepleri, ayrıntılı koşulları "Teslimat ve İade Koşulları" sayfasında düzenlenen esaslar çerçevesinde değerlendirilir.',
        'İade koşulları, iade başvurusunun yöntemi ve süreleri hakkında güncel ve bağlayıcı bilgiler için ALICI, "Teslimat ve İade Koşulları" sayfasına başvurmalıdır. Onaylanan iadeler, ödemenin yapıldığı yönteme uygun olarak ve ilgili ödeme kuruluşunun süreçleri dahilinde gerçekleştirilir.',
      ],
    },
    {
      id: 'yukumlulukler',
      heading: 'Tarafların Yükümlülükleri',
      paragraphs: [
        'SATICI, satın alınan kredileri ödeme onayının ardından anında ALICI\'nın hesabına tanımlamak, hizmeti platform üzerinden sunmak ve mevzuattan doğan bilgilendirme yükümlülüklerini yerine getirmekle yükümlüdür.',
        'ALICI, satın alma sırasında verdiği bilgilerin doğru ve güncel olduğunu, ödeme aracının kendisine ait veya kullanım yetkisine sahip olduğunu, hizmeti platformun Kullanım Koşulları\'na uygun kullanacağını kabul eder. Kredilerin kötüye kullanımı veya hileli işlemlerden ALICI sorumludur.',
      ],
    },
    {
      id: 'uyusmazlik',
      heading: 'Uyuşmazlık Çözümü',
      paragraphs: [
        'İşbu Sözleşme\'nin uygulanmasından doğabilecek uyuşmazlıklarda, Ticaret Bakanlığı\'nca her yıl belirlenen ve ilan edilen parasal sınırlar dahilinde ALICI\'nın mal veya hizmeti satın aldığı ve ikametgahının bulunduğu yerdeki İl veya İlçe Tüketici Hakem Heyetleri ile Tüketici Mahkemeleri yetkilidir.',
        'ALICI, şikayet ve itirazlarını yukarıda belirtilen mercilere yapabilir; ayrıca uyuşmazlıkların çözümü öncesinde SATICI\'ya info@posemod.com adresi üzerinden başvurabilir.',
      ],
    },
    {
      id: 'yururluk',
      heading: 'Yürürlük',
      paragraphs: [
        'İşbu Sözleşme, ALICI tarafından elektronik ortamda okunup onaylandıktan ve ödeme işleminin tamamlanmasının ardından yürürlüğe girer. ALICI, satın alma işlemini onaylamakla Sözleşme\'nin tüm koşullarını okuduğunu, anladığını ve kabul ettiğini beyan eder.',
        'Sözleşme, kurulduğu andan itibaren taraflar arasında geçerli olup, dijital ortamda saklanır ve talep halinde ALICI ile paylaşılır.',
      ],
    },
  ]

  return (
    <LegalPage
      title="Mesafeli Satış Sözleşmesi"
      subtitle="Kredi paketi (dijital hizmet) satın alımınıza ilişkin sözleşme."
      updated="18 Temmuz 2026"
      sections={sections}
    />
  )
}

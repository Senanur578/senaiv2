import { LegalPage, LegalSection } from '@/components/legal/LegalPage'

export const metadata = { title: 'Teslimat ve İade Koşulları — Posemod' }

export default function Page() {
  const sections: LegalSection[] = [
    {
      id: 'genel',
      heading: 'Genel',
      paragraphs: [
        'Bu Teslimat ve İade Koşulları, Senanur Aydın (şahıs işletmesi) ("Posemod", "biz") tarafından sunulan Posemod hizmetinin kredi paketleri satın alınmasına, teslimatına ve iade süreçlerine ilişkin esasları düzenler. Metin, 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği hükümleri çerçevesinde hazırlanmıştır.',
        'Posemod üzerinden satın alınan ürün tamamen dijital bir hizmettir (Posemod kredi paketi). Krediler, görsel üretim özelliklerinin kullanılabilmesi için hesabınıza tanımlanan elektronik kullanım hakkıdır. Herhangi bir fiziksel ürün, kargo veya elden teslimat söz konusu değildir.',
      ],
    },
    {
      id: 'teslimat',
      heading: 'Teslimat',
      paragraphs: [
        'Satın aldığınız kredi paketi, ödemenizin ilgili ödeme kuruluşu tarafından onaylanmasının ardından anında elektronik olarak hesabınıza tanımlanır. Bu bağlamda "teslimat", kredilerin kullanıcı hesabına anında ve otomatik olarak yüklenmesi anlamına gelir; ayrı bir sevkiyat, kargo veya fiziksel teslim aşaması bulunmaz.',
        'Krediler hesabınıza tanımlandığı andan itibaren görsel üretim özelliklerini kullanmaya başlayabilirsiniz. Ödeme onaylandığı halde kredilerin makul bir süre içinde hesabınıza yansımaması durumunda, aşağıda belirtilen iletişim kanalları üzerinden bize başvurabilirsiniz.',
        'Üretilen görseller hesabınızın "Galerim" / geçmiş bölümünde saklanır; bu alan üzerinden görsellerinize dilediğiniz zaman erişebilir ve bunları tekli olarak veya toplu şekilde (ZIP dosyası) cihazınıza indirebilirsiniz.',
      ],
    },
    {
      id: 'cayma',
      heading: 'Cayma Hakkı',
      paragraphs: [
        'Mesafeli Sözleşmeler Yönetmeliği uyarınca, elektronik ortamda anında ifa edilen hizmetler ile tüketiciye anında teslim edilen gayrimaddi (dijital) ürünler cayma hakkının istisnaları arasında yer alır. Posemod kredileri ödeme onayının ardından anında hesabınıza tanımlandığından ve hizmet bu tanımlama ile ifa edilmeye başlandığından, kural olarak cayma hakkı kullanılamaz.',
        'Satın alma işlemini onaylayarak, hizmetin anında ifasına ve dijital içeriğin anında teslimine açıkça onay vermiş ve cayma hakkınızın bu kapsamda ortadan kalkacağını kabul etmiş sayılırsınız. Bu husus Mesafeli Satış Sözleşmesi metnimizde de ayrıca düzenlenmiştir. Cayma hakkının istisna olması, aşağıdaki İade Koşulları kapsamındaki haklarınızı ortadan kaldırmaz.',
      ],
    },
    {
      id: 'iade-kosullari',
      heading: 'İade Koşulları',
      paragraphs: [
        'Cayma hakkının istisna olmasına rağmen, tüketici lehine yaklaşımımız gereği hiç kullanılmamış kredi paketleri için iade değerlendirmesi yapılır. Satın alma tarihinden itibaren 14 gün içinde başvurmanız ve pakete ait kredilerin tamamının kullanılmamış olması halinde, ödediğiniz tutarın iadesi için talebiniz değerlendirmeye alınır.',
        'Teknik bir hata, hatalı ücretlendirme veya mükerrer ödeme gibi bizden kaynaklanan durumlarda, kredilerin kullanılıp kullanılmadığına bakılmaksızın fazladan veya hatalı tahsil edilen tutar iade edilir.',
        'Kısmen kullanılmış paketlerde iade, kullanılan krediler paketin birim değeri üzerinden düşülerek değerlendirilir; yalnızca kullanılmamış kredilere karşılık gelen tutar iade kapsamında ele alınır. Promosyon, kampanya veya ücretsiz olarak tanımlanmış krediler iade hesabına dahil edilmez.',
      ],
    },
    {
      id: 'iade-sureci',
      heading: 'İade Süreci',
      paragraphs: [
        'İade talebinizi, hesabınızda kayıtlı e-posta adresinizden info@posemod.com adresine; sipariş/işlem numaranızı, satın alma tarihini ve iade gerekçenizi belirterek iletebilirsiniz. Başvurunuzun sağlıklı değerlendirilebilmesi için ilgili ödeme bilgilerini eksiksiz paylaşmanızı rica ederiz.',
        'Talebiniz bize ulaştıktan sonra, kredi kullanım durumunuz ve iade koşullarına uygunluk incelenerek makul bir süre içinde sonuçlandırılır ve size bilgi verilir.',
        'Onaylanan iadeler, satın alma sırasında kullandığınız aynı ödeme yöntemine ve aynı hesaba yapılır. İade tutarının hesabınıza yansıması, onay tarihinden itibaren 10 iş günü içinde gerçekleştirilir; bankanız veya ödeme kuruluşunuzun işlem süreleri bu süreye ek olabilir.',
      ],
    },
    {
      id: 'teknik-sorun',
      heading: 'Teknik Sorun ve Başarısız Üretim',
      paragraphs: [
        'Görsel üretim işlemi bizden kaynaklanan teknik bir nedenle (sistem hatası, işlemin tamamlanamaması vb.) başarısız olur ve bu işlem için krediniz harcanmışsa, harcanan kredi hesabınıza iade edilir veya sistem tarafından otomatik olarak telafi edilir.',
        'Otomatik telafi gerçekleşmediğini düşündüğünüz durumlarda, işleme ilişkin bilgilerle birlikte info@posemod.com adresi üzerinden bize ulaşabilirsiniz; inceleme sonucunda haklı bulunan talepler için ilgili kredi hesabınıza yeniden tanımlanır. Kullanıcının ürettiği içeriğin beğenilmemesi veya beklentiyi karşılamaması tek başına başarısız üretim sayılmaz.',
      ],
    },
    {
      id: 'iletisim',
      heading: 'İletişim',
      paragraphs: [
        'Teslimat ve iade süreçlerine ilişkin her türlü soru, talep ve başvurunuz için bize aşağıdaki kanallardan ulaşabilirsiniz:',
        '• E-posta: info@posemod.com',
        '• Telefon: +90 530 724 08 34',
        'Başvurularınız, Senanur Aydın (şahıs işletmesi) tarafından yürürlükteki mevzuata uygun olarak değerlendirilir ve makul süre içinde yanıtlanır.',
      ],
    },
  ]

  return (
    <LegalPage
      title="Teslimat ve İade Koşulları"
      subtitle="Dijital hizmet teslimatı ve iade süreçlerine ilişkin koşullar."
      updated="18 Temmuz 2026"
      sections={sections}
    />
  )
}

import { LegalPage, LegalSection } from '@/components/legal/LegalPage'

export const metadata = { title: 'Gizlilik Politikası — Posemod' }

export default function Page() {
  const sections: LegalSection[] = [
    {
      id: 'giris',
      heading: 'Giriş',
      paragraphs: [
        'Posemod, e-ticaret satıcıları için ürün görseli üretim platformudur. Yüklediğiniz ürün fotoğraflarından profesyonel ürün çekimleri üretiriz ve hizmeti kredili bir model üzerinden sunarız. Bu Gizlilik Politikası, platformu kullanırken kişisel verilerinizi ve çerezleri nasıl işlediğimizi açıklamak amacıyla hazırlanmıştır.',
        'İşbu politika kapsamında kişisel verilerinizin veri sorumlusu Senanur Aydın (şahıs işletmesi)\'dır. Verileriniz, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) ve ilgili mevzuata uygun olarak işlenir. Posemod\'u kullanarak bu politikada açıklanan uygulamaları okuduğunuzu ve anladığınızı kabul etmiş olursunuz.',
        'Kişisel verilerinizin işlenmesine ilişkin ayrıntılı aydınlatma için ayrıca KVKK Aydınlatma Metni\'ni incelemenizi öneririz. Bu politika zaman zaman güncellenebilir; güncel sürüm her zaman bu sayfada yayımlanır.',
      ],
    },
    {
      id: 'toplanan-veriler',
      heading: 'Topladığımız Bilgiler',
      paragraphs: [
        'Hizmeti sunabilmek için şu kategorilerde bilgi toplarız: • Hesap bilgileri: ad, e-posta adresi ve hashlenmiş (geri döndürülemez şekilde şifrelenmiş) parolanız. • İçerik verileri: platforma yüklediğiniz ürün fotoğrafları ve bunlardan üretilen görseller. • Ödeme ve fatura kayıtları: satın alım geçmişi, fatura bilgileri ve kredi işlemleri.',
        'Ayrıca teknik ve kullanım verilerini de toplarız: • IP adresiniz. • Cihaz, işletim sistemi ve tarayıcı bilgileriniz. • Platformdaki hareketlerinize ilişkin kullanım ve log kayıtları. • Çerezler ve benzer teknolojiler aracılığıyla elde edilen veriler.',
        'Kredi kartı ve benzeri ödeme aracı verileriniz Posemod tarafından saklanmaz; bu veriler doğrudan üçüncü taraf ödeme kuruluşu tarafından işlenir.',
      ],
    },
    {
      id: 'kullanim',
      heading: 'Bilgileri Nasıl Kullanıyoruz',
      paragraphs: [
        'Topladığımız bilgileri şu amaçlarla işleriz: • Hizmet sunumu: yüklediğiniz görsellerden profesyonel ürün çekimleri üretmek ve size sunmak. • Hesap yönetimi: hesabınızı oluşturmak, kimliğinizi doğrulamak ve kredi bakiyenizi takip etmek. • Ödeme: satın alımları gerçekleştirmek, faturalandırmak ve muhasebe kayıtlarını tutmak.',
        'Bunlara ek olarak bilgilerinizi; • Hizmet iyileştirme: platform performansını ölçmek ve kullanıcı deneyimini geliştirmek, • Güvenlik: dolandırıcılığı, kötüye kullanımı ve yetkisiz erişimi önlemek, • İletişim: hizmete ilişkin bildirimler, destek talepleri ve önemli duyurular için sizinle iletişim kurmak amacıyla kullanırız.',
        'Verileriniz yalnızca bu politikada belirtilen amaçlarla ve KVKK\'da öngörülen hukuki sebeplere dayanılarak işlenir.',
      ],
    },
    {
      id: 'cerezler',
      heading: 'Çerezler ve Benzer Teknolojiler',
      paragraphs: [
        'Platformumuzda çerezler ve benzeri teknolojiler kullanırız. Kullandığımız çerez türleri şunlardır: • Zorunlu çerezler: oturumunuzu ve kimlik doğrulamanızı yönetmek için gereklidir; bunlar olmadan platform çalışmaz. • Tercih çerezleri: dil seçiminiz gibi ayarlarınızı hatırlar. • Analitik çerezler: platformun nasıl kullanıldığını anlamamıza ve hizmeti iyileştirmemize yardımcı olur.',
        'Dil tercihiniz gibi bazı ayarlar, çerez yerine tarayıcınızın localStorage alanında (örneğin "ps_language" anahtarı) saklanır. Bu bilgi cihazınızda tutulur ve tercihlerinizin oturumlar arasında korunmasını sağlar.',
        'Çerezleri tarayıcınızın ayarları üzerinden yönetebilir, silebilir veya engelleyebilirsiniz. Ancak zorunlu çerezleri devre dışı bırakmanız durumunda platformun bazı özellikleri düzgün çalışmayabilir. Tarayıcıların çerez yönetimi bölümlerinden analitik ve tercih çerezlerini reddetmeyi seçebilirsiniz.',
      ],
    },
    {
      id: 'paylasim',
      heading: 'Bilgilerin Paylaşımı',
      paragraphs: [
        'Kişisel verilerinizi hiçbir zaman satmayız. Verilerinizi yalnızca hizmetin sunulması için gerekli olan hallerde ve aşağıdaki taraflarla paylaşırız: • Bulut altyapı sağlayıcıları: yüklenen ve üretilen görseller Google Cloud Storage üzerinde barındırılır. • Ödeme kuruluşu: ödemelerin gerçekleştirilmesi için üçüncü taraf ödeme kuruluşuyla gerekli işlem bilgileri paylaşılır.',
        'Ayrıca; yürürlükteki mevzuat gereği yetkili kamu kurum ve kuruluşlarından gelen yasal talepler doğrultusunda, hukuki yükümlülüklerimizi yerine getirmek amacıyla verilerinizi ilgili mercilerle paylaşabiliriz.',
        'Tüm paylaşımlar, ölçülülük ilkesine ve KVKK\'nın veri aktarımına ilişkin kurallarına uygun olarak gerçekleştirilir.',
      ],
    },
    {
      id: 'saklama-guvenlik',
      heading: 'Veri Saklama ve Güvenlik',
      paragraphs: [
        'Verilerinizin güvenliği için idari ve teknik tedbirler alırız: • Parolalarınız hashlenerek saklanır ve düz metin olarak hiçbir yerde tutulmaz. • Verilere erişim, yetki ve görev tanımına göre sınırlandırılmış erişim kontrolleriyle kısıtlanır. • Aktarım ve saklama süreçlerinde uygun güvenlik önlemleri uygulanır.',
        'Kişisel verilerinizi, işleme amacının gerektirdiği süre boyunca ve ilgili mevzuatta öngörülen yasal saklama süreleri kapsamında muhafaza ederiz. Örneğin ödeme ve fatura kayıtları, vergi ve ticaret mevzuatı gereği belirli süreler boyunca saklanır.',
        'Saklama süresi sona eren veya işleme amacı ortadan kalkan veriler, KVKK ve ilgili yönetmelik uyarınca silinir, yok edilir veya anonim hale getirilir (imha edilir).',
      ],
    },
    {
      id: 'haklar',
      heading: 'Haklarınız',
      paragraphs: [
        'KVKK\'nın 11. maddesi uyarınca; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse buna ilişkin bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, yurt içinde veya yurt dışında verilerin aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmiş verilerin düzeltilmesini isteme, verilerin silinmesini veya yok edilmesini talep etme ve işlemenin münhasıran otomatik sistemlerle analiz edilmesi sonucu aleyhinize bir sonucun ortaya çıkmasına itiraz etme haklarına sahipsiniz.',
        'Bu haklarınızın kapsamı, kullanım usulü ve başvuru yöntemlerine ilişkin ayrıntılı bilgi için KVKK Aydınlatma Metni\'ne başvurabilirsiniz. Taleplerinizi bu politikanın İletişim bölümünde belirtilen kanallar aracılığıyla bize iletebilirsiniz.',
      ],
    },
    {
      id: 'ucuncu-taraf',
      heading: 'Üçüncü Taraf Hizmetler',
      paragraphs: [
        'Hizmetimizi sunarken bazı üçüncü taraf hizmet sağlayıcılardan yararlanırız: • Google Cloud: yüklenen ve üretilen görsellerin barındırılması için bulut depolama altyapısı. • Üçüncü taraf ödeme kuruluşu: ödemelerin güvenli şekilde işlenmesi. • Analitik hizmetler: platform kullanımının ölçülmesi ve iyileştirilmesi.',
        'Bu sağlayıcılar, kendi gizlilik politikaları ve ilgili mevzuat çerçevesinde faaliyet gösterir. Yalnızca ilgili hizmetin sunulması için gerekli olan verilere erişebilirler ve verilerinizi bu amaçlarla sınırlı olarak işlerler.',
      ],
    },
    {
      id: 'cocuklar',
      heading: 'Çocukların Gizliliği',
      paragraphs: [
        'Posemod, işletmelere ve e-ticaret satıcılarına yönelik bir hizmettir ve 18 yaşın altındaki kişilere yönelik değildir. Bilerek 18 yaş altındaki kişilerden kişisel veri toplamayız.',
        'Bir çocuğa ait kişisel verinin rızası olmaksızın tarafımıza iletildiğini fark etmeniz durumunda İletişim bölümündeki kanallardan bize ulaşmanızı rica ederiz; söz konusu verileri gerekli değerlendirmenin ardından ilgili mevzuata uygun şekilde sileriz.',
      ],
    },
    {
      id: 'iletisim',
      heading: 'İletişim',
      paragraphs: [
        'Bu Gizlilik Politikası, kişisel verilerinizin işlenmesi veya haklarınızın kullanımı hakkında sorularınız için bizimle iletişime geçebilirsiniz.',
        'Veri sorumlusu: Senanur Aydın (şahıs işletmesi). E-posta: info@posemod.com. Adres: Ataköy 7-8-9-10. Kısım Mah. Çobançeşme E-5 Yan Yol Cad. A No: 22/1 İç Kapı No: 198 Bakırköy / İstanbul. Telefon: +90 530 724 08 34.',
      ],
    },
  ]

  return (
    <LegalPage
      title="Gizlilik Politikası"
      subtitle="Kişisel verilerinizi ve çerezleri nasıl işlediğimize dair politika."
      updated="18 Temmuz 2026"
      sections={sections}
    />
  )
}

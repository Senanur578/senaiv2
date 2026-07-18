import { LegalPage, LegalSection } from '@/components/legal/LegalPage'

export const metadata = { title: 'Kullanım Koşulları — Posemod' }

export default function Page() {
  const sections: LegalSection[] = [
    {
      id: 'taraflar',
      heading: 'Taraflar ve Tanımlar',
      paragraphs: [
        'İşbu Kullanım Koşulları ve Üyelik Sözleşmesi ("Sözleşme"), Senanur Aydın (şahıs işletmesi) ("Posemod", "Platform" veya "Şirket") ile Posemod platformuna üye olan veya platformu kullanan gerçek ya da tüzel kişi ("Kullanıcı" veya "Üye") arasında akdedilmiştir. Kullanıcı, platforma kayıt olarak veya hizmetleri kullanarak işbu Sözleşme hükümlerini okuduğunu, anladığını ve kabul ettiğini beyan eder.',
        'Bu Sözleşme kapsamında geçen tanımlar şunlardır:',
        '• "Platform": Posemod web sitesi ve bağlı tüm yazılım, arayüz ve hizmetler.',
        '• "Hizmet": Kullanıcının yüklediği ürün görselleri üzerinden profesyonel ürün çekimleri üretilmesi hizmeti.',
        '• "Kredi": Platform üzerinde görsel üretimi için kullanılan, satın alınabilir dijital kullanım birimi.',
        '• "İçerik": Kullanıcının platforma yüklediği görseller ile bu görsellerden üretilen çıktılar.',
      ],
    },
    {
      id: 'konu',
      heading: 'Sözleşmenin Konusu',
      paragraphs: [
        'İşbu Sözleşmenin konusu, Posemod tarafından sunulan görsel üretim hizmetlerinin kullanım şartlarının, tarafların hak ve yükümlülüklerinin belirlenmesidir.',
        'Posemod, e-ticaret satıcıları için tasarlanmış bir ürün görseli üretim platformudur. Kullanıcı, sahibi olduğu ürüne ait bir fotoğrafı platforma yükler; platform bu fotoğraftan manken, model, stüdyo ve çok kareli set gibi profesyonel çekim çıktıları üretir. Hizmet, kredili kullanım modeli ile sunulur.',
      ],
    },
    {
      id: 'uyelik',
      heading: 'Üyelik ve Hesap',
      paragraphs: [
        'Platformdan yararlanmak için Kullanıcının üyelik oluşturması gerekir. Kullanıcı, kayıt sırasında verdiği bilgilerin doğru, güncel ve eksiksiz olduğunu taahhüt eder. Bilgilerin değişmesi halinde Kullanıcı, hesabını güncellemekle yükümlüdür.',
        'Kullanıcı, hesap giriş bilgilerinin gizliliğinden ve güvenliğinden bizzat sorumludur. Hesap üzerinden gerçekleştirilen tüm işlemler Kullanıcıya ait sayılır. Hesabın yetkisiz kullanıldığının fark edilmesi halinde Kullanıcı, durumu derhal info@posemod.com adresi üzerinden Posemod\'a bildirmelidir.',
        'Her Kullanıcı kural olarak tek bir hesap açabilir. Posemod, aynı kişiye ait mükerrer hesapları veya kötüye kullanım amacıyla açıldığı tespit edilen hesapları askıya alma ya da kapatma hakkını saklı tutar.',
      ],
    },
    {
      id: 'hizmet',
      heading: 'Hizmetin Kapsamı',
      paragraphs: [
        'Posemod, Kullanıcının yüklediği ürün görsellerinden yapay zeka destekli üretim teknolojileri ile profesyonel ürün çekimleri oluşturur. Üretilen çıktılar manken, model, stüdyo veya çok kareli set formatlarında olabilir. Her üretim, kredili kullanım modeli çerçevesinde gerçekleştirilir ve tamamlanmadan önce ilgili işlemin kaç kredi harcayacağı Kullanıcıya gösterilir.',
        'Üretilen görseller otomatik süreçlerle oluşturulduğundan, çıktıların birebir belirli bir estetik beklentiyi karşılayacağı yönünde kesin bir sonuç garantisi verilmez. Posemod, hizmet kalitesini artırmak için makul çabayı gösterir; ancak üretim sonuçlarının Kullanıcının öznel beklentileriyle tam uyumu taahhüt edilmez.',
        'Posemod, hizmetin kapsamını, sunulan çekim formatlarını ve teknik özelliklerini önceden bildirimde bulunarak geliştirme, değiştirme veya sınırlandırma hakkını saklı tutar.',
      ],
    },
    {
      id: 'krediler',
      heading: 'Krediler ve Ödeme',
      paragraphs: [
        'Hizmetler, Kullanıcının önceden satın aldığı kredi paketleri ile kullanılır. Kullanıcı, dilediği kredi paketini platform üzerinden satın alabilir; her görsel üretimi, işlem türüne göre belirlenen miktarda krediyi bakiyeden düşer. Harcanacak kredi miktarı, üretim başlatılmadan önce Kullanıcıya açıkça bildirilir.',
        'Satın alınan kredilerin geçerlilik süresi, fiyatlandırması ve iadeye ilişkin koşullar; ödeme, cayma hakkı ve tüketici mevzuatı hükümleri ile birlikte Mesafeli Satış Sözleşmesi\'nde ayrıntılı olarak düzenlenmiştir. Kredi satın alımına ilişkin ödeme ve iade süreçlerinde Mesafeli Satış Sözleşmesi esas alınır.',
      ],
    },
    {
      id: 'kullanici-yukumlulukleri',
      heading: 'Kullanıcı Yükümlülükleri',
      paragraphs: [
        'Kullanıcı, platforma yüklediği tüm görsellerin ve içeriklerin haklarına sahip olduğunu veya bunları kullanma yetkisine sahip bulunduğunu taahhüt eder. Yüklenen içeriğe ilişkin telif, marka, tasarım ve sair fikri mülkiyet haklarından doğabilecek her türlü hukuki ve cezai sorumluluk münhasıran Kullanıcıya aittir.',
        'Kullanıcı, platformu kullanırken aşağıdaki fiillerden kaçınmakla yükümlüdür:',
        '• Telif hakkı, marka veya tasarım haklarını ihlal eden görseller yüklemek.',
        '• Başkasına ait marka, ürün veya görselleri izinsiz olarak kullanmak.',
        '• Yanıltıcı, hukuka aykırı, müstehcen, hakaret içeren veya üçüncü kişilerin haklarını ihlal eden içerik üretmek.',
        '• Platformun teknik altyapısına zarar verecek, güvenliğini tehlikeye atacak veya hizmeti kötüye kullanacak eylemlerde bulunmak.',
        'Bu yükümlülüklerin ihlali halinde doğacak zararlardan Kullanıcı sorumlu olup, Posemod bu nedenle uğrayacağı zararları Kullanıcıya rücu etme hakkını saklı tutar.',
      ],
    },
    {
      id: 'fikri-mulkiyet',
      heading: 'Fikri Mülkiyet',
      paragraphs: [
        'Platformun kendisine, yazılımına, arayüz tasarımına, logosuna, markasına ve içeriğine ilişkin tüm fikri ve sınai mülkiyet hakları Senanur Aydın (şahıs işletmesi) bünyesindeki Posemod\'a aittir. Kullanıcıya tanınan kullanım hakkı, platformun bu Sözleşme kapsamında amacına uygun kullanılmasından ibaret olup, hiçbir suretle mülkiyet devri anlamına gelmez.',
        'Kullanıcının platforma yüklediği görseller Kullanıcıya ait kalmaya devam eder; Posemod bu görseller üzerinde yalnızca hizmetin ifası için gerekli işleme yetkisine sahiptir. Kullanıcının yüklediği görsellerden üretilen çıktıların ticari kullanım hakkı Kullanıcıya aittir ve Kullanıcı, ürettiği görselleri kendi e-ticaret faaliyetlerinde serbestçe kullanabilir.',
      ],
    },
    {
      id: 'sorumluluk',
      heading: 'Sorumluluğun Sınırlandırılması',
      paragraphs: [
        'Hizmet, mevcut haliyle ve "olduğu gibi" sunulmaktadır. Posemod, platformun kesintisiz, hatasız veya her zaman erişilebilir olacağını ya da üretim sonuçlarının Kullanıcının belirli beklentilerini karşılayacağını garanti etmez. Planlı bakım, teknik arıza veya mücbir sebep hallerinde hizmete geçici erişim kesintileri yaşanabilir.',
        'Posemod, hizmetin kullanımından doğabilecek dolaylı, arızi veya sonuç niteliğindeki zararlardan (kâr kaybı, iş kaybı, veri kaybı vb.) sorumlu tutulamaz. Posemod\'un işbu Sözleşme kapsamındaki her türlü sorumluluğu, yürürlükteki mevzuatın izin verdiği azami ölçüde, Kullanıcının ilgili döneme ilişkin olarak Posemod\'a ödediği tutar ile sınırlıdır. Bu hüküm, tüketici mevzuatından doğan zorunlu hakları saklıdır.',
      ],
    },
    {
      id: 'fesih',
      heading: 'Askıya Alma ve Fesih',
      paragraphs: [
        'Kullanıcının işbu Sözleşme hükümlerini, kullanım kurallarını veya yürürlükteki mevzuatı ihlal etmesi halinde Posemod, önceden bildirimde bulunma yükümlülüğü olmaksızın, ihlalin niteliğine göre Kullanıcının hesabını geçici olarak askıya alabilir veya kalıcı olarak feshedebilir. Ağır ihlallerde hesap doğrudan kapatılabilir.',
        'Kullanıcı, dilediği zaman hesabını kapatarak üyeliğini sonlandırma hakkına sahiptir. Üyeliğin sona ermesi, tarafların o tarihe kadar doğmuş hak ve yükümlülüklerini ortadan kaldırmaz. Fesih halinde kullanılmamış kredilere ilişkin koşullar Mesafeli Satış Sözleşmesi hükümlerine tabidir.',
      ],
    },
    {
      id: 'degisiklik',
      heading: 'Koşullarda Değişiklik',
      paragraphs: [
        'Posemod, işbu Sözleşme hükümlerini, hizmet kapsamını ve kullanım kurallarını mevzuattaki değişiklikler veya hizmetin geliştirilmesi gibi nedenlerle güncelleme hakkını saklı tutar. Güncellenen koşullar, platform üzerinde yayımlandığı tarihte yürürlüğe girer.',
        'Önemli değişikliklerde Kullanıcı, platform üzerinden veya kayıtlı e-posta adresi aracılığıyla bilgilendirilir. Kullanıcının, değişikliklerin yürürlüğe girmesinden sonra platformu kullanmaya devam etmesi, güncel koşulları kabul ettiği anlamına gelir.',
      ],
    },
    {
      id: 'uygulanacak-hukuk',
      heading: 'Uygulanacak Hukuk ve Yetkili Mahkeme',
      paragraphs: [
        'İşbu Sözleşmenin yorumlanmasında ve uygulanmasında Türk hukuku geçerlidir. Sözleşmeden doğabilecek uyuşmazlıkların çözümünde Senanur Aydın (şahıs işletmesi) merkezinin bulunduğu yer mahkemeleri ve icra daireleri yetkilidir.',
        'Kullanıcının tüketici sıfatını haiz olması halinde, Ticaret Bakanlığı tarafından her yıl belirlenen parasal sınırlar dâhilinde Kullanıcının veya Posemod\'un yerleşim yerindeki tüketici hakem heyetleri ile tüketici mahkemeleri de yetkilidir.',
      ],
    },
    {
      id: 'iletisim',
      heading: 'İletişim',
      paragraphs: [
        'İşbu Sözleşmeye, hizmetlere veya hesabınıza ilişkin her türlü soru, talep ve bildiriminiz için Posemod ile aşağıdaki kanallardan iletişime geçebilirsiniz:',
        '• Unvan: Senanur Aydın (şahıs işletmesi)',
        '• Adres: Ataköy 7-8-9-10. Kısım Mah. Çobançeşme E-5 Yan Yol Cad. A No: 22/1 İç Kapı No: 198 Bakırköy / İstanbul',
        '• E-posta: info@posemod.com',
        '• Vergi Dairesi / No: Bakırköy V.D. – 1151269909',
      ],
    },
  ]

  return (
    <LegalPage
      title="Kullanım Koşulları ve Üyelik Sözleşmesi"
      subtitle="Posemod platformunu kullanımınıza ilişkin koşullar."
      updated="18 Temmuz 2026"
      sections={sections}
    />
  )
}

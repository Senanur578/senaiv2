# Posemod

Ürün çekim hizmeti. İki parçadan oluşur:

- **Kamu tanıtım sitesi** (`posemod.com` · Cloud Run `posemod-web`): hizmeti anlatır,
  ziyaretçi kısa **talep formu** doldurur veya **WhatsApp**'tan yazar. Üyelik,
  dosya yükleme, kredi/ödeme, kamuya açık stüdyo **YOK**.
- **Üretim aracı** (LOCAL_MODE): stüdyo arayüzü **iki MacBook'ta lokal** çalışır.
  Veri (**Neon**) ve görseller (**GCS**) **ortaktır** — biri üretir, diğeri Geçmiş'te
  görür. Fotoğraf alışverişi ve teslim WhatsApp'tan, manuel yürür.

> Auth/kredi/ödeme backend kodu **silinmedi**; kamuda erişilemez (bkz.
> `src/middleware.ts`), LOCAL_MODE'da açıktır. İleride SaaS'a dönüş kapısı açık.

---

## Mimari (özet)

| Konu | Kamu (posemod-web) | LOCAL_MODE (iki Mac) |
|---|---|---|
| Stüdyo sayfaları | Kapalı → anasayfaya redirect | Açık (e-ticaret, quick-set, geçmiş) |
| Auth | — (gerekmiyor) | Bypass: tek yerel kullanıcı otomatik giriş |
| Kredi | — | Bypass: düşüm loglanır, engellemez |
| Kuyruk | — | Cloud Tasks yerine **in-process** üretim |
| Depolama | — | **GCS** (ortak bucket'lar) — lokal disk YAZILMAZ |
| Veritabanı | Neon | Neon (aynı, ortak) |
| Günlük tavan | — | `DAILY_GENERATION_CAP` (iki cihaz TOPLAMI, DB'de) |

LOCAL_MODE bayrağı `LOCAL_MODE=true` (+ istemci için `NEXT_PUBLIC_LOCAL_MODE=true`).
`npm run local` bu bayrakları otomatik açar.

---

## İki Mac Kurulumu

Her iki MacBook'ta bir kez:

### 1. Gereksinimler
- **Node.js 20+** ve npm
- **Google Cloud CLI** (`gcloud`) — https://cloud.google.com/sdk/docs/install

### 2. Google kimlik (ADC)
Vertex AI (görsel üretimi) ve GCS (ortak depolama) uygulama-varsayılan kimlikle
(ADC) çalışır. Her Mac'te bir kez:

```bash
gcloud auth login                       # tarayıcıda Google hesabı
gcloud auth application-default login   # ADC — uygulama bu kimliği kullanır
```

### 3. Kod ve bağımlılıklar
```bash
git clone https://github.com/Senanur578/senaiv2.git
cd senaiv2
npm install
```

### 4. .env.local
`.env.local.example` dosyasını `.env.local` olarak kopyalayın ve doldurun:

```bash
cp .env.local.example .env.local
```

`DATABASE_URL` (ortak Neon) değerini Secret Manager'dan alın:

```bash
gcloud secrets versions access latest --secret=posemod-database-url --project=marjinx-sena
```

Diğer değerler (`GOOGLE_PROJECT_ID=pixmarj`, GCS bucket adları) şablonda hazır.
`.env.local` **git'e girmez** — her Mac'te ayrı oluşturulur.

### 5. Çalıştırma
```bash
npm run local
```

Tek komut: web + in-process üretim aynı process'te. `http://localhost:3000`.
İki Mac'i aynı anda çalıştırabilirsiniz — aynı işi iki kez üretmez (idempotent
claim), Geçmiş iki cihazda da ortaktır.

> Not: iki Mac'i **farklı port**ta açmak için: `PORT=3001 npm run local`.

---

## Gerekli IAM rolleri

Her iki Mac'in Google hesabına (ADC ile giriş yapılan hesap) aşağıdaki roller
verilmelidir. Hem **Vertex** hem **GCS** aynı projede (`marjinx-sena`):

| Kaynak | Proje | Rol |
|---|---|---|
| Vertex AI (görsel üretimi) | `marjinx-sena` | `roles/aiplatform.user` |
| GCS bucket'ları (`posemod-assets`, `posemod-previews`, `posemod-finals`) | `marjinx-sena` | `roles/storage.objectAdmin` |

Örnek (her Mac'in Google hesabı için):
```bash
gcloud projects add-iam-policy-binding marjinx-sena \
  --member="user:KISI@gmail.com" --role="roles/aiplatform.user"
gcloud projects add-iam-policy-binding marjinx-sena \
  --member="user:KISI@gmail.com" --role="roles/storage.objectAdmin"
```

> Neon bağlantısı IAM değil, `DATABASE_URL` ile olur (Secret Manager'dan).
> İmzalı GCS URL'si üretmek kullanıcı kimliğiyle mümkün olmadığından, LOCAL_MODE'da
> görseller uygulama üzerinden proxy edilir (`/api/local/image`) — ek rol gerekmez.

---

## Güncelleme / Senkron düzeni (iki Mac + GitHub)

- **Geliştirme tek Mac'ten yapılır.** Her görev sonunda:
  ```bash
  git add -A && git commit -m "..." && git push
  ```
- **Kullanmaya başlamadan önce** her iki Mac'te:
  ```bash
  git pull
  ```
- `npm run local` başlarken `origin/main` ile aranızda fark varsa terminale
  **"Yeni sürüm var: git pull önerilir"** uyarısı yazılır (engellemez, bilgilendirir).

---

## Talep görünümü — `/talepler` (yalnız LOCAL_MODE)

`http://localhost:3000/talepler` — kamu sitesindeki `/iletisim` formundan gelen
tüm çekim talepleri (tarih, ad, telefon, e-posta, firma, kategori, mesaj). Kayıtlar
ortak Neon'da olduğundan iki Mac'te de aynı görünür. Her talebi **okundu/okunmadı**
işaretleyebilir, telefondan doğrudan **WhatsApp**'a geçebilirsiniz. Kamu
dağıtımında bu sayfa anasayfaya yönlendirilir.

---

## Kamu sitesi (posemod-web)

- Anasayfa, `/iletisim` (talep formu → Neon `ContactRequest` + Resend bildirimi),
  `/hakkimizda`, `/legal/*`.
- Korumalı uygulama route'ları (`/login`, `/dashboard`, `/studio/*`, `/pricing`,
  `/history`, `/mannequins`, `/settings`, `/payment/*`, `/talepler`) anasayfaya
  yönlenir (`src/middleware.ts`).
- WhatsApp: `+90 530 724 08 34`.

Deploy runbook için `DEPLOY-WORKER.md` ve `cloudbuild.web.yaml`.

---

## Sorun giderme

- **Görseller görünmüyor / GCS hatası:** `gcloud auth application-default login`
  yapıldı mı? Hesabın bucket rolleri var mı (yukarı)?
- **Üretim başlamıyor:** `.env.local`'da `GOOGLE_PROJECT_ID` ve bucket adları dolu mu?
  Terminalde `[LOCAL_MODE] iş ...` loglarına bakın.
- **DB hatası:** `DATABASE_URL` Neon değeri doğru mu? `npx prisma db push` ile şema
  senkron mu?
- **Talepler boş:** Kamu sitesinden bir form gönderin; `/talepler`'i yenileyin.

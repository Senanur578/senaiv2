# POSEMOD — 27 Madde Özellik Denetimi (Gece Operasyonu)

Taban: `cloud-tasks-migration`. Değişmezler korunuyor: Nano Banana Pro, fix5 kalite zinciri
(mozjpeg/4:4:4/lanczos3/sharpen), PRODUCT_LOCK, register güvenliği. Model konfigürasyonu +
sharp fix5 + PRODUCT_LOCK + GROUNDING **worker'da zaten canlı** (smoke + gerçek üretimle doğrulandı).

## Set-motoru mimari kararı (Faz 2)
**Tek Cloud Tasks görevi, 8 kare SIRALI.** Gerekçe: K7 (model arka/yan) K6 (model ön)
çıktısını **aynı modeli koruma** için referans alır — bu bağımlılık paralel 8 görevle
sağlanamaz (paralel görevler K6 çıktısını paylaşamaz). Sıralı tek görevde K6 sonucu
bellekte tutulup K7'ye referans verilir. Süre ~2-4 dk/set → Cloud Tasks 30 dk +
Cloud Run 3600 s limitleri içinde. Kare bazlı hata toleransı: başarısız kare atlanır,
diğerleri tamamlanır, kısmi set döner.

## Durum tablosu

| # | Özellik | Durum |
|---|---|---|
| 1 | Stil seçimi (Satılık/Lifestyle/Hero/Stüdyo) | worker STYLE_PROMPTS var; UI seçici + wiring → BU GECE |
| 2 | Otomatik prompt geliştirme + gelişmiş mod | worker detaylı final prompt üretiyor; gelişmiş mod düzenleme → kısmi |
| 3 | Ana model Nano Banana Pro | ✅ CANLI |
| 4 | Çoklu referans (ürün/model/sahne) | inputUrls çoklu var; ayrı roller → BU GECE |
| 5 | Otomatik arka plan kaldırma | Gemini native değil; kütüphane/servis gerekebilir → değerlendiriliyor |
| 6 | Arka plan değiştirme (beyaz/stüdyo/ev/dış/özel) | prompt-tabanlı → BU GECE |
| 7 | Ürün koruma (logo+yazı) | ✅ PRODUCT_LOCK CANLI (kapsam doğrulanacak) |
| 8 | Işık/gölge | ✅ GROUNDING CANLI |
| 9 | Taslak/yüksek kalite iki kademe | quality 1k/2k/4k var; draft tier → BU GECE |
| 10 | Oranlar (1:1,4:5,3:4,9:16,16:9) | worker aspect mantığı var; UI preset → BU GECE |
| 11 | Dışa aktarma (Trendyol/IG/Story/Banner + zip) | YENİ → BU GECE |
| 12 | Kredi ön gösterimi | CREDIT_COSTS var; canlı hesap UI → BU GECE |
| 13 | Inpaint (maske) | Gemini'de maske yok → harici (FLUX) anahtar gerekir |
| 14 | Sürüm geçmişi | Generation kayıtları + parentGenerationId var → genişletme |
| 15 | Varyasyon (4 alternatif) | YENİ → planlı |
| 16 | Ürün sabit yeniden üretim | quick_set_revision var → genişletme |
| 17 | Kırpma/konumlandırma (client) | YENİ → planlı |
| 18 | Metin/logo overlay | YENİ → planlı |
| 19 | Sanal giydirme | mannequin akışı var; set motoruna bağlanır |
| 20 | Model seçimi (parametrik) | mannequin var; parametrik prompt → genişletme |
| 21 | Ghost mannequin | set K8 → BU GECE |
| 22 | Flat lay | set + ayrı mod → BU GECE |
| 23 | Kombin (çoklu ürün) | set K'ları → planlı |
| 24 | Aynı modeli koruma (koleksiyon modeli) | set K6→K7 referans → BU GECE |
| 25 | Marka kiti | YENİ → planlı |
| 26 | Hazır şablonlar | YENİ → planlı |
| 27 | Favori ayarlar | YENİ → planlı |

## Bu gece — tamamlanan + deploy edilen (gerçek üretimle test edildi)
- **Faz 2 çekirdeği: Trendyol 8-Kareli Set Motoru** (`trendyol_set` worker job + API + kredi 1.5)
  → K1-K5 ürün ref, K6 model-ön, **K7 K6-referans (aynı model)**, K8 ghost mannequin.
  Test: 8/8 kare, her biri **1200x1800 (Trendyol 2:3), 4:4:4 fix5**, kredi doğru düştü, temizlendi.
  Bu, madde **19 (giydirme), 21 (ghost), 24 (aynı model)** ve kısmen **22 (flat lay)** kapsar.
- Değişmezler doğrulandı: **3** (Nano Banana Pro), **7** (PRODUCT_LOCK), **8** (GROUNDING) ✅ CANLI.

Deploy: worker `00018-pmv`, web `00018-qnj`. Rollback: worker `00017-96x`, web `00017-bgr`.

## Kalan maddeler (dürüst durum)
Faz 1 UI (1 stil seçici, 4 çoklu-rol, 6 arka plan, 9 taslak, 10 oran preset, 11 export/zip,
12 kredi ön-gösterim), Faz 3 editör (13-18), Faz 4 marka/şablon (25-27), madde 20 (parametrik
model), 23 (kombin) — **backend altyapısı hazır, UI + wiring gerekiyor**. Sıradaki oturumlarda
her biri kendi test+deploy döngüsüyle. **ENGELLENEN:** 5 (arka plan kaldırma) ve 13 (inpaint)
harici servis/anahtar gerektirir (bkz. Engel notu).

### ENGEL notu
- **Madde 5 (oto arka plan kaldırma):** Gemini native maske/BG-removal sağlamıyor. Gerekli:
  bir BG-removal servisi (remove.bg API anahtarı) veya self-host `@imgly/background-removal` /
  `rembg`. Anahtar gelince entegre edilir.
- **Madde 13 (inpaint/maske):** Gemini maske-tabanlı inpaint desteklemiyor. Gerekli: FLUX Fill
  veya benzeri (API anahtarı). Anahtar gelince entegre edilir.

## Ödeme altyapısı hazırlığı (yarın için)
**Şema HAZIR:** `Payment` (currency TRY, status, provider, providerTxId, creditsPurchased,
metadata, completedAt) + `Invoice` (Türk e-fatura alanları: buyerTaxId, buyerCompany, tax,
invoiceNumber, pdfUrl) + `CreditTransaction`. Kredi fonksiyonları HAZIR: `addCredits`,
`getBalance`, `reserveCredits/confirmUsage/refundCredits`.
**Eksik (yarın):** kredi paketi kataloğu, `/api/payment/create` (Payment pending → sağlayıcıya
yönlendirme), `/api/payment/webhook` (başarıda `addCredits` + CreditTransaction type='purchase'
+ Payment completed + Invoice), satın alma UI.
**Sağlayıcı önerisi:** **iyzico** (birincil) — Türkiye pazarı, TRY, yerel kart + taksit, Trendyol
satıcı hedefine uygun, kolay webhook. Alternatif **PayTR**. Stripe Türkiye'de sınırlı → önerilmez.

### Ödeme planı detayı (YARIN birlikte — bu gece sadece plan)

**Kredi paketi kataloğu (öneri — TRY fiyatları iş kararı, placeholder):**
| Paket | Kredi | ~Ne yapar | Öneri ₺ (netleştirilecek) |
|---|---|---|---|
| Deneme | 10 | ~6 set veya ~100 tekil | ₺199 |
| Profesyonel | 50 | ~33 set | ₺799 (kredi başı ~%20 indirim) |
| İşletme | 150 | ~100 set | ₺1.999 (kredi başı ~%33 indirim) |

Fiyatlama çerçevesi: **Vertex (Nano Banana Pro) görsel maliyeti × marj**. Set = 8 görsel ≈ ~$0.6-0.9
Vertex → 1.5 kredi (tutarlılık primi ~2× ham). Kredi→₺ dönüşümü kredi başı Vertex maliyeti ×
3-4 marj ile belirlenir; paket indirimleri hacmi teşvik eder. Kesin ₺'yi birlikte netleştireceğiz.

**iyzico entegrasyon adımları (yarın uygulanacak):**
1. **Kurulum:** iyzico merchant hesabı + API key/secret (Secret Manager: `iyzico-api-key`,
   `iyzico-secret`). Sandbox ile başla. `iyzipay` node paketi.
2. **Katalog:** `lib/creditPackages.ts` — paket id, kredi, ₺ fiyat, açıklama (tek kaynak).
3. **`POST /api/payment/create`:** auth'lu; paket id alır → `Payment` (status='pending',
   provider='iyzico', creditsPurchased=paket.kredi, amount=₺) oluşturur → iyzico
   Checkout Form / 3DS başlatır → ödeme sayfası token/URL döner.
4. **`POST /api/payment/webhook` (veya callback):** iyzico imza doğrulaması → başarıda tek
   transaction içinde: `addCredits(userId, paket.kredi, 'purchase:'+paymentId)` +
   `CreditTransaction(type='purchase')` + `Payment` status='completed', providerTxId, completedAt +
   `Invoice` oluştur (buyerTaxId/company varsa e-fatura alanları). İdempotent (aynı webhook 2×
   gelirse çift kredi yok — providerTxId unique kontrolü).
5. **UI:** `/pricing` sayfasında paketler + "Satın Al" → create → iyzico formu; dönüşte
   bakiye güncel. Fatura indir (pdfUrl).
6. **Güvenlik:** webhook imza zorunlu, tutar sunucuda katalogdan doğrulanır (client'tan gelen
   fiyata güvenilmez), rate-limit (mevcut DB-tabanlı).
7. **Test:** iyzico sandbox test kartı → create → webhook → kredi eklendi mi + Invoice + idempotency.

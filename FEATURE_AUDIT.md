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

(Bu tablo her faz sonunda güncellenir.)

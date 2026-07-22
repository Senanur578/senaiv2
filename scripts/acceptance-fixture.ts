/**
 * KABUL KAPISI test fixture'ı — elde ürün fotoğrafı bulunmayan kategoriler için
 * referans görsel üretir (yalnızca test amaçlı; ürün akışının parçası DEĞİL).
 *
 * Kullanım: npx ts-node --project tsconfig.worker.json scripts/acceptance-fixture.ts
 */
import 'dotenv/config'
import path from 'path'
import fs from 'fs/promises'
import sharp from 'sharp'
import { generateWithNanaBanana } from '../src/lib/nanoBanana'

const OUT_DIR = path.join(process.cwd(), 'public', '.uploads-dev', 'fixtures')

const FIXTURES: { name: string; prompt: string }[] = [
  {
    name: 'canta-ref.jpg',
    prompt:
      'A single plain product photograph of one cognac-brown pebbled leather shoulder bag: '
      + 'structured trapeze shape, gold-tone rectangular twist clasp on the front flap, one adjustable '
      + 'shoulder strap, gold feet on the base, contrast tan stitching along the edges. '
      + 'Photographed straight from the front on a plain light grey studio background, soft even lighting, '
      + 'the whole bag inside the frame. Ordinary catalogue reference photo, no text, no watermark, no logo.',
  },
]

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true })
  for (const f of FIXTURES) {
    const { buffer } = await generateWithNanaBanana({
      prompt: f.prompt, aspectRatio: '3:4', imageSize: '1K', temperature: 0.6,
    })
    const jpeg = await sharp(buffer).jpeg({ quality: 92 }).toBuffer()
    const out = path.join(OUT_DIR, f.name)
    await fs.writeFile(out, jpeg)
    console.log(`✓ ${out} (${Math.round(jpeg.length / 1024)} KB)`)
  }
}

main().catch((err) => { console.error(err); process.exit(1) })

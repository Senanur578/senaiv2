#!/usr/bin/env node
// TEST HESAPLARI için kredi bakiyesi ayarlar. Üretim verisi DEĞİL — yalnızca
// ekibin uçtan uca akışı denemesi içindir (ödeme akışı PAYMENTS_ENABLED=false).
//
// Kullanım:
//   DATABASE_URL="..." node scripts/set-test-credits.cjs [--amount 100] [email ...]
//
// E-posta verilmezse aşağıdaki test hesapları kullanılır.
const { PrismaClient } = require('@prisma/client')
const { PrismaPg } = require('@prisma/adapter-pg')

const DEFAULT_TEST_EMAILS = ['tekinresul1@gmail.com', 'senanurraydiin@gmail.com']

async function main() {
  const argv = process.argv.slice(2)
  let amount = 100
  const emails = []
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--amount') { amount = Number(argv[++i]); continue }
    emails.push(argv[i])
  }
  const targets = emails.length ? emails : DEFAULT_TEST_EMAILS
  if (!Number.isFinite(amount) || amount < 0) throw new Error(`Geçersiz --amount: ${amount}`)

  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL tanımlı değil')
  // src/lib/prisma.ts ile aynı kurulum (Prisma 7 adapter zorunlu).
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })
  try {
    for (const email of targets) {
      const user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, credits: true, pendingCredits: true },
      })
      if (!user) { console.log(`- ${email}: kullanıcı bulunamadı, atlandı`); continue }
      // pendingCredits de sıfırlanır: başarısız kuyruk teslimlerinden asılı kalan
      // rezervasyonlar burada temizlenir (bkz. api/generate iade düzeltmesi).
      const updated = await prisma.user.update({
        where: { id: user.id },
        data: { credits: amount, pendingCredits: 0 },
        select: { credits: true, pendingCredits: true },
      })
      console.log(`- ${email}: ${user.credits} → ${updated.credits} kredi (asılı kalan ${user.pendingCredits} → 0)`)
    }
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1) })

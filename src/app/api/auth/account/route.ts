import { NextRequest } from 'next/server'
import { getServerSession } from '@/lib/auth'

// Ayarlar "Bağlı hesaplar": şifre tanımlı mı, Google bağlı mı.
export async function GET(request: NextRequest) {
  const user = await getServerSession(request)
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  return Response.json({
    email: user.email,
    name: user.name,
    hasPassword: !!user.passwordHash,
    googleLinked: !!user.googleId,
  })
}

import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getServerSession, hashPassword, verifyPassword } from '@/lib/auth'

// Şifre belirle/değiştir. Şifresiz (OTP/Google) kullanıcı ilk kez belirler; şifreli kullanıcı
// mevcut şifresini doğrulayarak değiştirir. Oturum mekanizması değişmez.
export async function POST(request: NextRequest) {
  const user = await getServerSession(request)
  if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 })
  try {
    const { currentPassword, newPassword } = await request.json() as { currentPassword?: string; newPassword?: string }
    if (!newPassword || newPassword.length < 8) {
      return Response.json({ error: 'Şifre en az 8 karakter olmalıdır' }, { status: 400 })
    }
    // Mevcut şifre varsa değiştirmek için doğrulama iste.
    if (user.passwordHash) {
      if (!currentPassword || !(await verifyPassword(currentPassword, user.passwordHash))) {
        return Response.json({ error: 'Mevcut şifre hatalı' }, { status: 400 })
      }
    }
    const passwordHash = await hashPassword(newPassword)
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } })
    return Response.json({ ok: true, hasPassword: true })
  } catch {
    return Response.json({ error: 'Şifre güncellenemedi' }, { status: 500 })
  }
}

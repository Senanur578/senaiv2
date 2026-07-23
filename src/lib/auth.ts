import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { prisma } from './prisma'
import type { User } from '@prisma/client'
import { isDatabaseUnavailable } from './database'
import { ensureDevUser } from './devStore'
import { isLocalMode, ensureLocalUser } from './localMode'

const JWT_SECRET = process.env.JWT_SECRET!

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export function signToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' })
}

export function verifyToken(token: string): { userId: string } | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string }
    return decoded
  } catch {
    return null
  }
}

export async function getServerSession(request: Request): Promise<User | null> {
  // LOCAL_MODE: kimlik doğrulama bypass — ortak Neon'daki tek yerel kullanıcı.
  if (isLocalMode()) {
    return ensureLocalUser()
  }

  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) return null

  const token = authHeader.slice(7)
  const payload = verifyToken(token)
  if (!payload) return null

  try {
    const user = await prisma.user.findUnique({ where: { id: payload.userId } })
    return user
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return ensureDevUser(payload.userId)
    }
    throw error
  }
}

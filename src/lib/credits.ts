import { prisma } from './prisma'
import { isDatabaseUnavailable } from './database'
import { ensureDevUser, updateDevUser } from './devStore'
import { isLocalMode, localLog } from './localMode'

// Re-export so callers can import from here
export class InsufficientCreditsError extends Error {
  statusCode: number
  code: string
  constructor(message = 'Yetersiz kredi') {
    super(message)
    this.statusCode = 402
    this.code = 'INSUFFICIENT_CREDITS'
    this.name = 'InsufficientCreditsError'
  }
}

export const CREDIT_COSTS: Record<string, number> = {
  quick_set: 0.1,
  quick_set_2k: 0.3,
  quick_set_4k: 0.5,
  quick_set_revision: 0.1,
  quick_set_revision_2k: 0.3,
  quick_set_revision_4k: 0.5,
  mannequin_set: 2.0,
  trendyol_set: 1.2,
  ecommerce: 1.0,
  quality_2k: 0.3,
  quality_4k: 0.7,
}

export async function getBalance(userId: string): Promise<number> {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { credits: true } })
    return user?.credits ?? 0
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      const devUser = await ensureDevUser(userId)
      return devUser.credits
    }
    throw error
  }
}

export async function getTransactionHistory(userId: string, page = 1, limit = 20) {
  const skip = (page - 1) * limit
  try {
    const [transactions, total] = await prisma.$transaction([
      prisma.creditTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: { id: true, amount: true, type: true, reference: true, createdAt: true },
      }),
      prisma.creditTransaction.count({ where: { userId } }),
    ])
    return { transactions, total }
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return { transactions: [], total: 0 }
    }
    throw error
  }
}

export async function reserveCredits(userId: string, amount: number): Promise<boolean> {
  // LOCAL_MODE: kredi bypass — düşüm loglanır ama engellemez.
  if (isLocalMode()) {
    localLog(`kredi rezervasyonu (bypass): userId=${userId} amount=${amount}`)
    return true
  }
  try {
    await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } })
      if (!user || user.credits < amount) {
        throw new InsufficientCreditsError()
      }
      await tx.user.update({
        where: { id: userId },
        data: {
          credits: { decrement: amount },
          pendingCredits: { increment: amount },
        },
      })
    })
    return true
  } catch (error) {
    if (error instanceof InsufficientCreditsError) return false
    if (isDatabaseUnavailable(error)) {
      const user = await ensureDevUser(userId)
      if (user.credits < amount) return false

      await updateDevUser(userId, (current) => ({
        ...current,
        credits: current.credits - amount,
        pendingCredits: current.pendingCredits + amount,
      }))
      return true
    }
    return false
  }
}

export async function confirmUsage(
  userId: string,
  amount: number,
  generationId: string
): Promise<void> {
  if (isLocalMode()) {
    localLog(`kredi kullanımı (bypass): userId=${userId} amount=${amount} gen=${generationId}`)
    return
  }
  try {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: { pendingCredits: { decrement: amount } },
      }),
      prisma.creditTransaction.create({
        data: { userId, amount: -amount, type: 'usage', reference: generationId },
      }),
    ])
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      await updateDevUser(userId, (current) => ({
        ...current,
        pendingCredits: Math.max(0, current.pendingCredits - amount),
      }))
      return
    }
    throw error
  }
}

export async function refundCredits(
  userId: string,
  amount: number,
  ref: string
): Promise<void> {
  if (isLocalMode()) {
    localLog(`kredi iadesi (bypass): userId=${userId} amount=${amount} ref=${ref}`)
    return
  }
  try {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          credits: { increment: amount },
          pendingCredits: { decrement: amount },
        },
      }),
      prisma.creditTransaction.create({
        data: { userId, amount, type: 'refund', reference: ref },
      }),
    ])
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      await updateDevUser(userId, (current) => ({
        ...current,
        credits: current.credits + amount,
        pendingCredits: Math.max(0, current.pendingCredits - amount),
      }))
      return
    }
    throw error
  }
}

/** Add credits to a user (admin operation) */
export async function addCredits(userId: string, amount: number, reason: string): Promise<void> {
  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { credits: { increment: amount } },
    }),
    prisma.creditTransaction.create({
      data: { userId, amount, type: 'admin_adjustment', reference: reason },
    }),
  ])
}

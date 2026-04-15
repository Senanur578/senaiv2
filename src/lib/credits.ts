import { prisma } from "./prisma";

export const CREDIT_COSTS: Record<string, number> = {
  quick_set: 0.5,
  mannequin_set: 2.0,
  remove_bg: 0.2,
  ecommerce: 1.0,
  quality_2k: 0.3,
  quality_4k: 0.7,
};

export async function reserveCredits(userId: string, amount: number): Promise<boolean> {
  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      if (!user || user.credits < amount) {
        return false;
      }

      await tx.user.update({
        where: { id: userId },
        data: {
          credits: { decrement: amount },
          pendingCredits: { increment: amount },
        },
      });

      return true;
    });
  } catch (error) {
    console.error("Reserve Credits Error:", error);
    return false;
  }
}

export async function confirmUsage(userId: string, amount: number, generationId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        pendingCredits: { decrement: amount },
      },
    });

    await tx.creditTransaction.create({
      data: {
        userId,
        amount: -amount,
        type: "usage",
        reference: generationId,
      },
    });
  });
}

export async function refundCredits(userId: string, amount: number, ref: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        credits: { increment: amount },
        pendingCredits: { decrement: amount },
      },
    });
    
    await tx.creditTransaction.create({
      data: {
        userId,
        amount: amount,
        type: "refund",
        reference: ref,
      },
    });
  });
}

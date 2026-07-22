import { randomUUID } from 'crypto';
import { prisma } from './prisma';
import { isDatabaseUnavailable } from './database';

interface CreateNotificationParams {
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: any;
}

/**
 * Create an in-app notification for a user.
 * Fire-and-forget — errors are swallowed.
 */
export async function createNotification(params: CreateNotificationParams): Promise<void> {
  try {
    await prisma.notification.create({
      data: {
        // Notification.id şemada @default'suz — id verilmezse create "Argument `id` is missing"
        // ile düşer ve bildirim sessizce hiç oluşmaz (hata burada yutuluyor).
        id: randomUUID(),
        userId: params.userId,
        type: params.type,
        title: params.title,
        message: params.message,
        data: params.data !== undefined ? params.data : undefined,
      } as any,
    });
  }
  catch (error) {
    if (!isDatabaseUnavailable(error)) {
      console.warn('[notifications] Failed to create notification:', (error as Error).message);
    }
  }
}
/**
 * Mark a single notification as read.
 */
export async function markAsRead(notificationId: string): Promise<void> {
  await prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true, readAt: new Date() },
  });
}
/**
 * Mark all notifications for a user as read.
 */
export async function markAllAsRead(userId: string): Promise<number> {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });
  return result.count;
}
/**
 * Get unread notification count for a user.
 */
export async function getUnreadCount(userId: string): Promise<number> {
  try {
    return await prisma.notification.count({
      where: { userId, isRead: false },
    });
  }
  catch (error) {
    if (isDatabaseUnavailable(error))
      return 0;
    throw error;
  }
}
/**
 * List notifications for a user with pagination.
 */
export async function listNotifications(userId: string, page = 1, limit = 20, unreadOnly = false) {
  const skip = (page - 1) * limit;
  const where = { userId, ...(unreadOnly ? { isRead: false } : {}) };
  const [notifications, total] = await prisma.$transaction([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.notification.count({ where }),
  ]);
  return { notifications, total };
}
/** Common notification types */
export const NotifTypes = {
  WELCOME: 'welcome',
  GENERATION_COMPLETE: 'generation_complete',
  GENERATION_FAILED: 'generation_failed',
  CREDIT_LOW: 'credit_low',
  CREDIT_ADDED: 'credit_added',
  PAYMENT_SUCCESS: 'payment_success',
  PAYMENT_FAILED: 'payment_failed',
  SYSTEM: 'system',
};

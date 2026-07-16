import { prisma } from './prisma';
import { isDatabaseUnavailable } from './database';

interface LogActivityParams {
  userId?: string | null;
  action: string;
  entity?: string | null;
  entityId?: string | null;
  details?: any;
  request?: Request;
}

/**
 * Log a user activity to the database.
 * Fire-and-forget — errors are swallowed so callers are never blocked.
 */
export async function logActivity(params: LogActivityParams): Promise<void> {
  try {
    const { userId, action, entity, entityId, details, request } = params;
    let ipAddress: string | undefined;
    let userAgent: string | undefined;
    if (request) {
      ipAddress =
        request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
          request.headers.get('x-real-ip') ||
          undefined;
      userAgent = request.headers.get('user-agent') || undefined;
    }
    await prisma.activityLog.create({
      data: {
        userId: userId ?? undefined,
        action,
        entity: entity ?? undefined,
        entityId: entityId ?? undefined,
        details: details !== undefined ? details : undefined,
        ipAddress,
        userAgent,
      } as any,
    });
  }
  catch (error) {
    // Silently ignore DB errors — activity logging should never break the main flow
    if (!isDatabaseUnavailable(error)) {
      console.warn('[activity] Failed to log activity:', (error as Error).message);
    }
  }
}

/** Common action constants */
export const Actions = {
  // Auth
  LOGIN: 'login',
  LOGIN_FAILED: 'login_failed',
  LOGOUT: 'logout',
  REGISTER: 'register',
  PASSWORD_CHANGE: 'password_change',
  // Generation
  GENERATE_START: 'generate_start',
  GENERATE_COMPLETE: 'generate_complete',
  GENERATE_FAILED: 'generate_failed',
  // Credits
  CREDIT_PURCHASE: 'credit_purchase',
  CREDIT_USAGE: 'credit_usage',
  CREDIT_REFUND: 'credit_refund',
  CREDIT_ADMIN_ADJUST: 'credit_admin_adjust',
  // User
  PROFILE_UPDATE: 'profile_update',
  SETTINGS_UPDATE: 'settings_update',
  // Downloads
  DOWNLOAD: 'download',
  // Payment
  PAYMENT_INITIATED: 'payment_initiated',
  PAYMENT_COMPLETED: 'payment_completed',
  PAYMENT_FAILED: 'payment_failed',
  PAYMENT_REFUNDED: 'payment_refunded',
  // Admin
  ADMIN_USER_UPDATE: 'admin_user_update',
  ADMIN_CREDIT_ADJUST: 'admin_credit_adjust',
  // Mannequin
  MANNEQUIN_CREATE: 'mannequin_create',
  MANNEQUIN_DELETE: 'mannequin_delete',
};

import { prisma } from './prisma';
import { isDatabaseUnavailable } from './database';

interface CreateSessionParams {
  userId: string;
  token: string;
  request: Request;
  expiresInDays?: number;
}

/**
 * Parse user-agent string into device/browser/os.
 * Lightweight — no external ua-parser dependency.
 */
function parseUserAgent(ua: string) {
  let device = 'desktop';
  let browser = 'Unknown';
  let os = 'Unknown';
  // Device
  if (/mobile|android|iphone|ipod/i.test(ua))
    device = 'mobile';
  else if (/ipad|tablet/i.test(ua))
    device = 'tablet';
  // Browser
  if (/edg\//i.test(ua))
    browser = 'Edge';
  else if (/opr|opera/i.test(ua))
    browser = 'Opera';
  else if (/chrome|crios/i.test(ua))
    browser = 'Chrome';
  else if (/firefox|fxios/i.test(ua))
    browser = 'Firefox';
  else if (/safari/i.test(ua) && !/chrome/i.test(ua))
    browser = 'Safari';
  // OS
  if (/windows/i.test(ua))
    os = 'Windows';
  else if (/macintosh|mac os/i.test(ua))
    os = 'macOS';
  else if (/linux/i.test(ua) && !/android/i.test(ua))
    os = 'Linux';
  else if (/android/i.test(ua))
    os = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua))
    os = 'iOS';
  return { device, browser, os };
}
/**
 * Extract IP address from request headers.
 */
function getIpFromRequest(request: Request): string | undefined {
  return (request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    undefined);
}
/**
 * Create a new session record when a user logs in.
 */
export async function createSession(params: CreateSessionParams): Promise<void> {
  try {
    const { userId, token, request, expiresInDays = 7 } = params;
    const userAgent = request.headers.get('user-agent') || '';
    const ipAddress = getIpFromRequest(request);
    const { device, browser, os } = parseUserAgent(userAgent);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresInDays);
    await prisma.userSession.create({
      data: {
        userId,
        token,
        ipAddress,
        userAgent: userAgent.slice(0, 500), // cap length
        device,
        browser,
        os,
        isActive: true,
        expiresAt,
      } as any,
    });
  }
  catch (error) {
    if (!isDatabaseUnavailable(error)) {
      console.warn('[session] Failed to create session:', (error as Error).message);
    }
  }
}
/**
 * Invalidate (deactivate) a session by token.
 */
export async function invalidateSession(token: string): Promise<void> {
  try {
    await prisma.userSession.updateMany({
      where: { token },
      data: { isActive: false },
    });
  }
  catch (error) {
    if (!isDatabaseUnavailable(error)) {
      console.warn('[session] Failed to invalidate session:', (error as Error).message);
    }
  }
}
/**
 * Invalidate all sessions for a user.
 */
export async function invalidateAllSessions(userId: string): Promise<void> {
  try {
    await prisma.userSession.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });
  }
  catch (error) {
    if (!isDatabaseUnavailable(error)) {
      console.warn('[session] Failed to invalidate all sessions:', (error as Error).message);
    }
  }
}
/**
 * Get all active sessions for a user.
 */
export async function getUserSessions(userId: string) {
  try {
    return await prisma.userSession.findMany({
      where: { userId, isActive: true, expiresAt: { gt: new Date() } },
      orderBy: { lastUsedAt: 'desc' },
      select: {
        id: true,
        device: true,
        browser: true,
        os: true,
        ipAddress: true,
        city: true,
        country: true,
        createdAt: true,
        lastUsedAt: true,
      },
    });
  }
  catch (error) {
    if (isDatabaseUnavailable(error))
      return [];
    throw error;
  }
}
/**
 * Update lastUsedAt for a session (call on each authenticated request).
 */
export async function touchSession(token: string): Promise<void> {
  try {
    await prisma.userSession.updateMany({
      where: { token, isActive: true },
      data: { lastUsedAt: new Date() },
    });
  }
  catch {
    // silently ignore
  }
}
/**
 * Clean up expired sessions (call periodically).
 */
export async function cleanExpiredSessions(): Promise<number> {
  const result = await prisma.userSession.updateMany({
    where: { expiresAt: { lt: new Date() }, isActive: true },
    data: { isActive: false },
  });
  return result.count;
}
/**
 * Update the user's lastLoginAt and lastLoginIp.
 */
export async function updateLastLogin(userId: string, request: Request): Promise<void> {
  try {
    const ipAddress = getIpFromRequest(request);
    await prisma.user.update({
      where: { id: userId },
      data: {
        lastLoginAt: new Date(),
        lastLoginIp: ipAddress,
      },
    });
  }
  catch (error) {
    if (!isDatabaseUnavailable(error)) {
      console.warn('[session] Failed to update lastLogin:', (error as Error).message);
    }
  }
}

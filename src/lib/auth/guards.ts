import { getServerSession } from '../../lib/auth';
import { getBalance } from '../../lib/credits';
import { UnauthorizedError, ForbiddenError, InsufficientCreditsError } from '../../lib/errors';
import { isLocalMode } from '../../lib/localMode';

/**
 * Extracts and verifies the auth token from Authorization header.
 * Throws UnauthorizedError if not authenticated.
 */
export async function requireAuth(request: Request) {
  const user = await getServerSession(request);
  if (!user) {
    throw new UnauthorizedError();
  }
  // role field added in 20250423_production_ready migration
  // Cast needed until `prisma generate` runs with updated schema
  const role = ((user as { role?: string }).role ?? 'USER');
  return { id: user.id, email: user.email, role };
}
/**
 * Like requireAuth but also checks for ADMIN role.
 * Throws ForbiddenError if the user is not an admin.
 */
export async function requireAdmin(request: Request) {
  const payload = await requireAuth(request);
  if (payload.role !== 'ADMIN') {
    throw new ForbiddenError('Admin access required');
  }
  return payload;
}
/**
 * Verifies the user has at least `amount` credits available.
 * Throws InsufficientCreditsError if not.
 */
export async function requireCredits(userId: string, amount: number): Promise<void> {
  if (isLocalMode()) return; // LOCAL_MODE: kredi bypass
  const balance = await getBalance(userId);
  if (balance < amount) {
    throw new InsufficientCreditsError();
  }
}

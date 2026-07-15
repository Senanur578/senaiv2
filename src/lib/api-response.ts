/**
 * Standardized API response helpers for Next.js Route Handlers.
 */

export function successResponse(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}
export function errorResponse(code: string, message: string, status: number): Response {
  return Response.json({ error: { code, message } }, { status });
}

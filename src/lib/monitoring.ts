/**
 * Error monitoring / observability utilities.
 *
 * To enable Sentry:
 *   1. npm install @sentry/nextjs
 *   2. Set SENTRY_DSN env variable
 *   3. Uncomment the Sentry initialization block below
 *
 * Without Sentry configured, all events are forwarded to the logger.
 */
import { logger } from './logger';

// Sentry stub — uncomment and install @sentry/nextjs to enable
// import * as Sentry from '@sentry/nextjs'
// if (process.env.SENTRY_DSN) {
//   Sentry.init({ dsn: process.env.SENTRY_DSN, tracesSampleRate: 0.1 })
// }
export function captureException(error: Error, context?: Record<string, unknown>): void {
  // if (process.env.SENTRY_DSN) {
  //   Sentry.captureException(error, { extra: context })
  //   return
  // }
  logger.error(error.message, { stack: error.stack, name: error.name, ...context });
}
export function captureMessage(
  message: string,
  level: 'debug' | 'info' | 'warn' | 'error' = 'info',
  context?: Record<string, unknown>,
): void {
  // if (process.env.SENTRY_DSN) {
  //   Sentry.captureMessage(message, { level, extra: context })
  //   return
  // }
  logger[level](message, context);
}

/**
 * Logger utility.
 * Uses pino if available, otherwise falls back to a structured console logger.
 *
 * To use pino: npm install pino pino-pretty
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';
type LogContext = Record<string, unknown>;

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};
const configuredLevel = (process.env.LOG_LEVEL ?? 'info') as LogLevel;
const configuredPriority = LOG_LEVEL_PRIORITY[configuredLevel] ?? 1;
const isProd = process.env.NODE_ENV === 'production';
function shouldLog(level: LogLevel): boolean {
  return LOG_LEVEL_PRIORITY[level] >= configuredPriority;
}
interface LogEntry {
  level: LogLevel;
  time: string;
  msg: string;
  [k: string]: unknown;
}
function formatPretty(entry: LogEntry): string {
  const prefix = `[${entry.time}] ${entry.level.toUpperCase().padEnd(5)}`;
  const extras = Object.entries(entry)
    .filter(([k]) => !['level', 'time', 'msg'].includes(k))
    .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
    .join(' ');
  return extras ? `${prefix} ${entry.msg} — ${extras}` : `${prefix} ${entry.msg}`;
}
function writeLog(level: LogLevel, msg: string, context?: LogContext): void {
  if (!shouldLog(level))
    return;
  const entry = { level, time: new Date().toISOString(), msg, ...(context ?? {}) };
  if (isProd) {
    process.stdout.write(JSON.stringify(entry) + '\n');
  }
  else {
    const method = level === 'error' ? console.error : level === 'warn' ? console.warn : console.log;
    method(formatPretty(entry as LogEntry));
  }
}
// Try to use pino if available (no-op fallback if not installed)
let pinoLogger: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pino = require('pino');
  pinoLogger = pino({
    level: configuredLevel,
    transport: isProd
      ? undefined
      : { target: 'pino-pretty', options: { colorize: true, translateTime: 'SYS:standard' } },
  });
}
catch {
  // pino not available — use console fallback
}
export const logger = {
  debug(msg: string, context?: LogContext) {
    if (pinoLogger) {
      pinoLogger.debug(context ?? {}, msg);
    }
    else {
      writeLog('debug', msg, context);
    }
  },
  info(msg: string, context?: LogContext) {
    if (pinoLogger) {
      pinoLogger.info(context ?? {}, msg);
    }
    else {
      writeLog('info', msg, context);
    }
  },
  warn(msg: string, context?: LogContext) {
    if (pinoLogger) {
      pinoLogger.warn(context ?? {}, msg);
    }
    else {
      writeLog('warn', msg, context);
    }
  },
  error(msg: string, context?: LogContext) {
    if (pinoLogger) {
      pinoLogger.error(context ?? {}, msg);
    }
    else {
      writeLog('error', msg, context);
    }
  },
};

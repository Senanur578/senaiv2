export class AppError extends Error {
  constructor(
    public message: string,
    public statusCode: number,
    public code: string,
    public safeMessage?: string,
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}
export class UnauthorizedError extends AppError {
  constructor(msg = 'Unauthorized') {
    super(msg, 401, 'UNAUTHORIZED');
  }
}
export class ForbiddenError extends AppError {
  constructor(msg = 'Forbidden') {
    super(msg, 403, 'FORBIDDEN');
  }
}
export class NotFoundError extends AppError {
  constructor(msg = 'Not found') {
    super(msg, 404, 'NOT_FOUND');
  }
}
export class ValidationError extends AppError {
  constructor(msg: string) {
    super(msg, 400, 'VALIDATION_ERROR');
  }
}
export class InsufficientCreditsError extends AppError {
  constructor() {
    super('Insufficient credits', 402, 'INSUFFICIENT_CREDITS');
  }
}
export class RateLimitError extends AppError {
  constructor() {
    super('Too many requests', 429, 'RATE_LIMIT_EXCEEDED');
  }
}

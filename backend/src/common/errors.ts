export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message)
    this.name = new.target.name
  }
}
export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required', code = 'UNAUTHENTICATED') { super(401, code, message) }
}
export class ForbiddenError extends AppError {
  constructor(message = 'You are not allowed to perform this action', code = 'FORBIDDEN') { super(403, code, message) }
}
export class NotFoundError extends AppError {
  constructor(message = 'Resource not found', code = 'NOT_FOUND') { super(404, code, message) }
}
export class ConflictError extends AppError {
  constructor(message = 'Conflict', code = 'CONFLICT') { super(409, code, message) }
}
export class ValidationError extends AppError {
  constructor(message = 'Request validation failed', details?: unknown, code = 'VALIDATION_ERROR') { super(422, code, message, details) }
}
export class InvalidTransitionError extends AppError {
  constructor(from: string, to: string) {
    super(409, 'INVALID_TRANSITION', `Transition from "${from}" to "${to}" is not allowed`)
  }
}

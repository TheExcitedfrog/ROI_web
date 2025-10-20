import { errorResponse } from '../utils/response.js';

/**
 * 全局错误处理中间件
 */
export const errorHandler = (err, c) => {
  console.error('Unhandled error:', err);

  // 默认错误响应
  let statusCode = 500;
  let message = 'Internal Server Error';
  let details = null;

  // 根据错误类型设置响应
  if (err.name === 'ValidationError') {
    statusCode = 422;
    message = 'Validation Error';
    details = err.details;
  } else if (err.name === 'UnauthorizedError') {
    statusCode = 401;
    message = 'Unauthorized';
  } else if (err.name === 'ForbiddenError') {
    statusCode = 403;
    message = 'Forbidden';
  } else if (err.name === 'NotFoundError') {
    statusCode = 404;
    message = 'Resource Not Found';
  } else if (err.name === 'ConflictError') {
    statusCode = 409;
    message = 'Conflict';
    details = err.details;
  } else if (err.name === 'TooManyRequestsError') {
    statusCode = 429;
    message = 'Too Many Requests';
    details = {
      retryAfter: err.retryAfter || 60
    };
  }

  // 在开发环境中包含错误堆栈
  if (c.env.ENVIRONMENT === 'development') {
    details = {
      ...details,
      stack: err.stack,
      name: err.name,
      message: err.message
    };
  }

  return c.json(errorResponse(message, statusCode, details), statusCode);
};

/**
 * 自定义错误类
 */
export class ValidationError extends Error {
  constructor(message, details = null) {
    super(message);
    this.name = 'ValidationError';
    this.details = details;
  }
}

export class UnauthorizedError extends Error {
  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends Error {
  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends Error {
  constructor(message = 'Resource not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  constructor(message, details = null) {
    super(message);
    this.name = 'ConflictError';
    this.details = details;
  }
}

export class TooManyRequestsError extends Error {
  constructor(message = 'Too many requests', retryAfter = 60) {
    super(message);
    this.name = 'TooManyRequestsError';
    this.retryAfter = retryAfter;
  }
}
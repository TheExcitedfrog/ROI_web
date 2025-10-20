import { TooManyRequestsError } from './errorHandler.js';
import { errorResponse } from '../utils/response.js';

/**
 * 速率限制中间件
 * @param {Object} options 配置选项
 */
export const rateLimit = (options = {}) => {
  const {
    windowMs = 15 * 60 * 1000, // 15分钟
    max = 100, // 最大请求数
    message = 'Too many requests',
    keyGenerator = (c) => c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'unknown',
    skipSuccessfulRequests = false,
    skipFailedRequests = false
  } = options;

  return async (c, next) => {
    try {
      const key = keyGenerator(c);
      const now = Date.now();
      const windowStart = now - windowMs;

      // 从KV存储获取当前窗口的请求记录
      const rateLimitKey = `rate_limit:${key}`;
      const existing = await c.env.KV_NAMESPACE?.get(rateLimitKey);

      let requests = [];

      if (existing) {
        try {
          requests = JSON.parse(existing);
        } catch (e) {
          console.error('Failed to parse rate limit data:', e);
        }
      }

      // 清理过期的请求记录
      requests = requests.filter(timestamp => timestamp > windowStart);

      // 检查是否超过限制
      if (requests.length >= max) {
        const oldestRequest = Math.min(...requests);
        const resetTime = Math.ceil((oldestRequest + windowMs - now) / 1000);

        const error = new TooManyRequestsError(message, resetTime);
        return c.json(errorResponse(
          message,
          429,
          {
            retryAfter: resetTime,
            limit: max,
            remaining: 0,
            resetTime: new Date(oldestRequest + windowMs).toISOString()
          }
        ), 429);
      }

      // 记录当前请求
      requests.push(now);

      // 保存到KV存储
      await c.env.KV_NAMESPACE?.put(rateLimitKey, JSON.stringify(requests), {
        expirationTtl: Math.ceil(windowMs / 1000)
      });

      // 设置响应头
      c.header('X-RateLimit-Limit', max.toString());
      c.header('X-RateLimit-Remaining', Math.max(0, max - requests.length).toString());
      c.header('X-RateLimit-Reset', new Date(now + windowMs).toISOString());

      await next();
    } catch (error) {
      console.error('Rate limit middleware error:', error);
      // 如果速率限制服务失败，允许请求通过
      await next();
    }
  };
};

/**
 * 认证相关的速率限制
 */
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 5, // 最多5次尝试
  message: 'Too many authentication attempts, please try again later'
});

/**
 * 一般API速率限制
 */
export const apiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 100, // 最多100个请求
  message: 'API rate limit exceeded'
});

/**
 * 严格的速率限制（用于敏感操作）
 */
export const strictRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000, // 1小时
  max: 10, // 最多10个请求
  message: 'Rate limit exceeded for this operation'
});

/**
 * 基于用户的速率限制
 * @param {Object} options 配置选项
 */
export const userRateLimit = (options = {}) => {
  return rateLimit({
    ...options,
    keyGenerator: (c) => {
      const userId = c.get('userId');
      return userId ? `user:${userId}` : c.req.header('CF-Connecting-IP') || 'unknown';
    }
  });
};
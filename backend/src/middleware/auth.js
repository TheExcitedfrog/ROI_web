import { verifyToken, extractTokenFromRequest } from '../utils/jwt.js';
import { authErrorResponse, permissionErrorResponse } from '../utils/response.js';

/**
 * 认证中间件
 * 验证JWT令牌并设置用户信息到请求上下文
 */
export const authMiddleware = async (c, next) => {
  try {
    // 跳过不需要认证的路由
    const publicPaths = [
      '/api/v1/auth/login',
      '/api/v1/auth/register',
      '/api/v1/auth/forgot-password',
      '/api/v1/auth/reset-password',
      '/api/v1/auth/verify-email',
      '/health'
    ];

    const path = c.req.path;
    const method = c.req.method;

    // 允许OPTIONS请求（CORS预检）
    if (method === 'OPTIONS') {
      return await next();
    }

    // 检查是否为公开路径
    if (publicPaths.some(publicPath => path.startsWith(publicPath))) {
      return await next();
    }

    // 提取并验证令牌
    const token = extractTokenFromRequest(c.req);

    if (!token) {
      return c.json(authErrorResponse('Authentication token required'), 401);
    }

    // 验证令牌
    const decoded = verifyToken(token, c.env.JWT_SECRET);

    // 检查令牌类型
    if (decoded.type !== 'access') {
      return c.json(authErrorResponse('Invalid token type'), 401);
    }

    // 将用户信息添加到上下文
    c.set('userId', decoded.userId);
    c.set('userEmail', decoded.email);
    c.set('userName', decoded.name);

    await next();
  } catch (error) {
    console.error('Auth middleware error:', error);

    if (error.message.includes('expired')) {
      return c.json(authErrorResponse('Token has expired'), 401);
    }

    if (error.message.includes('Invalid token')) {
      return c.json(authErrorResponse('Invalid token'), 401);
    }

    return c.json(authErrorResponse('Authentication failed'), 401);
  }
};

/**
 * 可选认证中间件
 * 如果提供了令牌则验证，否则继续执行
 */
export const optionalAuthMiddleware = async (c, next) => {
  try {
    const token = extractTokenFromRequest(c.req);

    if (token) {
      const decoded = verifyToken(token, c.env.JWT_SECRET);

      if (decoded.type === 'access') {
        c.set('userId', decoded.userId);
        c.set('userEmail', decoded.email);
        c.set('userName', decoded.name);
      }
    }

    await next();
  } catch (error) {
    // 可选认证失败时不阻止请求
    console.warn('Optional auth middleware warning:', error);
    await next();
  }
};

/**
 * 角色权限检查中间件
 * @param {Array} allowedRoles 允许的角色列表
 */
export const roleMiddleware = (allowedRoles) => {
  return async (c, next) => {
    const userId = c.get('userId');

    if (!userId) {
      return c.json(authErrorResponse('Authentication required'), 401);
    }

    try {
      // 从数据库获取用户角色信息
      const user = await c.env.DB.prepare(
        'SELECT subscription_plan, created_at FROM users WHERE id = ?'
      ).bind(userId).first();

      if (!user) {
        return c.json(authErrorResponse('User not found'), 401);
      }

      // 检查用户权限（这里简化处理，实际可以更复杂）
      const userRole = getUserRole(user);

      if (!allowedRoles.includes(userRole)) {
        return c.json(permissionErrorResponse('Insufficient permissions'), 403);
      }

      c.set('userRole', userRole);
      await next();
    } catch (error) {
      console.error('Role middleware error:', error);
      return c.json(permissionErrorResponse('Permission check failed'), 500);
    }
  };
};

/**
 * 资源所有权检查中间件
 * @param {string} resourceType 资源类型
 * @param {string} resourceIdParam 资源ID参数名
 */
export const ownershipMiddleware = (resourceType, resourceIdParam = 'id') => {
  return async (c, next) => {
    const userId = c.get('userId');
    const resourceId = c.req.param(resourceIdParam);

    if (!userId || !resourceId) {
      return c.json(authErrorResponse('Authentication and resource ID required'), 401);
    }

    try {
      let owner;

      switch (resourceType) {
        case 'calculation':
          owner = await c.env.DB.prepare(
            'SELECT user_id FROM calculations WHERE id = ?'
          ).bind(resourceId).first();
          break;

        case 'project':
          owner = await c.env.DB.prepare(
            'SELECT owner_id FROM projects WHERE id = ?'
          ).bind(resourceId).first();
          break;

        default:
          return c.json({
            success: false,
            error: { message: 'Invalid resource type', code: 400 }
          }, 400);
      }

      if (!owner) {
        return c.json({
          success: false,
          error: { message: 'Resource not found', code: 404 }
        }, 404);
      }

      const ownerId = owner.user_id || owner.owner_id;

      if (ownerId !== userId) {
        // 检查是否为项目成员（对于项目相关资源）
        if (resourceType === 'calculation' && owner.project_id) {
          const membership = await c.env.DB.prepare(
            'SELECT role FROM project_members WHERE project_id = ? AND user_id = ?'
          ).bind(owner.project_id, userId).first();

          if (!membership) {
            return c.json(permissionErrorResponse('Access denied: not resource owner or project member'), 403);
          }
        } else {
          return c.json(permissionErrorResponse('Access denied: not resource owner'), 403);
        }
      }

      await next();
    } catch (error) {
      console.error('Ownership middleware error:', error);
      return c.json(permissionErrorResponse('Ownership check failed'), 500);
    }
  };
};

/**
 * 根据用户信息确定用户角色
 * @param {Object} user 用户信息
 * @returns {string} 用户角色
 */
function getUserRole(user) {
  const daysSinceCreation = Math.floor(
    (Date.now() - new Date(user.created_at).getTime()) / (1000 * 60 * 60 * 24)
  );

  // 简单的角色判断逻辑
  if (user.subscription_plan === 'premium') {
    return 'premium';
  } else if (user.subscription_plan === 'pro') {
    return 'pro';
  } else if (daysSinceCreation < 7) {
    return 'trial';
  } else {
    return 'free';
  }
}
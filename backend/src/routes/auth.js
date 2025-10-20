import { Hono } from 'hono';
import bcrypt from 'bcryptjs';
import { nanoid } from 'nanoid';

import { successResponse, errorResponse, validationErrorResponse } from '../utils/response.js';
import { validateRequest, validateUserRegistration, validateUserLogin } from '../utils/validation.js';
import { generateAccessToken, generateRefreshToken, verifyToken } from '../utils/jwt.js';
import { authRateLimit, strictRateLimit } from '../middleware/rateLimit.js';
import { ConflictError, UnauthorizedError, NotFoundError } from '../middleware/errorHandler.js';

const auth = new Hono();

/**
 * 用户注册
 */
auth.post('/register', authRateLimit, async (c) => {
  try {
    const body = await c.req.json();
    const validation = validateRequest(validateUserRegistration, body);

    if (!validation.isValid) {
      return c.json(validationErrorResponse(validation.errors), 422);
    }

    const { email, password, name, phone, company } = validation.data;

    // 检查用户是否已存在
    const existingUser = await c.env.DB.prepare(
      'SELECT id FROM users WHERE email = ?'
    ).bind(email).first();

    if (existingUser) {
      throw new ConflictError('User with this email already exists');
    }

    // 密码加密
    const passwordHash = await bcrypt.hash(password, 12);
    const userId = nanoid();

    // 创建用户
    await c.env.DB.prepare(`
      INSERT INTO users (id, email, password_hash, name, phone, company, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).bind(userId, email, passwordHash, name || null, phone || null, company || null).run();

    // 生成令牌
    const accessToken = generateAccessToken(
      { id: userId, email, name: name || email.split('@')[0] },
      c.env.JWT_SECRET
    );

    const refreshToken = generateRefreshToken(userId, c.env.JWT_SECRET);

    // 存储刷新令牌（可选，这里使用KV存储）
    await c.env.SESSIONS?.put(`refresh:${userId}`, refreshToken, {
      expirationTtl: 7 * 24 * 60 * 60 // 7天
    });

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, ip_address, user_agent, created_at)
      VALUES (?, ?, 'create', 'user', ?, ?, datetime('now'))
    `).bind(nanoid(), userId, c.req.header('CF-Connecting-IP'), c.req.header('User-Agent')).run();

    // 获取创建的用户信息
    const user = await c.env.DB.prepare(`
      SELECT id, email, name, phone, company, subscription_plan, created_at, email_verified
      FROM users WHERE id = ?
    `).bind(userId).first();

    return c.json(successResponse({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        company: user.company,
        subscriptionPlan: user.subscription_plan,
        createdAt: user.created_at,
        emailVerified: user.email_verified
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: 15 * 60 // 15分钟
      }
    }, 'User registered successfully'), 201);

  } catch (error) {
    console.error('Registration error:', error);

    if (error instanceof ConflictError) {
      return c.json(errorResponse(error.message, 409), 409);
    }

    return c.json(errorResponse('Registration failed', 500), 500);
  }
});

/**
 * 用户登录
 */
auth.post('/login', authRateLimit, async (c) => {
  try {
    const body = await c.req.json();
    const validation = validateRequest(validateUserLogin, body);

    if (!validation.isValid) {
      return c.json(validationErrorResponse(validation.errors), 422);
    }

    const { email, password } = validation.data;

    // 查找用户
    const user = await c.env.DB.prepare(`
      SELECT id, email, password_hash, name, phone, company, subscription_plan, created_at, email_verified
      FROM users WHERE email = ?
    `).bind(email).first();

    if (!user) {
      return c.json(errorResponse('Invalid email or password', 401), 401);
    }

    // 验证密码
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      return c.json(errorResponse('Invalid email or password', 401), 401);
    }

    // 生成令牌
    const accessToken = generateAccessToken(
      { id: user.id, email: user.email, name: user.name },
      c.env.JWT_SECRET
    );

    const refreshToken = generateRefreshToken(user.id, c.env.JWT_SECRET);

    // 存储刷新令牌
    await c.env.SESSIONS?.put(`refresh:${user.id}`, refreshToken, {
      expirationTtl: 7 * 24 * 60 * 60 // 7天
    });

    // 更新最后登录时间
    await c.env.DB.prepare(`
      UPDATE users SET last_login_at = datetime('now') WHERE id = ?
    `).bind(user.id).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, ip_address, user_agent, created_at)
      VALUES (?, ?, 'login', 'user', ?, ?, datetime('now'))
    `).bind(nanoid(), user.id, c.req.header('CF-Connecting-IP'), c.req.header('User-Agent')).run();

    return c.json(successResponse({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        company: user.company,
        subscriptionPlan: user.subscription_plan,
        createdAt: user.created_at,
        emailVerified: user.email_verified
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: 15 * 60 // 15分钟
      }
    }, 'Login successful'));

  } catch (error) {
    console.error('Login error:', error);
    return c.json(errorResponse('Login failed', 500), 500);
  }
});

/**
 * 刷新令牌
 */
auth.post('/refresh', async (c) => {
  try {
    const body = await c.req.json();
    const { refreshToken } = body;

    if (!refreshToken) {
      return c.json(errorResponse('Refresh token is required', 400), 400);
    }

    // 验证刷新令牌
    const decoded = verifyToken(refreshToken, c.env.JWT_SECRET);

    if (decoded.type !== 'refresh') {
      return c.json(errorResponse('Invalid token type', 401), 401);
    }

    // 检查刷新令牌是否仍然有效
    const storedToken = await c.env.SESSIONS?.get(`refresh:${decoded.userId}`);

    if (!storedToken || storedToken !== refreshToken) {
      return c.json(errorResponse('Invalid refresh token', 401), 401);
    }

    // 获取用户信息
    const user = await c.env.DB.prepare(`
      SELECT id, email, name, phone, company, subscription_plan, created_at, email_verified
      FROM users WHERE id = ?
    `).bind(decoded.userId).first();

    if (!user) {
      return c.json(errorResponse('User not found', 404), 404);
    }

    // 生成新的访问令牌
    const newAccessToken = generateAccessToken(
      { id: user.id, email: user.email, name: user.name },
      c.env.JWT_SECRET
    );

    return c.json(successResponse({
      accessToken: newAccessToken,
      expiresIn: 15 * 60 // 15分钟
    }, 'Token refreshed successfully'));

  } catch (error) {
    console.error('Token refresh error:', error);

    if (error.message.includes('expired')) {
      return c.json(errorResponse('Refresh token expired', 401), 401);
    }

    return c.json(errorResponse('Token refresh failed', 500), 500);
  }
});

/**
 * 用户登出
 */
auth.post('/logout', async (c) => {
  try {
    const userId = c.get('userId');

    if (userId) {
      // 删除刷新令牌
      await c.env.SESSIONS?.delete(`refresh:${userId}`);

      // 记录审计日志
      await c.env.DB.prepare(`
        INSERT INTO audit_logs (id, user_id, action, resource_type, ip_address, user_agent, created_at)
        VALUES (?, ?, 'logout', 'user', ?, ?, datetime('now'))
      `).bind(nanoid(), userId, c.req.header('CF-Connecting-IP'), c.req.header('User-Agent')).run();
    }

    return c.json(successResponse(null, 'Logout successful'));

  } catch (error) {
    console.error('Logout error:', error);
    return c.json(errorResponse('Logout failed', 500), 500);
  }
});

/**
 * 忘记密码
 */
auth.post('/forgot-password', strictRateLimit, async (c) => {
  try {
    const body = await c.req.json();
    // 简化验证 - 只验证邮箱格式
    const validation = { isValid: !!body.email, errors: [] };
    if (!body.email || !body.email.includes('@')) {
      validation.isValid = false;
      validation.errors.push({ field: 'email', message: '邮箱格式不正确' });
    }

    if (!validation.isValid) {
      return c.json(validationErrorResponse(validation.errors), 422);
    }

    const { email } = body;

    // 查找用户
    const user = await c.env.DB.prepare(
      'SELECT id, name FROM users WHERE email = ?'
    ).bind(email).first();

    if (!user) {
      // 为了安全，即使用户不存在也返回成功
      return c.json(successResponse(null, 'Password reset email sent'));
    }

    // 生成重置令牌
    const resetToken = nanoid(32);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1小时后过期

    // 存储重置令牌
    await c.env.DB.prepare(`
      INSERT OR REPLACE INTO user_sessions (id, user_id, token_hash, expires_at, created_at)
      VALUES (?, ?, ?, ?, datetime('now'))
    `).bind(`reset:${user.id}`, user.id, resetToken, expiresAt.toISOString()).run();

    // 这里应该发送邮件，暂时只返回令牌（开发环境）
    if (c.env.ENVIRONMENT === 'development') {
      return c.json(successResponse({
        resetToken,
        message: 'Development mode: token included in response'
      }, 'Password reset email sent'));
    }

    // TODO: 集成邮件服务
    // await sendPasswordResetEmail(email, resetToken, user.name);

    return c.json(successResponse(null, 'Password reset email sent'));

  } catch (error) {
    console.error('Forgot password error:', error);
    return c.json(errorResponse('Failed to process password reset', 500), 500);
  }
});

/**
 * 重置密码
 */
auth.post('/reset-password', strictRateLimit, async (c) => {
  try {
    const body = await c.req.json();
    const { token, newPassword } = body;

    if (!token || !newPassword) {
      return c.json(errorResponse('Token and new password are required', 400), 400);
    }

    if (newPassword.length < 6 || newPassword.length > 20) {
      return c.json(errorResponse('Password length must be between 6 and 20 characters', 400), 400);
    }

    // 验证重置令牌
    const session = await c.env.DB.prepare(`
      SELECT user_id, expires_at FROM user_sessions WHERE id = ? AND token_hash = ?
    `).bind(`reset:unknown`, token).first();

    if (!session || new Date(session.expires_at) < new Date()) {
      return c.json(errorResponse('Invalid or expired reset token', 400), 400);
    }

    // 生成新密码哈希
    const passwordHash = await bcrypt.hash(newPassword, 12);

    // 更新密码
    await c.env.DB.prepare(`
      UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?
    `).bind(passwordHash, session.user_id).run();

    // 删除重置令牌
    await c.env.DB.prepare(`
      DELETE FROM user_sessions WHERE id = ? AND token_hash = ?
    `).bind(`reset:${session.user_id}`, token).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, ip_address, user_agent, created_at)
      VALUES (?, ?, 'reset_password', 'user', ?, ?, datetime('now'))
    `).bind(nanoid(), session.user_id, c.req.header('CF-Connecting-IP'), c.req.header('User-Agent')).run();

    return c.json(successResponse(null, 'Password reset successful'));

  } catch (error) {
    console.error('Reset password error:', error);
    return c.json(errorResponse('Failed to reset password', 500), 500);
  }
});

/**
 * 验证令牌
 */
auth.get('/verify', async (c) => {
  try {
    const token = c.req.query('token');

    if (!token) {
      return c.json(errorResponse('Token is required', 400), 400);
    }

    const decoded = verifyToken(token, c.env.JWT_SECRET);

    if (decoded.type !== 'access') {
      return c.json(errorResponse('Invalid token type', 401), 401);
    }

    return c.json(successResponse({
      valid: true,
      userId: decoded.userId,
      email: decoded.email,
      name: decoded.name
    }, 'Token is valid'));

  } catch (error) {
    console.error('Token verification error:', error);
    return c.json(errorResponse('Invalid token', 401), 401);
  }
});

export default auth;
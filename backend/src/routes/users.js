import { Hono } from 'hono';
import bcrypt from 'bcryptjs';

import { successResponse, errorResponse, validationErrorResponse, paginatedResponse } from '../utils/response.js';
import { validateRequest, validateQuery } from '../utils/validation.js';
import { userUpdateSchema, passwordChangeSchema, paginationSchema } from '../utils/validation.js';
import { NotFoundError, UnauthorizedError, ConflictError } from '../middleware/errorHandler.js';
import { userRateLimit } from '../middleware/rateLimit.js';

const users = new Hono();

/**
 * 获取当前用户信息
 */
users.get('/me', async (c) => {
  try {
    const userId = c.get('userId');

    const user = await c.env.DB.prepare(`
      SELECT id, email, name, phone, company, bio, subscription_plan, preferences,
             email_verified, created_at, updated_at, last_login_at
      FROM users WHERE id = ?
    `).bind(userId).first();

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // 解析偏好设置
    let preferences = {};
    if (user.preferences) {
      try {
        preferences = JSON.parse(user.preferences);
      } catch (e) {
        console.error('Failed to parse user preferences:', e);
      }
    }

    return c.json(successResponse({
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      company: user.company,
      bio: user.bio,
      subscriptionPlan: user.subscription_plan,
      preferences,
      emailVerified: user.email_verified,
      createdAt: user.created_at,
      updatedAt: user.updated_at,
      lastLoginAt: user.last_login_at
    }, 'User profile retrieved successfully'));

  } catch (error) {
    console.error('Get user profile error:', error);

    if (error instanceof NotFoundError) {
      return c.json(errorResponse(error.message, 404), 404);
    }

    return c.json(errorResponse('Failed to get user profile', 500), 500);
  }
});

/**
 * 更新当前用户信息
 */
users.put('/me', userRateLimit({ max: 10 }), async (c) => {
  try {
    const userId = c.get('userId');
    const body = await c.req.json();
    const validation = validateRequest(userUpdateSchema, body);

    if (!validation.isValid) {
      return c.json(validationErrorResponse(validation.errors), 422);
    }

    const { name, phone, company, bio, preferences } = validation.data;

    // 检查用户是否存在
    const existingUser = await c.env.DB.prepare(
      'SELECT id FROM users WHERE id = ?'
    ).bind(userId).first();

    if (!existingUser) {
      throw new NotFoundError('User not found');
    }

    // 构建更新查询
    const updates = [];
    const values = [];

    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (phone !== undefined) {
      updates.push('phone = ?');
      values.push(phone);
    }
    if (company !== undefined) {
      updates.push('company = ?');
      values.push(company);
    }
    if (bio !== undefined) {
      updates.push('bio = ?');
      values.push(bio);
    }
    if (preferences !== undefined) {
      updates.push('preferences = ?');
      values.push(JSON.stringify(preferences));
    }

    if (updates.length === 0) {
      return c.json(errorResponse('No fields to update', 400), 400);
    }

    updates.push('updated_at = datetime(\'now\')');
    values.push(userId);

    // 更新用户信息
    await c.env.DB.prepare(`
      UPDATE users SET ${updates.join(', ')} WHERE id = ?
    `).bind(...values).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, new_values, ip_address, user_agent, created_at)
      VALUES (?, ?, 'update', 'user', ?, ?, ?, datetime('now'))
    `).bind(
      crypto.randomUUID(),
      userId,
      JSON.stringify(validation.data),
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent')
    ).run();

    // 获取更新后的用户信息
    const updatedUser = await c.env.DB.prepare(`
      SELECT id, email, name, phone, company, bio, subscription_plan, preferences,
             email_verified, created_at, updated_at, last_login_at
      FROM users WHERE id = ?
    `).bind(userId).first();

    // 解析偏好设置
    let userPreferences = {};
    if (updatedUser.preferences) {
      try {
        userPreferences = JSON.parse(updatedUser.preferences);
      } catch (e) {
        console.error('Failed to parse user preferences:', e);
      }
    }

    return c.json(successResponse({
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      phone: updatedUser.phone,
      company: updatedUser.company,
      bio: updatedUser.bio,
      subscriptionPlan: updatedUser.subscription_plan,
      preferences: userPreferences,
      emailVerified: updatedUser.email_verified,
      createdAt: updatedUser.created_at,
      updatedAt: updatedUser.updated_at,
      lastLoginAt: updatedUser.last_login_at
    }, 'User profile updated successfully'));

  } catch (error) {
    console.error('Update user profile error:', error);

    if (error instanceof NotFoundError) {
      return c.json(errorResponse(error.message, 404), 404);
    }

    return c.json(errorResponse('Failed to update user profile', 500), 500);
  }
});

/**
 * 修改密码
 */
users.put('/me/password', userRateLimit({ max: 5 }), async (c) => {
  try {
    const userId = c.get('userId');
    const body = await c.req.json();
    const validation = validateRequest(passwordChangeSchema, body);

    if (!validation.isValid) {
      return c.json(validationErrorResponse(validation.errors), 422);
    }

    const { current_password, new_password } = validation.data;

    // 获取当前用户信息
    const user = await c.env.DB.prepare(
      'SELECT password_hash FROM users WHERE id = ?'
    ).bind(userId).first();

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // 验证当前密码
    const isValidPassword = await bcrypt.compare(current_password, user.password_hash);

    if (!isValidPassword) {
      return c.json(errorResponse('Current password is incorrect', 400), 400);
    }

    // 生成新密码哈希
    const newPasswordHash = await bcrypt.hash(new_password, 12);

    // 更新密码
    await c.env.DB.prepare(`
      UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?
    `).bind(newPasswordHash, userId).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, ip_address, user_agent, created_at)
      VALUES (?, ?, 'change_password', 'user', ?, ?, datetime('now'))
    `).bind(
      crypto.randomUUID(),
      userId,
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent')
    ).run();

    return c.json(successResponse(null, 'Password changed successfully'));

  } catch (error) {
    console.error('Change password error:', error);

    if (error instanceof NotFoundError) {
      return c.json(errorResponse(error.message, 404), 404);
    }

    return c.json(errorResponse('Failed to change password', 500), 500);
  }
});

/**
 * 删除用户账户
 */
users.delete('/me', userRateLimit({ max: 1 }), async (c) => {
  try {
    const userId = c.get('userId');

    // 检查用户是否存在
    const user = await c.env.DB.prepare(
      'SELECT id FROM users WHERE id = ?'
    ).bind(userId).first();

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // 删除用户相关的所有数据
    await c.env.DB.prepare('BEGIN TRANSACTION').run();

    try {
      // 删除用户的计算记录
      await c.env.DB.prepare(
        'DELETE FROM calculations WHERE user_id = ?'
      ).bind(userId).run();

      // 删除用户的项目成员记录
      await c.env.DB.prepare(
        'DELETE FROM project_members WHERE user_id = ?'
      ).bind(userId).run();

      // 删除用户拥有的项目
      await c.env.DB.prepare(
        'DELETE FROM projects WHERE owner_id = ?'
      ).bind(userId).run();

      // 删除用户的会话
      await c.env.DB.prepare(
        'DELETE FROM user_sessions WHERE user_id = ?'
      ).bind(userId).run();

      // 删除用户的API密钥
      await c.env.DB.prepare(
        'DELETE FROM api_keys WHERE user_id = ?'
      ).bind(userId).run();

      // 删除审计日志中的用户记录
      await c.env.DB.prepare(
        'DELETE FROM audit_logs WHERE user_id = ?'
      ).bind(userId).run();

      // 最后删除用户
      await c.env.DB.prepare(
        'DELETE FROM users WHERE id = ?'
      ).bind(userId).run();

      await c.env.DB.prepare('COMMIT').run();

    } catch (error) {
      await c.env.DB.prepare('ROLLBACK').run();
      throw error;
    }

    // 删除KV存储中的会话数据
    await c.env.SESSIONS?.delete(`refresh:${userId}`);

    return c.json(successResponse(null, 'User account deleted successfully'));

  } catch (error) {
    console.error('Delete user error:', error);

    if (error instanceof NotFoundError) {
      return c.json(errorResponse(error.message, 404), 404);
    }

    return c.json(errorResponse('Failed to delete user account', 500), 500);
  }
});

/**
 * 获取用户统计信息
 */
users.get('/me/stats', async (c) => {
  try {
    const userId = c.get('userId');

    // 获取计算统计
    const calculationStats = await c.env.DB.prepare(`
      SELECT
        COUNT(*) as total_calculations,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_calculations,
        AVG(roi) as average_roi,
        COUNT(CASE WHEN created_at >= datetime('now', '-30 days') THEN 1 END) as calculations_last_30_days
      FROM calculations
      WHERE user_id = ?
    `).bind(userId).first();

    // 获取项目统计
    const projectStats = await c.env.DB.prepare(`
      SELECT
        COUNT(*) as total_projects,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_projects,
        COUNT(CASE WHEN owner_id = ? THEN 1 END) as owned_projects
      FROM project_members pm
      JOIN projects p ON pm.project_id = p.id
      WHERE pm.user_id = ?
    `).bind(userId, userId).first();

    // 获取最近活动
    const recentActivity = await c.env.DB.prepare(`
      SELECT action, resource_type, created_at
      FROM audit_logs
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT 10
    `).bind(userId).all();

    // 计算注册天数
    const user = await c.env.DB.prepare(
      'SELECT created_at FROM users WHERE id = ?'
    ).bind(userId).first();

    const daysSinceRegistration = user ?
      Math.floor((Date.now() - new Date(user.created_at).getTime()) / (1000 * 60 * 60 * 24)) : 0;

    return c.json(successResponse({
      calculations: {
        total: calculationStats.total_calculations || 0,
        active: calculationStats.active_calculations || 0,
        averageRoi: calculationStats.average_roi ? parseFloat(calculationStats.average_roi).toFixed(2) : 0,
        last30Days: calculationStats.calculations_last_30_days || 0
      },
      projects: {
        total: projectStats.total_projects || 0,
        active: projectStats.active_projects || 0,
        owned: projectStats.owned_projects || 0
      },
      account: {
        daysSinceRegistration,
        recentActivity: recentActivity.results || []
      }
    }, 'User statistics retrieved successfully'));

  } catch (error) {
    console.error('Get user stats error:', error);
    return c.json(errorResponse('Failed to get user statistics', 500), 500);
  }
});

/**
 * 获取用户的活动日志
 */
users.get('/me/activity', async (c) => {
  try {
    const userId = c.get('userId');
    const query = validateQuery(c.req.url, paginationSchema);

    if (!query.isValid) {
      return c.json(validationErrorResponse(query.errors), 422);
    }

    const { page, limit } = query.data;
    const offset = (page - 1) * limit;

    // 获取总数
    const totalResult = await c.env.DB.prepare(
      'SELECT COUNT(*) as total FROM audit_logs WHERE user_id = ?'
    ).bind(userId).first();

    const total = totalResult.total;

    // 获取活动日志
    const activities = await c.env.DB.prepare(`
      SELECT action, resource_type, resource_id, new_values, ip_address, created_at
      FROM audit_logs
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `).bind(userId, limit, offset).all();

    return c.json(paginatedResponse(
      activities.results || [],
      page,
      limit,
      total,
      null,
      'Activity logs retrieved successfully'
    ));

  } catch (error) {
    console.error('Get user activity error:', error);
    return c.json(errorResponse('Failed to get user activity', 500), 500);
  }
});

export default users;
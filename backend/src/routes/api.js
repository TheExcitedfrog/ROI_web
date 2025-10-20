import { Hono } from 'hono';

import { successResponse, errorResponse } from '../utils/response.js';
import { userRateLimit } from '../middleware/rateLimit.js';

const api = new Hono();

/**
 * API根路径信息
 */
api.get('/', (c) => {
  return c.json(successResponse({
    name: 'ROI Calculator API',
    version: '1.0.0',
    description: 'RESTful API for ROI Calculator application',
    endpoints: {
      auth: {
        register: 'POST /api/v1/auth/register',
        login: 'POST /api/v1/auth/login',
        logout: 'POST /api/v1/auth/logout',
        refresh: 'POST /api/v1/auth/refresh',
        forgotPassword: 'POST /api/v1/auth/forgot-password',
        resetPassword: 'POST /api/v1/auth/reset-password',
        verify: 'GET /api/v1/auth/verify'
      },
      users: {
        profile: 'GET /api/v1/users/me',
        updateProfile: 'PUT /api/v1/users/me',
        changePassword: 'PUT /api/v1/users/me/password',
        deleteAccount: 'DELETE /api/v1/users/me',
        stats: 'GET /api/v1/users/me/stats',
        activity: 'GET /api/v1/users/me/activity'
      },
      calculations: {
        list: 'GET /api/v1/calculations',
        create: 'POST /api/v1/calculations',
        get: 'GET /api/v1/calculations/:id',
        update: 'PUT /api/v1/calculations/:id',
        delete: 'DELETE /api/v1/calculations/:id',
        duplicate: 'POST /api/v1/calculations/:id/duplicate'
      },
      projects: {
        list: 'GET /api/v1/projects',
        create: 'POST /api/v1/projects',
        get: 'GET /api/v1/projects/:id',
        update: 'PUT /api/v1/projects/:id',
        delete: 'DELETE /api/v1/projects/:id',
        addMember: 'POST /api/v1/projects/:id/members',
        removeMember: 'DELETE /api/v1/projects/:id/members/:memberId',
        updateSettings: 'PUT /api/v1/projects/:id/settings'
      }
    },
    documentation: 'https://docs.roi-calculator.com/api',
    support: 'support@roi-calculator.com'
  }, 'API Information'));
});

/**
 * 系统状态检查
 */
api.get('/status', userRateLimit({ max: 30 }), async (c) => {
  try {
    // 检查数据库连接
    const dbStatus = await c.env.DB.prepare('SELECT 1 as test').first();

    // 检查KV存储
    let kvStatus = 'unknown';
    try {
      const testKey = `health_check_${Date.now()}`;
      await c.env.SESSIONS?.put(testKey, 'test', { expirationTtl: 60 });
      const testValue = await c.env.SESSIONS?.get(testKey);
      kvStatus = testValue === 'test' ? 'healthy' : 'unhealthy';
    } catch (kvError) {
      console.error('KV health check failed:', kvError);
      kvStatus = 'unhealthy';
    }

    // 获取系统信息
    const systemInfo = {
      environment: c.env.ENVIRONMENT || 'unknown',
      version: '1.0.0',
      uptime: process.uptime ? Math.floor(process.uptime()) : 0,
      memory: {
        used: 0, // Cloudflare Workers doesn't provide memory info
        limit: 128 * 1024 * 1024 // 128MB limit
      },
      services: {
        database: dbStatus ? 'healthy' : 'unhealthy',
        kv: kvStatus,
        storage: 'unknown' // R2 storage status check would require additional setup
      },
      timestamp: new Date().toISOString()
    };

    const isHealthy = systemInfo.services.database === 'healthy' &&
                     (systemInfo.services.kv === 'healthy' || systemInfo.services.kv === 'unknown');

    return c.json(successResponse(systemInfo, 'System status retrieved'),
      isHealthy ? 200 : 503);

  } catch (error) {
    console.error('Health check error:', error);
    return c.json(errorResponse('Health check failed', 503), 503);
  }
});

/**
 * 获取API使用统计
 */
api.get('/stats', userRateLimit({ max: 10 }), async (c) => {
  try {
    const userId = c.get('userId');

    // 获取用户的基本统计
    const userStats = await c.env.DB.prepare(`
      SELECT
        COUNT(DISTINCT c.id) as total_calculations,
        COUNT(DISTINCT p.id) as total_projects,
        COUNT(DISTINCT CASE WHEN c.created_at >= datetime('now', '-30 days') THEN c.id END) as calculations_last_30_days,
        COUNT(DISTINCT CASE WHEN p.created_at >= datetime('now', '-30 days') THEN p.id END) as projects_last_30_days
      FROM users u
      LEFT JOIN calculations c ON u.id = c.user_id
      LEFT JOIN projects p ON u.id = p.owner_id
      WHERE u.id = ?
    `).bind(userId).first();

    // 获取系统总体统计（仅管理员可访问）
    const isAdmin = await checkAdminRole(userId, c.env.DB);
    let systemStats = null;

    if (isAdmin) {
      systemStats = await c.env.DB.prepare(`
        SELECT
          COUNT(DISTINCT u.id) as total_users,
          COUNT(DISTINCT u.id) FILTER (WHERE u.created_at >= datetime('now', '-30 days')) as new_users_last_30_days,
          COUNT(DISTINCT c.id) as total_calculations,
          COUNT(DISTINCT p.id) as total_projects,
          COUNT(DISTINCT c.id) FILTER (WHERE c.created_at >= datetime('now', '-24 hours')) as calculations_last_24h,
          COUNT(DISTINCT c.id) FILTER (WHERE c.created_at >= datetime('now', '-7 days')) as calculations_last_7d
        FROM users u
        LEFT JOIN calculations c ON u.id = c.user_id
        LEFT JOIN projects p ON u.id = p.owner_id
      `).first();
    }

    return c.json(successResponse({
      user: {
        totalCalculations: userStats.total_calculations || 0,
        totalProjects: userStats.total_projects || 0,
        calculationsLast30Days: userStats.calculations_last_30_days || 0,
        projectsLast30Days: userStats.projects_last_30_days || 0
      },
      system: systemStats ? {
        totalUsers: systemStats.total_users || 0,
        newUsersLast30Days: systemStats.new_users_last_30_days || 0,
        totalCalculations: systemStats.total_calculations || 0,
        totalProjects: systemStats.total_projects || 0,
        calculationsLast24h: systemStats.calculations_last_24h || 0,
        calculationsLast7d: systemStats.calculations_last_7d || 0
      } : null
    }, 'Statistics retrieved successfully'));

  } catch (error) {
    console.error('Get stats error:', error);
    return c.json(errorResponse('Failed to get statistics', 500), 500);
  }
});

/**
 * 搜索功能
 */
api.get('/search', userRateLimit({ max: 30 }), async (c) => {
  try {
    const userId = c.get('userId');
    const query = c.req.query('q');
    const type = c.req.query('type') || 'all';
    const limit = parseInt(c.req.query('limit') || '20');
    const page = parseInt(c.req.query('page') || '1');
    const offset = (page - 1) * limit;

    if (!query || query.trim().length < 2) {
      return c.json(errorResponse('Search query must be at least 2 characters', 400), 400);
    }

    const searchTerm = `%${query.trim()}%`;
    const results = {
      calculations: [],
      projects: [],
      total: 0
    };

    // 搜索计算记录
    if (type === 'all' || type === 'calculation') {
      const calculations = await c.env.DB.prepare(`
        SELECT c.*, p.name as project_name, u.name as user_name
        FROM calculations c
        LEFT JOIN projects p ON c.project_id = p.id
        LEFT JOIN project_members pm ON p.id = pm.project_id
        LEFT JOIN users u ON c.user_id = u.id
        WHERE (c.user_id = ? OR pm.user_id = ?)
        AND (c.name LIKE ? OR c.description LIKE ?)
        ORDER BY c.updated_at DESC
        LIMIT ? OFFSET ?
      `).bind(userId, userId, searchTerm, searchTerm, limit, offset).all();

      results.calculations = calculations.results || [];
    }

    // 搜索项目
    if (type === 'all' || type === 'project') {
      const projects = await c.env.DB.prepare(`
        SELECT p.*, u.name as owner_name
        FROM projects p
        LEFT JOIN users u ON p.owner_id = u.id
        LEFT JOIN project_members pm ON p.id = pm.project_id
        WHERE (p.owner_id = ? OR pm.user_id = ?)
        AND (p.name LIKE ? OR p.description LIKE ?)
        ORDER BY p.updated_at DESC
        LIMIT ? OFFSET ?
      `).bind(userId, userId, searchTerm, searchTerm, limit, offset).all();

      results.projects = projects.results || [];
    }

    // 计算总数
    const totalCount = await c.env.DB.prepare(`
      SELECT
        COUNT(DISTINCT c.id) as calculation_count,
        COUNT(DISTINCT p.id) as project_count
      FROM calculations c
      FULL OUTER JOIN projects p ON 1=1
      LEFT JOIN project_members pm ON p.id = pm.project_id
      WHERE (c.user_id = ? OR pm.user_id = ? OR p.owner_id = ?)
      AND ((c.name LIKE ? OR c.description LIKE ?) OR (p.name LIKE ? OR p.description LIKE ?))
    `).bind(userId, userId, userId, searchTerm, searchTerm, searchTerm, searchTerm).first();

    results.total = (totalCount.calculation_count || 0) + (totalCount.project_count || 0);

    return c.json(successResponse(results, 'Search completed successfully'));

  } catch (error) {
    console.error('Search error:', error);
    return c.json(errorResponse('Search failed', 500), 500);
  }
});

/**
 * 获取系统配置
 */
api.get('/config', (c) => {
  const config = {
    features: {
      calculations: true,
      projects: true,
      collaboration: true,
      export: true,
      apiKeys: true
    },
    limits: {
      calculationsPerUser: 1000,
      projectsPerUser: 50,
      membersPerProject: 20,
      maxFileSize: 10 * 1024 * 1024, // 10MB
      maxRequestSize: 1024 * 1024 // 1MB
    },
    supportedFormats: {
      export: ['json', 'csv', 'xlsx'],
      import: ['json', 'csv']
    },
    version: '1.0.0',
    environment: c.env.ENVIRONMENT || 'development'
  };

  return c.json(successResponse(config, 'Configuration retrieved successfully'));
});

/**
 * 辅助函数：检查用户是否为管理员
 */
async function checkAdminRole(userId, db) {
  try {
    const user = await db.prepare(
      'SELECT subscription_plan FROM users WHERE id = ?'
    ).bind(userId).first();

    return user && (user.subscription_plan === 'premium' || user.subscription_plan === 'admin');
  } catch (error) {
    console.error('Check admin role error:', error);
    return false;
  }
}

export default api;
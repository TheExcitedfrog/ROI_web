import { Hono } from 'hono';
import { nanoid } from 'nanoid';

import { successResponse, errorResponse, validationErrorResponse, paginatedResponse } from '../utils/response.js';
import { validateRequest, validateQuery } from '../utils/validation.js';
import { projectSchema, paginationSchema } from '../utils/validation.js';
import { NotFoundError, UnauthorizedError, ConflictError } from '../middleware/errorHandler.js';
import { userRateLimit } from '../middleware/rateLimit.js';

const projects = new Hono();

/**
 * 获取用户的项目列表
 */
projects.get('/', async (c) => {
  try {
    const userId = c.get('userId');
    const query = validateQuery(c.req.url, paginationSchema);

    if (!query.isValid) {
      return c.json(validationErrorResponse(query.errors), 422);
    }

    const { page, limit, sort = 'updated_at', order = 'desc' } = query.data;
    const offset = (page - 1) * limit;

    // 获取用户的项目（拥有的和参与的）
    const totalResult = await c.env.DB.prepare(`
      SELECT COUNT(*) as total
      FROM (
        SELECT id FROM projects WHERE owner_id = ?
        UNION
        SELECT DISTINCT project_id as id FROM project_members WHERE user_id = ?
      )
    `).bind(userId, userId).first();

    const total = totalResult.total;

    // 获取项目列表
    const projectsList = await c.env.DB.prepare(`
      SELECT p.*, u.name as owner_name,
             CASE WHEN p.owner_id = ? THEN 'owner' ELSE pm.role END as user_role,
             COUNT(DISTINCT pm.user_id) as member_count,
             COUNT(DISTINCT c.id) as calculation_count
      FROM projects p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN project_members pm ON p.id = pm.project_id
      LEFT JOIN calculations c ON p.id = c.project_id
      WHERE p.owner_id = ? OR pm.user_id = ?
      GROUP BY p.id
      ORDER BY p.${sort} ${order.toUpperCase()}
      LIMIT ? OFFSET ?
    `).bind(userId, userId, userId, limit, offset).all();

    // 处理结果
    const processedProjects = projectsList.results.map(project => ({
      id: project.id,
      name: project.name,
      description: project.description,
      status: project.status,
      totalBudget: project.total_budget,
      spentBudget: project.spent_budget,
      userRole: project.user_role,
      ownerName: project.owner_name,
      memberCount: project.member_count,
      calculationCount: project.calculation_count,
      settings: project.settings ? JSON.parse(project.settings) : {},
      createdAt: project.created_at,
      updatedAt: project.updated_at
    }));

    return c.json(paginatedResponse(
      processedProjects,
      page,
      limit,
      total,
      null,
      'Projects retrieved successfully'
    ));

  } catch (error) {
    console.error('Get projects error:', error);
    return c.json(errorResponse('Failed to get projects', 500), 500);
  }
});

/**
 * 创建新项目
 */
projects.post('/', userRateLimit({ max: 10 }), async (c) => {
  try {
    const userId = c.get('userId');
    const body = await c.req.json();
    const validation = validateRequest(projectSchema, body);

    if (!validation.isValid) {
      return c.json(validationErrorResponse(validation.errors), 422);
    }

    const { name, description, total_budget = 0 } = validation.data;
    const projectId = nanoid();

    // 创建项目
    await c.env.DB.prepare(`
      INSERT INTO projects (id, name, description, owner_id, total_budget, spent_budget, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, 'active', datetime('now'), datetime('now'))
    `).bind(projectId, name, description, userId, total_budget, 0).run();

    // 将创建者添加为项目所有者
    await c.env.DB.prepare(`
      INSERT INTO project_members (id, project_id, user_id, role, permissions, joined_at)
      VALUES (?, ?, ?, 'owner', '["read", "write", "delete", "manage_members"]', datetime('now'))
    `).bind(nanoid(), projectId, userId).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, new_values, ip_address, user_agent, created_at)
      VALUES (?, ?, 'create', 'project', ?, ?, ?, ?, datetime('now'))
    `).bind(
      nanoid(),
      userId,
      projectId,
      JSON.stringify(validation.data),
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent')
    ).run();

    // 获取创建的项目
    const createdProject = await c.env.DB.prepare(`
      SELECT p.*, u.name as owner_name
      FROM projects p
      LEFT JOIN users u ON p.owner_id = u.id
      WHERE p.id = ?
    `).bind(projectId).first();

    return c.json(successResponse({
      id: createdProject.id,
      name: createdProject.name,
      description: createdProject.description,
      status: createdProject.status,
      totalBudget: createdProject.total_budget,
      spentBudget: createdProject.spent_budget,
      ownerName: createdProject.owner_name,
      settings: createdProject.settings ? JSON.parse(createdProject.settings) : {},
      createdAt: createdProject.created_at,
      updatedAt: createdProject.updated_at
    }, 'Project created successfully'), 201);

  } catch (error) {
    console.error('Create project error:', error);
    return c.json(errorResponse('Failed to create project', 500), 500);
  }
});

/**
 * 获取单个项目详情
 */
projects.get('/:id', async (c) => {
  try {
    const userId = c.get('userId');
    const projectId = c.req.param('id');

    // 获取项目详情，检查权限
    const project = await c.env.DB.prepare(`
      SELECT p.*, u.name as owner_name,
             CASE WHEN p.owner_id = ? THEN 'owner' ELSE pm.role END as user_role,
             pm.permissions
      FROM projects p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN project_members pm ON p.id = pm.project_id AND pm.user_id = ?
      WHERE p.id = ? AND (p.owner_id = ? OR pm.user_id = ?)
    `).bind(userId, userId, projectId, userId, userId).first();

    if (!project) {
      return c.json(errorResponse('Project not found', 404), 404);
    }

    // 获取项目成员
    const members = await c.env.DB.prepare(`
      SELECT pm.*, u.name, u.email, u.avatar
      FROM project_members pm
      LEFT JOIN users u ON pm.user_id = u.id
      WHERE pm.project_id = ?
      ORDER BY pm.joined_at ASC
    `).bind(projectId).all();

    // 获取项目统计
    const stats = await c.env.DB.prepare(`
      SELECT
        COUNT(DISTINCT c.id) as total_calculations,
        COUNT(DISTINCT CASE WHEN c.status = 'active' THEN c.id END) as active_calculations,
        AVG(c.roi) as average_roi,
        SUM(c.total_cost) as total_cost,
        SUM(c.profit_per_order) as total_profit
      FROM calculations c
      WHERE c.project_id = ?
    `).bind(projectId).first();

    return c.json(successResponse({
      id: project.id,
      name: project.name,
      description: project.description,
      status: project.status,
      totalBudget: project.total_budget,
      spentBudget: project.spent_budget,
      userRole: project.user_role,
      permissions: project.permissions ? JSON.parse(project.permissions) : [],
      ownerName: project.owner_name,
      settings: project.settings ? JSON.parse(project.settings) : {},
      members: members.results.map(member => ({
        id: member.id,
        userId: member.user_id,
        name: member.name,
        email: member.email,
        avatar: member.avatar,
        role: member.role,
        permissions: member.permissions ? JSON.parse(member.permissions) : [],
        joinedAt: member.joined_at
      })),
      stats: {
        totalCalculations: stats.total_calculations || 0,
        activeCalculations: stats.active_calculations || 0,
        averageRoi: stats.average_roi ? parseFloat(stats.average_roi).toFixed(2) : 0,
        totalCost: stats.total_cost || 0,
        totalProfit: stats.total_profit || 0
      },
      createdAt: project.created_at,
      updatedAt: project.updated_at
    }, 'Project retrieved successfully'));

  } catch (error) {
    console.error('Get project error:', error);
    return c.json(errorResponse('Failed to get project', 500), 500);
  }
});

/**
 * 更新项目
 */
projects.put('/:id', userRateLimit({ max: 20 }), async (c) => {
  try {
    const userId = c.get('userId');
    const projectId = c.req.param('id');
    const body = await c.req.json();
    const validation = validateRequest(projectSchema, body);

    if (!validation.isValid) {
      return c.json(validationErrorResponse(validation.errors), 422);
    }

    // 检查项目权限
    const projectMember = await c.env.DB.prepare(`
      SELECT role FROM project_members WHERE project_id = ? AND user_id = ?
    `).bind(projectId, userId).first();

    const projectOwner = await c.env.DB.prepare(
      'SELECT owner_id FROM projects WHERE id = ?'
    ).bind(projectId).first();

    if (!projectMember && projectOwner?.owner_id !== userId) {
      return c.json(errorResponse('Project not found', 404), 404);
    }

    const userRole = projectOwner?.owner_id === userId ? 'owner' : projectMember.role;

    // 只有所有者和管理员可以更新项目信息
    if (!['owner', 'admin'].includes(userRole)) {
      return c.json(errorResponse('Insufficient permissions', 403), 403);
    }

    const { name, description, total_budget } = validation.data;

    // 更新项目
    await c.env.DB.prepare(`
      UPDATE projects SET
        name = ?, description = ?, total_budget = ?, updated_at = datetime('now')
      WHERE id = ?
    `).bind(name, description, total_budget, projectId).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, new_values, ip_address, user_agent, created_at)
      VALUES (?, ?, 'update', 'project', ?, ?, ?, ?, datetime('now'))
    `).bind(
      nanoid(),
      userId,
      projectId,
      JSON.stringify(validation.data),
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent')
    ).run();

    // 获取更新后的项目
    const updatedProject = await c.env.DB.prepare(`
      SELECT * FROM projects WHERE id = ?
    `).bind(projectId).first();

    return c.json(successResponse({
      id: updatedProject.id,
      name: updatedProject.name,
      description: updatedProject.description,
      status: updatedProject.status,
      totalBudget: updatedProject.total_budget,
      spentBudget: updatedProject.spent_budget,
      settings: updatedProject.settings ? JSON.parse(updatedProject.settings) : {},
      createdAt: updatedProject.created_at,
      updatedAt: updatedProject.updated_at
    }, 'Project updated successfully'));

  } catch (error) {
    console.error('Update project error:', error);
    return c.json(errorResponse('Failed to update project', 500), 500);
  }
});

/**
 * 删除项目
 */
projects.delete('/:id', userRateLimit({ max: 5 }), async (c) => {
  try {
    const userId = c.get('userId');
    const projectId = c.req.param('id');

    // 检查项目所有权
    const project = await c.env.DB.prepare(
      'SELECT owner_id FROM projects WHERE id = ?'
    ).bind(projectId).first();

    if (!project) {
      return c.json(errorResponse('Project not found', 404), 404);
    }

    if (project.owner_id !== userId) {
      return c.json(errorResponse('Only project owners can delete projects', 403), 403);
    }

    // 删除项目相关的所有数据
    await c.env.DB.prepare('BEGIN TRANSACTION').run();

    try {
      // 删除项目的计算记录
      await c.env.DB.prepare(
        'DELETE FROM calculations WHERE project_id = ?'
      ).bind(projectId).run();

      // 删除项目成员
      await c.env.DB.prepare(
        'DELETE FROM project_members WHERE project_id = ?'
      ).bind(projectId).run();

      // 删除项目
      await c.env.DB.prepare(
        'DELETE FROM projects WHERE id = ?'
      ).bind(projectId).run();

      await c.env.DB.prepare('COMMIT').run();

    } catch (error) {
      await c.env.DB.prepare('ROLLBACK').run();
      throw error;
    }

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, ip_address, user_agent, created_at)
      VALUES (?, ?, 'delete', 'project', ?, ?, ?, datetime('now'))
    `).bind(
      nanoid(),
      userId,
      projectId,
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent')
    ).run();

    return c.json(successResponse(null, 'Project deleted successfully'));

  } catch (error) {
    console.error('Delete project error:', error);
    return c.json(errorResponse('Failed to delete project', 500), 500);
  }
});

/**
 * 添加项目成员
 */
projects.post('/:id/members', userRateLimit({ max: 20 }), async (c) => {
  try {
    const userId = c.get('userId');
    const projectId = c.req.param('id');
    const body = await c.req.json();
    const { email, role = 'member', permissions = ['read', 'write'] } = body;

    if (!email) {
      return c.json(errorResponse('Email is required', 400), 400);
    }

    // 检查权限
    const projectMember = await c.env.DB.prepare(`
      SELECT role FROM project_members WHERE project_id = ? AND user_id = ?
    `).bind(projectId, userId).first();

    const projectOwner = await c.env.DB.prepare(
      'SELECT owner_id FROM projects WHERE id = ?'
    ).bind(projectId).first();

    const userRole = projectOwner?.owner_id === userId ? 'owner' : projectMember?.role;

    // 只有所有者和管理员可以添加成员
    if (!['owner', 'admin'].includes(userRole)) {
      return c.json(errorResponse('Insufficient permissions', 403), 403);
    }

    // 查找要添加的用户
    const userToAdd = await c.env.DB.prepare(
      'SELECT id, name, email FROM users WHERE email = ?'
    ).bind(email).first();

    if (!userToAdd) {
      return c.json(errorResponse('User not found', 404), 404);
    }

    // 检查用户是否已经是项目成员
    const existingMember = await c.env.DB.prepare(
      'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?'
    ).bind(projectId, userToAdd.id).first();

    if (existingMember) {
      return c.json(errorResponse('User is already a project member', 409), 409);
    }

    // 添加项目成员
    await c.env.DB.prepare(`
      INSERT INTO project_members (id, project_id, user_id, role, permissions, joined_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).bind(nanoid(), projectId, userToAdd.id, role, JSON.stringify(permissions)).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, new_values, ip_address, user_agent, created_at)
      VALUES (?, ?, 'add_member', 'project', ?, ?, ?, ?, datetime('now'))
    `).bind(
      nanoid(),
      userId,
      projectId,
      JSON.stringify({ userId: userToAdd.id, email, role }),
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent')
    ).run();

    return c.json(successResponse({
      id: userToAdd.id,
      name: userToAdd.name,
      email: userToAdd.email,
      role,
      permissions,
      addedAt: new Date().toISOString()
    }, 'Member added successfully'), 201);

  } catch (error) {
    console.error('Add project member error:', error);
    return c.json(errorResponse('Failed to add project member', 500), 500);
  }
});

/**
 * 移除项目成员
 */
projects.delete('/:id/members/:memberId', userRateLimit({ max: 10 }), async (c) => {
  try {
    const userId = c.get('userId');
    const projectId = c.req.param('id');
    const memberId = c.req.param('memberId');

    // 检查权限
    const projectMember = await c.env.DB.prepare(`
      SELECT role FROM project_members WHERE project_id = ? AND user_id = ?
    `).bind(projectId, userId).first();

    const projectOwner = await c.env.DB.prepare(
      'SELECT owner_id FROM projects WHERE id = ?'
    ).bind(projectId).first();

    const userRole = projectOwner?.owner_id === userId ? 'owner' : projectMember?.role;

    // 只有所有者和管理员可以移除成员，或者用户可以移除自己
    if (!['owner', 'admin'].includes(userRole) && memberId !== userId) {
      return c.json(errorResponse('Insufficient permissions', 403), 403);
    }

    // 不能移除项目所有者
    if (memberId === projectOwner?.owner_id) {
      return c.json(errorResponse('Cannot remove project owner', 400), 400);
    }

    // 移除成员
    await c.env.DB.prepare(
      'DELETE FROM project_members WHERE project_id = ? AND user_id = ?'
    ).bind(projectId, memberId).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, new_values, ip_address, user_agent, created_at)
      VALUES (?, ?, 'remove_member', 'project', ?, ?, ?, ?, datetime('now'))
    `).bind(
      nanoid(),
      userId,
      projectId,
      JSON.stringify({ memberId }),
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent')
    ).run();

    return c.json(successResponse(null, 'Member removed successfully'));

  } catch (error) {
    console.error('Remove project member error:', error);
    return c.json(errorResponse('Failed to remove project member', 500), 500);
  }
});

/**
 * 更新项目设置
 */
projects.put('/:id/settings', userRateLimit({ max: 20 }), async (c) => {
  try {
    const userId = c.get('userId');
    const projectId = c.req.param('id');
    const body = await c.req.json();

    // 检查权限
    const projectMember = await c.env.DB.prepare(`
      SELECT role FROM project_members WHERE project_id = ? AND user_id = ?
    `).bind(projectId, userId).first();

    const projectOwner = await c.env.DB.prepare(
      'SELECT owner_id FROM projects WHERE id = ?'
    ).bind(projectId).first();

    const userRole = projectOwner?.owner_id === userId ? 'owner' : projectMember?.role;

    // 只有所有者和管理员可以更新设置
    if (!['owner', 'admin'].includes(userRole)) {
      return c.json(errorResponse('Insufficient permissions', 403), 403);
    }

    // 更新项目设置
    await c.env.DB.prepare(`
      UPDATE projects SET settings = ?, updated_at = datetime('now') WHERE id = ?
    `).bind(JSON.stringify(body), projectId).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, new_values, ip_address, user_agent, created_at)
      VALUES (?, ?, 'update_settings', 'project', ?, ?, ?, ?, datetime('now'))
    `).bind(
      nanoid(),
      userId,
      projectId,
      JSON.stringify(body),
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent')
    ).run();

    return c.json(successResponse(body, 'Project settings updated successfully'));

  } catch (error) {
    console.error('Update project settings error:', error);
    return c.json(errorResponse('Failed to update project settings', 500), 500);
  }
});

export default projects;
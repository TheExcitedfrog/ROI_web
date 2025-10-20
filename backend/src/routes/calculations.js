import { Hono } from 'hono';
import { calculateROI } from '../../../shared/calculator/roiCalculator.js';
import { nanoid } from 'nanoid';

import { successResponse, errorResponse, validationErrorResponse, paginatedResponse } from '../utils/response.js';
import { validateRequest, validateQuery } from '../utils/validation.js';
import { calculationSchema, paginationSchema } from '../utils/validation.js';
import { NotFoundError, UnauthorizedError } from '../middleware/errorHandler.js';
import { userRateLimit } from '../middleware/rateLimit.js';
import { validateCalculatorParams } from '../../../shared/utils/validators.js';

const calculations = new Hono();

/**
 * 获取用户的计算列表
 */
calculations.get('/', async (c) => {
  try {
    const userId = c.get('userId');
    const query = validateQuery(c.req.url, paginationSchema);

    if (!query.isValid) {
      return c.json(validationErrorResponse(query.errors), 422);
    }

    const { page, limit, sort = 'created_at', order = 'desc' } = query.data;
    const offset = (page - 1) * limit;

    // 获取用户有权访问的计算（个人计算 + 项目计算）
    const totalResult = await c.env.DB.prepare(`
      SELECT COUNT(*) as total
      FROM calculations c
      LEFT JOIN projects p ON c.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id
      WHERE c.user_id = ? OR pm.user_id = ?
    `).bind(userId, userId).first();

    const total = totalResult.total;

    // 获取计算列表
    const calculationsList = await c.env.DB.prepare(`
      SELECT c.*, p.name as project_name, u.name as user_name
      FROM calculations c
      LEFT JOIN projects p ON c.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.user_id = ? OR pm.user_id = ?
      ORDER BY c.${sort} ${order.toUpperCase()}
      LIMIT ? OFFSET ?
    `).bind(userId, userId, limit, offset).all();

    // 处理结果
    const processedCalculations = calculationsList.results.map(calc => ({
      id: calc.id,
      name: calc.name,
      description: calc.description,
      salePrice: calc.sale_price,
      totalCost: calc.total_cost,
      platformFee: calc.platform_fee,
      platformRate: calc.platform_rate,
      estimatedReturnRate: calc.estimated_return_rate,
      baseShippingFee: calc.base_shipping_fee,
      adCost: calc.ad_cost,
      orderCount: calc.order_count,
      roi: calc.roi,
      profitPerOrder: calc.profit_per_order,
      actualRevenue: calc.actual_revenue,
      status: calc.status,
      projectName: calc.project_name,
      userName: calc.user_name,
      tags: calc.tags ? JSON.parse(calc.tags) : [],
      createdAt: calc.created_at,
      updatedAt: calc.updated_at
    }));

    return c.json(paginatedResponse(
      processedCalculations,
      page,
      limit,
      total,
      null,
      'Calculations retrieved successfully'
    ));

  } catch (error) {
    console.error('Get calculations error:', error);
    return c.json(errorResponse('Failed to get calculations', 500), 500);
  }
});

/**
 * 创建新的计算
 */
calculations.post('/', userRateLimit({ max: 30 }), async (c) => {
  try {
    const userId = c.get('userId');
    const body = await c.req.json();
    const validation = validateRequest(calculationSchema, body);

    if (!validation.isValid) {
      return c.json(validationErrorResponse(validation.errors), 422);
    }

    const {
      name,
      description,
      sale_price,
      total_cost,
      platform_fee = 0,
      platform_rate = 0,
      estimated_return_rate = 0,
      base_shipping_fee = 0,
      ad_cost = 0,
      order_count = 1,
      project_id,
      tags = []
    } = validation.data;

    // 验证项目权限（如果指定了项目ID）
    if (project_id) {
      const projectMember = await c.env.DB.prepare(`
        SELECT role FROM project_members WHERE project_id = ? AND user_id = ?
      `).bind(project_id, userId).first();

      if (!projectMember) {
        return c.json(errorResponse('You do not have access to this project', 403), 403);
      }
    }

    // 验证计算参数并计算ROI
    const calcParams = {
      salePrice: sale_price,
      totalCost: total_cost,
      adCost: ad_cost,
      orderCount: order_count,
      estimatedReturnRate: estimated_return_rate,
      baseShippingFee: base_shipping_fee,
      platformRate: platform_rate,
      platformFee: platform_fee
    };

    const calcValidation = validateCalculatorParams(calcParams);
    if (!calcValidation.valid) {
      return c.json(validationErrorResponse(calcValidation.errors), 422);
    }

    const result = calculateROI(calcValidation.params);

    const calculationId = nanoid();

    // 创建计算记录
    await c.env.DB.prepare(`
      INSERT INTO calculations (
        id, user_id, project_id, name, description, sale_price, total_cost,
        platform_fee, platform_rate, estimated_return_rate, base_shipping_fee,
        ad_cost, order_count, roi, profit_per_order, actual_revenue,
        status, tags, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now')
      )
    `).bind(
      calculationId,
      userId,
      project_id || null,
      name,
      description || null,
      sale_price,
      total_cost,
      platform_fee,
      platform_rate,
      estimated_return_rate,
      base_shipping_fee,
      ad_cost,
      order_count,
      result.roi,
      result.profitPerOrder,
      result.actualRevenue,
      'active',
      JSON.stringify(tags)
    ).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, new_values, ip_address, user_agent, created_at)
      VALUES (?, ?, 'create', 'calculation', ?, ?, ?, ?, datetime('now'))
    `).bind(
      nanoid(),
      userId,
      calculationId,
      JSON.stringify(validation.data),
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent')
    ).run();

    // 获取创建的计算
    const createdCalculation = await c.env.DB.prepare(`
      SELECT c.*, p.name as project_name
      FROM calculations c
      LEFT JOIN projects p ON c.project_id = p.id
      WHERE c.id = ?
    `).bind(calculationId).first();

    return c.json(successResponse({
      id: createdCalculation.id,
      name: createdCalculation.name,
      description: createdCalculation.description,
      salePrice: createdCalculation.sale_price,
      totalCost: createdCalculation.total_cost,
      platformFee: createdCalculation.platform_fee,
      platformRate: createdCalculation.platform_rate,
      estimatedReturnRate: createdCalculation.estimated_return_rate,
      baseShippingFee: createdCalculation.base_shipping_fee,
      adCost: createdCalculation.ad_cost,
      orderCount: createdCalculation.order_count,
      roi: createdCalculation.roi,
      profitPerOrder: createdCalculation.profit_per_order,
      actualRevenue: createdCalculation.actual_revenue,
      status: createdCalculation.status,
      projectName: createdCalculation.project_name,
      tags: JSON.parse(createdCalculation.tags || '[]'),
      createdAt: createdCalculation.created_at,
      updatedAt: createdCalculation.updated_at,
      // 详细的计算结果
      calculationResult: result
    }, 'Calculation created successfully'), 201);

  } catch (error) {
    console.error('Create calculation error:', error);
    return c.json(errorResponse('Failed to create calculation', 500), 500);
  }
});

/**
 * 获取单个计算详情
 */
calculations.get('/:id', async (c) => {
  try {
    const userId = c.get('userId');
    const calculationId = c.req.param('id');

    // 获取计算详情，检查权限
    const calculation = await c.env.DB.prepare(`
      SELECT c.*, p.name as project_name, u.name as user_name
      FROM calculations c
      LEFT JOIN projects p ON c.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.id = ? AND (c.user_id = ? OR pm.user_id = ?)
    `).bind(calculationId, userId, userId).first();

    if (!calculation) {
      return c.json(errorResponse('Calculation not found', 404), 404);
    }

    return c.json(successResponse({
      id: calculation.id,
      name: calculation.name,
      description: calculation.description,
      salePrice: calculation.sale_price,
      totalCost: calculation.total_cost,
      platformFee: calculation.platform_fee,
      platformRate: calculation.platform_rate,
      estimatedReturnRate: calculation.estimated_return_rate,
      baseShippingFee: calculation.base_shipping_fee,
      adCost: calculation.ad_cost,
      orderCount: calculation.order_count,
      roi: calculation.roi,
      profitPerOrder: calculation.profit_per_order,
      actualRevenue: calculation.actual_revenue,
      status: calculation.status,
      projectName: calculation.project_name,
      userName: calculation.user_name,
      tags: calculation.tags ? JSON.parse(calculation.tags) : [],
      metadata: calculation.metadata ? JSON.parse(calculation.metadata) : {},
      createdAt: calculation.created_at,
      updatedAt: calculation.updated_at
    }, 'Calculation retrieved successfully'));

  } catch (error) {
    console.error('Get calculation error:', error);
    return c.json(errorResponse('Failed to get calculation', 500), 500);
  }
});

/**
 * 更新计算
 */
calculations.put('/:id', userRateLimit({ max: 20 }), async (c) => {
  try {
    const userId = c.get('userId');
    const calculationId = c.req.param('id');
    const body = await c.req.json();
    const validation = validateRequest(calculationSchema, body);

    if (!validation.isValid) {
      return c.json(validationErrorResponse(validation.errors), 422);
    }

    // 检查计算是否存在且用户有权限
    const existingCalculation = await c.env.DB.prepare(
      'SELECT user_id, project_id FROM calculations WHERE id = ?'
    ).bind(calculationId).first();

    if (!existingCalculation) {
      return c.json(errorResponse('Calculation not found', 404), 404);
    }

    // 检查权限（只有创建者或项目成员可以更新）
    if (existingCalculation.user_id !== userId) {
      if (existingCalculation.project_id) {
        const projectMember = await c.env.DB.prepare(`
          SELECT role FROM project_members WHERE project_id = ? AND user_id = ?
        `).bind(existingCalculation.project_id, userId).first();

        if (!projectMember || !['owner', 'admin', 'editor'].includes(projectMember.role)) {
          return c.json(errorResponse('Insufficient permissions', 403), 403);
        }
      } else {
        return c.json(errorResponse('Insufficient permissions', 403), 403);
      }
    }

    const {
      name,
      description,
      sale_price,
      total_cost,
      platform_fee,
      platform_rate,
      estimated_return_rate,
      base_shipping_fee,
      ad_cost,
      order_count,
      tags
    } = validation.data;

    // 验证计算参数并重新计算ROI
    const calcParams = {
      salePrice: sale_price,
      totalCost: total_cost,
      adCost: ad_cost,
      orderCount: order_count,
      estimatedReturnRate: estimated_return_rate,
      baseShippingFee: base_shipping_fee,
      platformRate: platform_rate,
      platformFee: platform_fee
    };

    const calcValidation = validateCalculatorParams(calcParams);
    if (!calcValidation.valid) {
      return c.json(validationErrorResponse(calcValidation.errors), 422);
    }

    const result = calculateROI(calcValidation.params);

    // 更新计算记录
    await c.env.DB.prepare(`
      UPDATE calculations SET
        name = ?, description = ?, sale_price = ?, total_cost = ?, platform_fee = ?,
        platform_rate = ?, estimated_return_rate = ?, base_shipping_fee = ?,
        ad_cost = ?, order_count = ?, roi = ?, profit_per_order = ?,
        actual_revenue = ?, tags = ?, updated_at = datetime('now')
      WHERE id = ?
    `).bind(
      name,
      description || null,
      sale_price,
      total_cost,
      platform_fee,
      platform_rate,
      estimated_return_rate,
      base_shipping_fee,
      ad_cost,
      order_count,
      result.roi,
      result.profitPerOrder,
      result.actualRevenue,
      JSON.stringify(tags),
      calculationId
    ).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, new_values, ip_address, user_agent, created_at)
      VALUES (?, ?, 'update', 'calculation', ?, ?, ?, ?, datetime('now'))
    `).bind(
      nanoid(),
      userId,
      calculationId,
      JSON.stringify(validation.data),
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent')
    ).run();

    // 获取更新后的计算
    const updatedCalculation = await c.env.DB.prepare(`
      SELECT * FROM calculations WHERE id = ?
    `).bind(calculationId).first();

    return c.json(successResponse({
      id: updatedCalculation.id,
      name: updatedCalculation.name,
      description: updatedCalculation.description,
      salePrice: updatedCalculation.sale_price,
      totalCost: updatedCalculation.total_cost,
      platformFee: updatedCalculation.platform_fee,
      platformRate: updatedCalculation.platform_rate,
      estimatedReturnRate: updatedCalculation.estimated_return_rate,
      baseShippingFee: updatedCalculation.base_shipping_fee,
      adCost: updatedCalculation.ad_cost,
      orderCount: updatedCalculation.order_count,
      roi: updatedCalculation.roi,
      profitPerOrder: updatedCalculation.profit_per_order,
      actualRevenue: updatedCalculation.actual_revenue,
      status: updatedCalculation.status,
      tags: JSON.parse(updatedCalculation.tags || '[]'),
      createdAt: updatedCalculation.created_at,
      updatedAt: updatedCalculation.updated_at,
      calculationResult: result
    }, 'Calculation updated successfully'));

  } catch (error) {
    console.error('Update calculation error:', error);
    return c.json(errorResponse('Failed to update calculation', 500), 500);
  }
});

/**
 * 删除计算
 */
calculations.delete('/:id', userRateLimit({ max: 10 }), async (c) => {
  try {
    const userId = c.get('userId');
    const calculationId = c.req.param('id');

    // 检查计算是否存在且用户有权限
    const existingCalculation = await c.env.DB.prepare(
      'SELECT user_id, project_id FROM calculations WHERE id = ?'
    ).bind(calculationId).first();

    if (!existingCalculation) {
      return c.json(errorResponse('Calculation not found', 404), 404);
    }

    // 检查权限
    if (existingCalculation.user_id !== userId) {
      if (existingCalculation.project_id) {
        const projectMember = await c.env.DB.prepare(`
          SELECT role FROM project_members WHERE project_id = ? AND user_id = ?
        `).bind(existingCalculation.project_id, userId).first();

        if (!projectMember || !['owner', 'admin'].includes(projectMember.role)) {
          return c.json(errorResponse('Insufficient permissions', 403), 403);
        }
      } else {
        return c.json(errorResponse('Insufficient permissions', 403), 403);
      }
    }

    // 删除计算记录
    await c.env.DB.prepare(
      'DELETE FROM calculations WHERE id = ?'
    ).bind(calculationId).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, ip_address, user_agent, created_at)
      VALUES (?, ?, 'delete', 'calculation', ?, ?, ?, datetime('now'))
    `).bind(
      nanoid(),
      userId,
      calculationId,
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent')
    ).run();

    return c.json(successResponse(null, 'Calculation deleted successfully'));

  } catch (error) {
    console.error('Delete calculation error:', error);
    return c.json(errorResponse('Failed to delete calculation', 500), 500);
  }
});

/**
 * 复制计算
 */
calculations.post('/:id/duplicate', userRateLimit({ max: 10 }), async (c) => {
  try {
    const userId = c.get('userId');
    const originalCalculationId = c.req.param('id');
    const body = await c.req.json();
    const { name = null } = body;

    // 获取原始计算
    const originalCalculation = await c.env.DB.prepare(`
      SELECT c.*, p.name as project_name
      FROM calculations c
      LEFT JOIN projects p ON c.project_id = p.id
      LEFT JOIN project_members pm ON p.id = pm.project_id
      WHERE c.id = ? AND (c.user_id = ? OR pm.user_id = ?)
    `).bind(originalCalculationId, userId, userId).first();

    if (!originalCalculation) {
      return c.json(errorResponse('Original calculation not found', 404), 404);
    }

    const newCalculationId = nanoid();
    const duplicateName = name || `${originalCalculation.name} (副本)`;

    // 创建副本
    await c.env.DB.prepare(`
      INSERT INTO calculations (
        id, user_id, project_id, name, description, sale_price, total_cost,
        platform_fee, platform_rate, estimated_return_rate, base_shipping_fee,
        ad_cost, order_count, roi, profit_per_order, actual_revenue,
        status, tags, created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now')
      )
    `).bind(
      newCalculationId,
      userId,
      originalCalculation.project_id,
      duplicateName,
      originalCalculation.description,
      originalCalculation.sale_price,
      originalCalculation.total_cost,
      originalCalculation.platform_fee,
      originalCalculation.platform_rate,
      originalCalculation.estimated_return_rate,
      originalCalculation.base_shipping_fee,
      originalCalculation.ad_cost,
      originalCalculation.order_count,
      originalCalculation.roi,
      originalCalculation.profit_per_order,
      originalCalculation.actual_revenue,
      'active',
      originalCalculation.tags
    ).run();

    // 记录审计日志
    await c.env.DB.prepare(`
      INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, new_values, ip_address, user_agent, created_at)
      VALUES (?, ?, 'duplicate', 'calculation', ?, ?, ?, ?, datetime('now'))
    `).bind(
      nanoid(),
      userId,
      newCalculationId,
      JSON.stringify({ originalId: originalCalculationId, name: duplicateName }),
      c.req.header('CF-Connecting-IP'),
      c.req.header('User-Agent')
    ).run();

    // 获取创建的副本
    const duplicatedCalculation = await c.env.DB.prepare(`
      SELECT * FROM calculations WHERE id = ?
    `).bind(newCalculationId).first();

    return c.json(successResponse({
      id: duplicatedCalculation.id,
      name: duplicatedCalculation.name,
      description: duplicatedCalculation.description,
      salePrice: duplicatedCalculation.sale_price,
      totalCost: duplicatedCalculation.total_cost,
      platformFee: duplicatedCalculation.platform_fee,
      platformRate: duplicatedCalculation.platform_rate,
      estimatedReturnRate: duplicatedCalculation.estimated_return_rate,
      baseShippingFee: duplicatedCalculation.base_shipping_fee,
      adCost: duplicatedCalculation.ad_cost,
      orderCount: duplicatedCalculation.order_count,
      roi: duplicatedCalculation.roi,
      profitPerOrder: duplicatedCalculation.profit_per_order,
      actualRevenue: duplicatedCalculation.actual_revenue,
      status: duplicatedCalculation.status,
      tags: JSON.parse(duplicatedCalculation.tags || '[]'),
      createdAt: duplicatedCalculation.created_at,
      updatedAt: duplicatedCalculation.updated_at
    }, 'Calculation duplicated successfully'), 201);

  } catch (error) {
    console.error('Duplicate calculation error:', error);
    return c.json(errorResponse('Failed to duplicate calculation', 500), 500);
  }
});

export default calculations;
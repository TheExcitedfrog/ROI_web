/**
 * 标准化API响应工具函数
 */

/**
 * 成功响应
 * @param {*} data 响应数据
 * @param {string} message 成功消息
 * @param {Object} meta 额外的元数据
 * @returns {Object} 标准化的成功响应
 */
export const successResponse = (data = null, message = 'Success', meta = {}) => {
  return {
    success: true,
    message,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta
    }
  };
};

/**
 * 错误响应
 * @param {string} message 错误消息
 * @param {number} code 错误代码
 * @param {Object} details 错误详情
 * @returns {Object} 标准化的错误响应
 */
export const errorResponse = (message = 'Internal Server Error', code = 500, details = null) => {
  return {
    success: false,
    error: {
      message,
      code,
      details,
      timestamp: new Date().toISOString()
    }
  };
};

/**
 * 分页响应
 * @param {Array} items 数据项
 * @param {number} page 当前页码
 * @param {number} limit 每页数量
 * @param {number} total 总数量
 * @param {*} data 额外数据
 * @param {string} message 成功消息
 * @returns {Object} 标准化的分页响应
 */
export const paginatedResponse = (items, page, limit, total, data = null, message = 'Success') => {
  const totalPages = Math.ceil(total / limit);
  const hasNext = page < totalPages;
  const hasPrev = page > 1;

  return {
    success: true,
    message,
    data: data || items,
    pagination: {
      currentPage: page,
      perPage: limit,
      totalItems: total,
      totalPages,
      hasNext,
      hasPrev,
      hasNextPage: hasNext,
      hasPrevPage: hasPrev
    },
    meta: {
      timestamp: new Date().toISOString()
    }
  };
};

/**
 * 验证错误响应
 * @param {Array|Object} errors 验证错误信息
 * @param {string} message 错误消息
 * @returns {Object} 标准化的验证错误响应
 */
export const validationErrorResponse = (errors, message = 'Validation Error') => {
  return {
    success: false,
    error: {
      message,
      code: 422,
      type: 'validation',
      errors: Array.isArray(errors) ? errors : [errors],
      timestamp: new Date().toISOString()
    }
  };
};

/**
 * 认证错误响应
 * @param {string} message 错误消息
 * @returns {Object} 标准化的认证错误响应
 */
export const authErrorResponse = (message = 'Authentication required') => {
  return {
    success: false,
    error: {
      message,
      code: 401,
      type: 'authentication',
      timestamp: new Date().toISOString()
    }
  };
};

/**
 * 权限错误响应
 * @param {string} message 错误消息
 * @returns {Object} 标准化的权限错误响应
 */
export const permissionErrorResponse = (message = 'Insufficient permissions') => {
  return {
    success: false,
    error: {
      message,
      code: 403,
      type: 'authorization',
      timestamp: new Date().toISOString()
    }
  };
};

/**
 * 资源未找到错误响应
 * @param {string} resource 资源名称
 * @returns {Object} 标准化的未找到错误响应
 */
export const notFoundResponse = (resource = 'Resource') => {
  return {
    success: false,
    error: {
      message: `${resource} not found`,
      code: 404,
      type: 'not_found',
      timestamp: new Date().toISOString()
    }
  };
};
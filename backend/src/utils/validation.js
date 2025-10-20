/**
 * 简化的数据验证工具函数
 * 替代 joi 库以兼容 Cloudflare Workers 环境
 */

/**
 * 验证邮箱格式
 */
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * 验证手机号格式
 */
const validatePhone = (phone) => {
  const phoneRegex = /^1[3-9]\d{9}$/;
  return phoneRegex.test(phone);
};

/**
 * 验证UUID格式
 */
const validateUUID = (uuid) => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

/**
 * 验证用户注册数据
 */
export const validateUserRegistration = (data) => {
  const errors = [];
  const result = {};

  // 验证邮箱
  if (!data.email || typeof data.email !== 'string') {
    errors.push({ field: 'email', message: '邮箱是必填项' });
  } else if (!validateEmail(data.email)) {
    errors.push({ field: 'email', message: '邮箱格式不正确' });
  } else {
    result.email = data.email.toLowerCase().trim();
  }

  // 验证密码
  if (!data.password || typeof data.password !== 'string') {
    errors.push({ field: 'password', message: '密码是必填项' });
  } else if (data.password.length < 6) {
    errors.push({ field: 'password', message: '密码长度至少6个字符' });
  } else if (data.password.length > 20) {
    errors.push({ field: 'password', message: '密码长度最多20个字符' });
  } else {
    result.password = data.password;
  }

  // 验证姓名（可选）
  if (data.name !== undefined) {
    if (typeof data.name !== 'string') {
      errors.push({ field: 'name', message: '姓名必须是字符串' });
    } else if (data.name.length < 2) {
      errors.push({ field: 'name', message: '姓名长度至少2个字符' });
    } else if (data.name.length > 50) {
      errors.push({ field: 'name', message: '姓名长度最多50个字符' });
    } else {
      result.name = data.name.trim();
    }
  }

  // 验证手机号（可选）
  if (data.phone !== undefined && data.phone !== '') {
    if (typeof data.phone !== 'string') {
      errors.push({ field: 'phone', message: '手机号必须是字符串' });
    } else if (!validatePhone(data.phone)) {
      errors.push({ field: 'phone', message: '手机号格式不正确' });
    } else {
      result.phone = data.phone;
    }
  }

  // 验证公司（可选）
  if (data.company !== undefined && data.company !== '') {
    if (typeof data.company !== 'string') {
      errors.push({ field: 'company', message: '公司名称必须是字符串' });
    } else if (data.company.length > 100) {
      errors.push({ field: 'company', message: '公司名称最多100个字符' });
    } else {
      result.company = data.company.trim();
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: errors.length === 0 ? result : null
  };
};

/**
 * 验证用户登录数据
 */
export const validateUserLogin = (data) => {
  const errors = [];
  const result = {};

  // 验证邮箱
  if (!data.email || typeof data.email !== 'string') {
    errors.push({ field: 'email', message: '邮箱是必填项' });
  } else if (!validateEmail(data.email)) {
    errors.push({ field: 'email', message: '邮箱格式不正确' });
  } else {
    result.email = data.email.toLowerCase().trim();
  }

  // 验证密码
  if (!data.password || typeof data.password !== 'string') {
    errors.push({ field: 'password', message: '密码是必填项' });
  } else {
    result.password = data.password;
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: errors.length === 0 ? result : null
  };
};

/**
 * 验证ROI计算数据
 */
export const validateCalculation = (data) => {
  const errors = [];
  const result = {};

  // 验证计算名称
  if (!data.name || typeof data.name !== 'string') {
    errors.push({ field: 'name', message: '计算名称是必填项' });
  } else if (data.name.trim().length === 0) {
    errors.push({ field: 'name', message: '计算名称不能为空' });
  } else if (data.name.length > 100) {
    errors.push({ field: 'name', message: '计算名称最多100个字符' });
  } else {
    result.name = data.name.trim();
  }

  // 验证描述（可选）
  if (data.description !== undefined) {
    if (typeof data.description !== 'string') {
      errors.push({ field: 'description', message: '描述必须是字符串' });
    } else if (data.description.length > 500) {
      errors.push({ field: 'description', message: '描述最多500个字符' });
    } else {
      result.description = data.description.trim();
    }
  }

  // 验证销售价
  if (data.sale_price === undefined || data.sale_price === null) {
    errors.push({ field: 'sale_price', message: '销售价是必填项' });
  } else if (isNaN(data.sale_price) || Number(data.sale_price) <= 0) {
    errors.push({ field: 'sale_price', message: '销售价必须大于0' });
  } else {
    result.sale_price = Math.round(Number(data.sale_price) * 100) / 100; // 保留2位小数
  }

  // 验证总成本
  if (data.total_cost === undefined || data.total_cost === null) {
    errors.push({ field: 'total_cost', message: '总成本是必填项' });
  } else if (isNaN(data.total_cost) || Number(data.total_cost) <= 0) {
    errors.push({ field: 'total_cost', message: '总成本必须大于0' });
  } else {
    result.total_cost = Math.round(Number(data.total_cost) * 100) / 100;
  }

  // 验证平台费用（可选）
  if (data.platform_fee !== undefined && data.platform_fee !== null) {
    if (isNaN(data.platform_fee) || Number(data.platform_fee) < 0) {
      errors.push({ field: 'platform_fee', message: '平台费用不能为负数' });
    } else {
      result.platform_fee = Math.round(Number(data.platform_fee) * 100) / 100;
    }
  } else {
    result.platform_fee = 0;
  }

  // 验证平台扣点率（可选）
  if (data.platform_rate !== undefined && data.platform_rate !== null) {
    if (isNaN(data.platform_rate) || Number(data.platform_rate) < 0 || Number(data.platform_rate) > 100) {
      errors.push({ field: 'platform_rate', message: '平台扣点率必须在0-100%之间' });
    } else {
      result.platform_rate = Math.round(Number(data.platform_rate) * 100) / 100;
    }
  } else {
    result.platform_rate = 0;
  }

  // 验证退货率（可选）
  if (data.estimated_return_rate !== undefined && data.estimated_return_rate !== null) {
    if (isNaN(data.estimated_return_rate) || Number(data.estimated_return_rate) < 0 || Number(data.estimated_return_rate) > 100) {
      errors.push({ field: 'estimated_return_rate', message: '退货率必须在0-100%之间' });
    } else {
      result.estimated_return_rate = Math.round(Number(data.estimated_return_rate) * 100) / 100;
    }
  } else {
    result.estimated_return_rate = 0;
  }

  // 验证基础运费（可选）
  if (data.base_shipping_fee !== undefined && data.base_shipping_fee !== null) {
    if (isNaN(data.base_shipping_fee) || Number(data.base_shipping_fee) < 0) {
      errors.push({ field: 'base_shipping_fee', message: '基础运费不能为负数' });
    } else {
      result.base_shipping_fee = Math.round(Number(data.base_shipping_fee) * 100) / 100;
    }
  } else {
    result.base_shipping_fee = 0;
  }

  // 验证广告费（可选）
  if (data.ad_cost !== undefined && data.ad_cost !== null) {
    if (isNaN(data.ad_cost) || Number(data.ad_cost) < 0) {
      errors.push({ field: 'ad_cost', message: '广告费不能为负数' });
    } else {
      result.ad_cost = Math.round(Number(data.ad_cost) * 100) / 100;
    }
  } else {
    result.ad_cost = 0;
  }

  // 验证订单数（可选）
  if (data.order_count !== undefined && data.order_count !== null) {
    if (isNaN(data.order_count) || Number(data.order_count) < 1 || !Number.isInteger(Number(data.order_count))) {
      errors.push({ field: 'order_count', message: '订单数必须是大于0的整数' });
    } else {
      result.order_count = Number(data.order_count);
    }
  } else {
    result.order_count = 1;
  }

  // 验证项目ID（可选）
  if (data.project_id !== undefined && data.project_id !== null && data.project_id !== '') {
    if (typeof data.project_id !== 'string' || !validateUUID(data.project_id)) {
      errors.push({ field: 'project_id', message: '项目ID格式不正确' });
    } else {
      result.project_id = data.project_id;
    }
  }

  // 验证标签（可选）
  if (data.tags !== undefined && data.tags !== null) {
    if (!Array.isArray(data.tags)) {
      errors.push({ field: 'tags', message: '标签必须是数组' });
    } else if (data.tags.length > 10) {
      errors.push({ field: 'tags', message: '标签最多10个' });
    } else {
      const validTags = data.tags
        .filter(tag => typeof tag === 'string' && tag.length <= 20)
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0);

      if (validTags.length !== data.tags.length) {
        errors.push({ field: 'tags', message: '每个标签必须是1-20个字符的字符串' });
      } else {
        result.tags = validTags;
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: errors.length === 0 ? result : null
  };
};

/**
 * 验证项目数据
 */
export const validateProject = (data) => {
  const errors = [];
  const result = {};

  // 验证项目名称
  if (!data.name || typeof data.name !== 'string') {
    errors.push({ field: 'name', message: '项目名称是必填项' });
  } else if (data.name.trim().length === 0) {
    errors.push({ field: 'name', message: '项目名称不能为空' });
  } else if (data.name.length > 100) {
    errors.push({ field: 'name', message: '项目名称最多100个字符' });
  } else {
    result.name = data.name.trim();
  }

  // 验证描述（可选）
  if (data.description !== undefined) {
    if (typeof data.description !== 'string') {
      errors.push({ field: 'description', message: '项目描述必须是字符串' });
    } else if (data.description.length > 1000) {
      errors.push({ field: 'description', message: '项目描述最多1000个字符' });
    } else {
      result.description = data.description.trim();
    }
  }

  // 验证总预算（可选）
  if (data.total_budget !== undefined && data.total_budget !== null) {
    if (isNaN(data.total_budget) || Number(data.total_budget) < 0) {
      errors.push({ field: 'total_budget', message: '总预算不能为负数' });
    } else {
      result.total_budget = Math.round(Number(data.total_budget) * 100) / 100;
    }
  } else {
    result.total_budget = 0;
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: errors.length === 0 ? result : null
  };
};

/**
 * 验证分页参数
 */
export const validatePagination = (data) => {
  const errors = [];
  const result = {};

  // 验证页码
  if (data.page !== undefined && data.page !== null) {
    if (isNaN(data.page) || Number(data.page) < 1 || !Number.isInteger(Number(data.page))) {
      errors.push({ field: 'page', message: '页码必须是大于0的整数' });
    } else {
      result.page = Number(data.page);
    }
  } else {
    result.page = 1;
  }

  // 验证每页数量
  if (data.limit !== undefined && data.limit !== null) {
    if (isNaN(data.limit) || Number(data.limit) < 1 || Number(data.limit) > 100 || !Number.isInteger(Number(data.limit))) {
      errors.push({ field: 'limit', message: '每页数量必须是1-100之间的整数' });
    } else {
      result.limit = Number(data.limit);
    }
  } else {
    result.limit = 20;
  }

  // 验证排序字段（可选）
  if (data.sort !== undefined && data.sort !== null) {
    if (typeof data.sort !== 'string') {
      errors.push({ field: 'sort', message: '排序字段必须是字符串' });
    } else {
      result.sort = data.sort.trim();
    }
  }

  // 验证排序方向（可选）
  if (data.order !== undefined && data.order !== null) {
    if (typeof data.order !== 'string' || !['asc', 'desc'].includes(data.order.toLowerCase())) {
      errors.push({ field: 'order', message: '排序方向只能是asc或desc' });
    } else {
      result.order = data.order.toLowerCase();
    }
  } else {
    result.order = 'desc';
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: errors.length === 0 ? result : null
  };
};

/**
 * 验证请求体数据
 */
export const validateRequest = (validator, data) => {
  return validator(data);
};

/**
 * 验证查询参数
 */
export const validateQuery = (url, validator) => {
  const query = Object.fromEntries(url.searchParams);
  return validator(query);
};

// 为了兼容性，导出验证函数的别名
export const calculationSchema = validateCalculation;
export const projectSchema = validateProject;
export const paginationSchema = validatePagination;
export const userUpdateSchema = (data) => {
  // 简化的用户更新验证
  const errors = [];
  const result = {};

  if (data.name !== undefined) {
    if (typeof data.name !== 'string' || data.name.length < 2 || data.name.length > 50) {
      errors.push({ field: 'name', message: '姓名长度必须在2-50个字符之间' });
    } else {
      result.name = data.name.trim();
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: errors.length === 0 ? result : null
  };
};

export const passwordChangeSchema = (data) => {
  // 简化的密码修改验证
  const errors = [];

  if (!data.current_password) {
    errors.push({ field: 'current_password', message: '当前密码是必填项' });
  }

  if (!data.new_password || data.new_password.length < 6 || data.new_password.length > 20) {
    errors.push({ field: 'new_password', message: '新密码长度必须在6-20个字符之间' });
  }

  if (data.new_password !== data.confirm_password) {
    errors.push({ field: 'confirm_password', message: '确认密码与新密码不匹配' });
  }

  return {
    isValid: errors.length === 0,
    errors,
    data: errors.length === 0 ? data : null
  };
};
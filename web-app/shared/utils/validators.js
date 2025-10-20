/**
 * 数据验证工具函数
 */

/**
 * 验证邮箱地址
 * @param {string} email - 邮箱地址
 * @returns {boolean} 是否有效
 */
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * 验证手机号
 * @param {string} phone - 手机号
 * @returns {boolean} 是否有效
 */
export function isValidPhone(phone) {
  const phoneRegex = /^1[3-9]\d{9}$/;
  return phoneRegex.test(phone.replace(/\D/g, ''));
}

/**
 * 验证URL
 * @param {string} url - URL地址
 * @returns {boolean} 是否有效
 */
export function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * 验证数字范围
 * @param {number} value - 数值
 * @param {number} min - 最小值
 * @param {number} max - 最大值
 * @returns {boolean} 是否在范围内
 */
export function isInRange(value, min, max) {
  const num = parseFloat(value);
  return !isNaN(num) && num >= min && num <= max;
}

/**
 * 验证必填字段
 * @param {any} value - 值
 * @param {string} fieldName - 字段名
 * @returns {Object} 验证结果
 */
export function validateRequired(value, fieldName) {
  if (value === null || value === undefined || value === '') {
    return {
      valid: false,
      error: `${fieldName}是必填项`
    };
  }

  return { valid: true };
}

/**
 * 验证数字输入
 * @param {any} value - 值
 * @param {Object} options - 验证选项
 * @returns {Object} 验证结果
 */
export function validateNumber(value, options = {}) {
  const {
    min = 0,
    max = Number.MAX_SAFE_INTEGER,
    required = false,
    allowNegative = false,
    decimals = 2,
    fieldName = '数值'
  } = options;

  // 检查必填
  if (required && (value === null || value === undefined || value === '')) {
    return {
      valid: false,
      error: `${fieldName}是必填项`
    };
  }

  // 允许空值（如果不是必填）
  if (!required && (value === null || value === undefined || value === '')) {
    return { valid: true };
  }

  const num = parseFloat(value);

  // 检查是否为数字
  if (isNaN(num)) {
    return {
      valid: false,
      error: `${fieldName}必须是数字`
    };
  }

  // 检查负数
  if (!allowNegative && num < 0) {
    return {
      valid: false,
      error: `${fieldName}不能为负数`
    };
  }

  // 检查范围
  if (num < min || num > max) {
    return {
      valid: false,
      error: `${fieldName}必须在${min}到${max}之间`
    };
  }

  // 检查小数位数
  const decimalPart = value.toString().split('.')[1];
  if (decimalPart && decimalPart.length > decimals) {
    return {
      valid: false,
      error: `${fieldName}最多${decimals}位小数`
    };
  }

  return { valid: true, value: num };
}

/**
 * 验证百分比
 * @param {any} value - 值
 * @param {Object} options - 验证选项
 * @returns {Object} 验证结果
 */
export function validatePercentage(value, options = {}) {
  const {
    min = 0,
    max = 100,
    required = false,
    fieldName = '百分比'
  } = options;

  const result = validateNumber(value, {
    min,
    max,
    required,
    fieldName
  });

  if (!result.valid) {
    return result;
  }

  return {
    valid: true,
    value: result.value
  };
}

/**
 * 验证字符串长度
 * @param {string} value - 字符串
 * @param {Object} options - 验证选项
 * @returns {Object} 验证结果
 */
export function validateStringLength(value, options = {}) {
  const {
    minLength = 0,
    maxLength = 255,
    required = false,
    trim = true,
    fieldName = '字符串'
  } = options;

  // 处理空格
  const processedValue = trim ? value.trim() : value;

  // 检查必填
  if (required && !processedValue) {
    return {
      valid: false,
      error: `${fieldName}是必填项`
    };
  }

  // 允许空值（如果不是必填）
  if (!required && !processedValue) {
    return { valid: true };
  }

  // 检查长度
  if (processedValue.length < minLength || processedValue.length > maxLength) {
    return {
      valid: false,
      error: `${fieldName}长度必须在${minLength}到${maxLength}个字符之间`
    };
  }

  return {
    valid: true,
    value: processedValue
  };
}

/**
 * 验证计算器参数
 * @param {Object} params - 计算参数
 * @returns {Object} 验证结果
 */
export function validateCalculatorParams(params) {
  const errors = [];
  const validParams = {};

  // 验证销售价
  const salePriceResult = validateNumber(params.salePrice, {
    min: 0,
    required: true,
    fieldName: '销售价'
  });
  if (!salePriceResult.valid) {
    errors.push(salePriceResult.error);
  } else {
    validParams.salePrice = salePriceResult.value;
  }

  // 验证单件成本
  const totalCostResult = validateNumber(params.totalCost, {
    min: 0.01,
    required: true,
    fieldName: '单件成本'
  });
  if (!totalCostResult.valid) {
    errors.push(totalCostResult.error);
  } else {
    validParams.totalCost = totalCostResult.value;
  }

  // 验证广告费
  const adCostResult = validateNumber(params.adCost, {
    min: 0,
    required: true,
    fieldName: '广告费'
  });
  if (!adCostResult.valid) {
    errors.push(adCostResult.error);
  } else {
    validParams.adCost = adCostResult.value;
  }

  // 验证订单数
  const orderCountResult = validateNumber(params.orderCount, {
    min: 1,
    required: false,
    fieldName: '订单数'
  });
  if (!orderCountResult.valid) {
    errors.push(orderCountResult.error);
  } else {
    validParams.orderCount = Math.max(1, orderCountResult.value);
  }

  // 验证退货率
  const returnRateResult = validatePercentage(params.estimatedReturnRate, {
    required: false,
    fieldName: '预估退货率'
  });
  if (!returnRateResult.valid) {
    errors.push(returnRateResult.error);
  } else {
    validParams.estimatedReturnRate = returnRateResult.value;
  }

  // 验证基础运费
  const shippingFeeResult = validateNumber(params.baseShippingFee, {
    min: 0,
    required: false,
    fieldName: '基础运费'
  });
  if (!shippingFeeResult.valid) {
    errors.push(shippingFeeResult.error);
  } else {
    validParams.baseShippingFee = shippingFeeResult.value;
  }

  // 验证实际收入（如果提供）
  if (params.actualRevenue !== undefined) {
    const actualRevenueResult = validateNumber(params.actualRevenue, {
      min: 0,
      required: false,
      fieldName: '实际收入'
    });
    if (!actualRevenueResult.valid) {
      errors.push(actualRevenueResult.error);
    } else {
      validParams.actualRevenue = actualRevenueResult.value;
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      params: validParams
    };
  }

  return {
    valid: true,
    params: validParams
  };
}

/**
 * 验证用户注册信息
 * @param {Object} data - 注册数据
 * @returns {Object} 验证结果
 */
export function validateRegistration(data) {
  const errors = {};

  // 验证邮箱
  if (!data.email) {
    errors.email = '邮箱是必填项';
  } else if (!isValidEmail(data.email)) {
    errors.email = '邮箱格式不正确';
  }

  // 验证密码
  if (!data.password) {
    errors.password = '密码是必填项';
  } else if (data.password.length < 6) {
    errors.password = '密码至少6个字符';
  } else if (data.password.length > 20) {
    errors.password = '密码最多20个字符';
  }

  // 验证确认密码
  if (data.confirmPassword && data.password !== data.confirmPassword) {
    errors.confirmPassword = '两次输入的密码不一致';
  }

  // 验证用户名
  if (data.name) {
    const nameResult = validateStringLength(data.name, {
      minLength: 2,
      maxLength: 50,
      required: false,
      fieldName: '用户名'
    });
    if (!nameResult.valid) {
      errors.name = nameResult.error;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * 验证登录信息
 * @param {Object} data - 登录数据
 * @returns {Object} 验证结果
 */
export function validateLogin(data) {
  const errors = {};

  // 验证邮箱
  if (!data.email) {
    errors.email = '邮箱是必填项';
  } else if (!isValidEmail(data.email)) {
    errors.email = '邮箱格式不正确';
  }

  // 验证密码
  if (!data.password) {
    errors.password = '密码是必填项';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * 验证项目信息
 * @param {Object} data - 项目数据
 * @returns {Object} 验证结果
 */
export function validateProject(data) {
  const errors = {};

  // 验证项目名
  const nameResult = validateStringLength(data.name, {
    minLength: 1,
    maxLength: 100,
    required: true,
    fieldName: '项目名'
  });
  if (!nameResult.valid) {
    errors.name = nameResult.error;
  }

  // 验证描述
  if (data.description) {
    const descResult = validateStringLength(data.description, {
      maxLength: 500,
      required: false,
      fieldName: '项目描述'
    });
    if (!descResult.valid) {
      errors.description = descResult.error;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * 清理和标准化输入数据
 * @param {Object} data - 输入数据
 * @returns {Object} 清理后的数据
 */
export function sanitizeInput(data) {
  if (typeof data !== 'object' || data === null) {
    return {};
  }

  const sanitized = {};

  for (const [key, value] of Object.entries(data)) {
    if (typeof value === 'string') {
      // 清理字符串：移除首尾空格，转义HTML
      sanitized[key] = value.trim()
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
    } else if (typeof value === 'number') {
      // 验证数字
      sanitized[key] = isNaN(value) ? 0 : value;
    } else if (typeof value === 'boolean') {
      // 保持布尔值
      sanitized[key] = value;
    } else if (Array.isArray(value)) {
      // 递归处理数组
      sanitized[key] = value.map(item => sanitizeInput(item));
    } else if (typeof value === 'object' && value !== null) {
      // 递归处理对象
      sanitized[key] = sanitizeInput(value);
    } else {
      // 其他类型直接赋值
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * 批量验证
 * @param {Array} items - 待验证的项目数组
 * @param {Function} validator - 验证函数
 * @returns {Object} 验证结果
 */
export function validateBatch(items, validator) {
  const results = items.map((item, index) => {
    try {
      const result = validator(item);
      return {
        index,
        valid: result.valid,
        errors: result.errors || [],
        data: result.params || result
      };
    } catch (error) {
      return {
        index,
        valid: false,
        errors: ['验证过程中发生错误'],
        data: item
      };
    }
  });

  const validResults = results.filter(result => result.valid);
  const invalidResults = results.filter(result => !result.valid);

  return {
    valid: invalidResults.length === 0,
    totalItems: items.length,
    validItems: validResults.length,
    invalidItems: invalidResults.length,
    results,
    errors: invalidResults.flatMap(result => result.errors)
  };
}

// 导出验证规则常量
export const VALIDATION_RULES = {
  EMAIL: {
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: '请输入有效的邮箱地址'
  },
  PHONE: {
    pattern: /^1[3-9]\d{9}$/,
    message: '请输入有效的手机号码'
  },
  PASSWORD: {
    minLength: 6,
    maxLength: 20,
    message: '密码长度必须在6-20个字符之间'
  },
  CALCULATOR: {
    SALE_PRICE: { min: 0, required: true },
    TOTAL_COST: { min: 0.01, required: true },
    AD_COST: { min: 0, required: true },
    ORDER_COUNT: { min: 1, required: false },
    RETURN_RATE: { min: 0, max: 100, required: false },
    SHIPPING_FEE: { min: 0, required: false }
  }
};
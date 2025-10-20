/**
 * ROI计算器相关常量
 */

// 默认值
export const CALCULATOR_VALUES = {
  DEFAULT_SALE_PRICE: 0,
  DEFAULT_TOTAL_COST: 0,
  DEFAULT_PLATFORM_FEE: 0,
  DEFAULT_PLATFORM_RATE: 0,
  DEFAULT_RETURN_RATE: 0,
  DEFAULT_BASE_SHIPPING_FEE: 0,
  DEFAULT_AD_COST: 0,
  DEFAULT_ORDER_COUNT: 1,
  MIN_SALE_PRICE: 0.01,
  MIN_TOTAL_COST: 0.01,
  MIN_PLATFORM_FEE: 0,
  MIN_PLATFORM_RATE: 0,
  MIN_RETURN_RATE: 0,
  MIN_BASE_SHIPPING_FEE: 0,
  MIN_AD_COST: 0,
  MIN_ORDER_COUNT: 1,
  MAX_PLATFORM_RATE: 100,
  MAX_RETURN_RATE: 100,
  DECIMAL_PLACES: 2,
  PERCENTAGE_DECIMAL_PLACES: 2
};

// 计算精度
export const CALCULATION_PRECISION = {
  DECIMAL_PLACES: 4,
  ROUNDING_MODE: 'half-up'
};

// ROI等级分类
export const ROI_LEVELS = {
  EXCELLENT: { min: 3, color: 'green', label: '优秀' },
  GOOD: { min: 2, color: 'blue', label: '良好' },
  FAIR: { min: 1.5, color: 'yellow', label: '一般' },
  POOR: { min: 1, color: 'orange', label: '较差' },
  BAD: { min: 0, color: 'red', label: '差' }
};

// 验证规则
export const VALIDATION_RULES = {
  REQUIRED: true,
  MIN_DECIMALS: 0,
  MAX_DECIMALS: 2,
  MIN_PERCENTAGE: 0,
  MAX_PERCENTAGE: 100,
  POSITIVE_ONLY: true
};

// 格式化选项
export const FORMATTING_OPTIONS = {
  CURRENCY: {
    STYLE: 'currency',
    CURRENCY: 'CNY',
    MINIMUM_FRACTION_DIGITS: 2,
    MAXIMUM_FRACTION_DIGITS: 2
  },
  PERCENTAGE: {
    STYLE: 'percent',
    MINIMUM_FRACTION_DIGITS: 1,
    MAXIMUM_FRACTION_DIGITS: 2
  },
  NUMBER: {
    MINIMUM_FRACTION_DIGITS: 0,
    MAXIMUM_FRACTION_DIGITS: 2
  }
};
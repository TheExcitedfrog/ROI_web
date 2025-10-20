/**
 * ROI计算器核心算法
 * 支持基础ROI计算和ROI反推计算
 */

/**
 * 基础ROI计算
 * @param {Object} params - 计算参数
 * @param {number} params.salePrice - 销售价
 * @param {number} params.totalCost - 单件总成本
 * @param {number} params.adCost - 广告费
 * @param {number} params.orderCount - 订单数
 * @param {number} params.estimatedReturnRate - 预估退货率
 * @param {number} params.baseShippingFee - 基础运费
 * @param {number} params.actualRevenue - 实际收入（可选，默认自动计算）
 * @returns {Object} 计算结果
 */
export function calculateROI({
  salePrice,
  totalCost,
  adCost,
  orderCount = 1,
  estimatedReturnRate = 0,
  baseShippingFee = 0,
  actualRevenue
}) {
  // 参数验证
  const validatedParams = validateCalculatorParams({
    salePrice,
    totalCost,
    adCost,
    orderCount,
    estimatedReturnRate,
    baseShippingFee,
    actualRevenue
  });

  // 计算总产品成本
  const totalProductCost = validatedParams.totalCost * validatedParams.orderCount;

  // 计算实际收入（如果未提供则自动计算）
  const calculatedActualRevenue = actualRevenue ||
    (validatedParams.salePrice * validatedParams.orderCount);

  // 计算基础利润
  const baseProfit = calculatedActualRevenue - validatedParams.adCost - totalProductCost;

  // 计算单件基础利润
  const unitBaseProfit = validatedParams.salePrice - validatedParams.totalCost;

  // 计算退货数量
  const returnOrderCount = Math.floor(
    validatedParams.orderCount * (validatedParams.estimatedReturnRate / 100)
  );

  // 计算退货减少的利润
  const lostProfitFromReturns = returnOrderCount * unitBaseProfit;

  // 计算退货运费成本
  const returnShippingCost = returnOrderCount * validatedParams.baseShippingFee;

  // 计算实际利润
  const actualProfit = baseProfit - lostProfitFromReturns - returnShippingCost;

  // 计算ROI
  const totalInvestment = totalProductCost + validatedParams.adCost;
  const roi = totalInvestment > 0 ? actualProfit / totalInvestment : 0;

  // 计算单件实际利润
  const unitActualProfit = actualProfit / validatedParams.orderCount;

  return {
    // 输入参数
    input: {
      salePrice: validatedParams.salePrice,
      totalCost: validatedParams.totalCost,
      adCost: validatedParams.adCost,
      orderCount: validatedParams.orderCount,
      estimatedReturnRate: validatedParams.estimatedReturnRate,
      baseShippingFee: validatedParams.baseShippingFee,
      actualRevenue: calculatedActualRevenue
    },

    // 中间计算
    calculations: {
      totalProductCost,
      baseProfit,
      unitBaseProfit,
      returnOrderCount,
      lostProfitFromReturns,
      returnShippingCost,
      totalInvestment
    },

    // 输出结果
    output: {
      actualProfit: Math.round(actualProfit * 100) / 100,
      roi: Math.round(roi * 10000) / 100, // 保留两位小数
      unitActualProfit: Math.round(unitActualProfit * 100) / 100,
      breakEvenROI: calculateBreakEvenROI(validatedParams.salePrice, validatedParams.totalCost),
      returnRate: validatedParams.estimatedReturnRate
    }
  };
}

/**
 * ROI反推计算
 * @param {Object} params - 反推参数
 * @param {string} params.targetField - 目标字段 ('revenue' | 'roi' | 'adCost')
 * @param {Object} params.knownValues - 已知值
 * @returns {Object} 反推结果
 */
export function reverseCalculateROI({ targetField, knownValues }) {
  const { salePrice, totalCost, orderCount = 1, estimatedReturnRate = 0, baseShippingFee = 0 } = knownValues;

  // 计算基础参数
  const totalProductCost = totalCost * orderCount;
  const unitBaseProfit = salePrice - totalCost;
  const returnOrderCount = Math.floor(orderCount * (estimatedReturnRate / 100));
  const lostProfitFromReturns = returnOrderCount * unitBaseProfit;
  const returnShippingCost = returnOrderCount * baseShippingFee;

  let result = {};

  switch (targetField) {
    case 'revenue':
      // 反推实际收入（已知ROI和广告费）
      if (knownValues.roi && knownValues.adCost) {
        const targetROI = knownValues.roi;
        const adCost = knownValues.adCost;

        // ROI = (实际收入 - 广告费 - 总产品成本 - 退货损失) / (总产品成本 + 广告费)
        // 解方程得到实际收入
        const totalLoss = lostProfitFromReturns + returnShippingCost;
        const calculatedRevenue = targetROI * (totalProductCost + adCost) +
                              adCost + totalProductCost + totalLoss;

        result = {
          actualRevenue: Math.round(calculatedRevenue * 100) / 100,
          method: 'reverse_roi_revenue'
        };
      }
      break;

    case 'roi':
      // 反推ROI（已知实际收入和广告费）
      if (knownValues.actualRevenue && knownValues.adCost) {
        const actualRevenue = knownValues.actualRevenue;
        const adCost = knownValues.adCost;

        const totalLoss = lostProfitFromReturns + returnShippingCost;
        const actualProfit = actualRevenue - adCost - totalProductCost - totalLoss;
        const calculatedROI = actualProfit / (totalProductCost + adCost);

        result = {
          roi: Math.round(calculatedROI * 10000) / 100,
          method: 'reverse_roi_calculation'
        };
      }
      break;

    case 'adCost':
      // 反推广告费（已知ROI和实际收入）
      if (knownValues.roi && knownValues.actualRevenue) {
        const targetROI = knownValues.roi;
        const actualRevenue = knownValues.actualRevenue;

        const totalLoss = lostProfitFromReturns + returnShippingCost;
        // targetROI = (实际收入 - 广告费 - 总产品成本 - 损失) / (总产品成本 + 广告费)
        // 解方程得到广告费
        const numerator = actualRevenue - totalProductCost - totalLoss;
        const calculatedAdCost = (numerator - targetROI * totalProductCost) / (targetROI + 1);

        result = {
          adCost: Math.max(0, Math.round(calculatedAdCost * 100) / 100),
          method: 'reverse_ad_cost'
        };
      }
      break;

    default:
      throw new Error(`不支持的反推字段: ${targetField}`);
  }

  return {
    targetField,
    knownValues,
    result,
    baseCalculations: {
      totalProductCost,
      unitBaseProfit,
      returnOrderCount,
      lostProfitFromReturns,
      returnShippingCost
    }
  };
}

/**
 * 保本ROI计算
 * @param {number} salePrice - 销售价
 * @param {number} totalCost - 单件总成本
 * @returns {number} 保本ROI
 */
export function calculateBreakEvenROI(salePrice, totalCost) {
  if (salePrice <= 0 || totalCost <= 0) {
    return 0;
  }

  const profit = salePrice - totalCost;
  return profit > 0 ? salePrice / profit : 0;
}

/**
 * 参数验证
 * @param {Object} params - 输入参数
 * @returns {Object} 验证后的参数
 */
function validateCalculatorParams(params) {
  const validated = {};

  // 销售价验证
  validated.salePrice = Math.max(0, parseFloat(params.salePrice) || 0);

  // 总成本验证
  validated.totalCost = Math.max(0.01, parseFloat(params.totalCost) || 0);

  // 广告费验证
  validated.adCost = Math.max(0, parseFloat(params.adCost) || 0);

  // 订单数验证
  validated.orderCount = Math.max(1, parseInt(params.orderCount) || 1);

  // 退货率验证
  validated.estimatedReturnRate = Math.min(100, Math.max(0, parseFloat(params.estimatedReturnRate) || 0));

  // 基础运费验证
  validated.baseShippingFee = Math.max(0, parseFloat(params.baseShippingFee) || 0);

  // 实际收入验证（如果提供）
  if (params.actualRevenue !== undefined) {
    validated.actualRevenue = Math.max(0, parseFloat(params.actualRevenue) || 0);
  }

  return validated;
}

/**
 * 批量计算
 * @param {Array} calculations - 计算参数数组
 * @returns {Array} 计算结果数组
 */
export function batchCalculate(calculations) {
  return calculations.map(calc => {
    try {
      return calculateROI(calc);
    } catch (error) {
      console.error('批量计算失败:', error);
      return null;
    }
  }).filter(Boolean);
}

/**
 * 计算结果格式化
 * @param {Object} result - 计算结果
 * @returns {Object} 格式化后的结果
 */
export function formatResult(result) {
  return {
    ...result,
    output: {
      ...result.output,
      actualProfit: formatCurrency(result.output.actualProfit),
      roi: formatPercentage(result.output.roi),
      unitActualProfit: formatCurrency(result.output.unitActualProfit),
      breakEvenROI: formatNumber(result.output.breakEvenROI)
    }
  };
}

// 工具函数
function formatCurrency(value) {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY'
  }).format(value);
}

function formatPercentage(value) {
  return `${value}%`;
}

function formatNumber(value) {
  return new Intl.NumberFormat('zh-CN').format(value);
}

// 导出常量
export const CALCULATOR_CONSTANTS = {
  MIN_SALE_PRICE: 0,
  MIN_TOTAL_COST: 0.01,
  MIN_ORDER_COUNT: 1,
  MIN_AD_COST: 0,
  MIN_RETURN_RATE: 0,
  MAX_RETURN_RATE: 100,
  MIN_SHIPPING_FEE: 0,
  DECIMAL_PLACES: 2
};
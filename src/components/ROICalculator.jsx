import React, { useState, useEffect } from 'react';

const ROICalculator = () => {
  const [salePrice, setSalePrice] = useState('');
  const [purchaseCost, setPurchaseCost] = useState('');
  const [shippingCost, setShippingCost] = useState('');
  const [packagingCost, setPackagingCost] = useState('');
  const [totalCost, setTotalCost] = useState('');
  const [returnRate, setReturnRate] = useState('');
  const [platformFee, setPlatformFee] = useState('');
  const [breakevenROI, setBreakevenROI] = useState(0);
  const [actualBreakevenROI, setActualBreakevenROI] = useState(0);
  const [isManualTotalCost, setIsManualTotalCost] = useState(false);

  // ROI反推计算分区的状态
  const [adCost, setAdCost] = useState('');
  const [targetROI, setTargetROI] = useState('');
  const [actualRevenue, setActualRevenue] = useState(''); // 实际收入
  const [expectedRevenue, setExpectedRevenue] = useState(''); // 利润收入
  const [orderCount, setOrderCount] = useState(''); // 订单数（鞋子数量）
  const [estimatedReturnRate, setEstimatedReturnRate] = useState(''); // 预估退货率
  const [baseShippingFee, setBaseShippingFee] = useState(''); // 基础运费（每单退货的运费成本）
  const [isManualActualRevenue, setIsManualActualRevenue] = useState(false); // 是否手动输入实际收入
  const [showReverseCalculator, setShowReverseCalculator] = useState(false);
  const [editingField, setEditingField] = useState(null); // 跟踪正在编辑的字段

  // 格式化显示值，保留2位小数
  const formatDisplayValue = (value) => {
    if (!value) return '';
    const num = parseFloat(value);
    if (isNaN(num)) return '';
    return Math.max(0.01, num).toFixed(2);
  };

  // 格式化用户输入，保持用户输入的格式
  const formatUserInput = (value) => {
    if (!value) return '';

    // 移除非数字和小数点的字符
    let cleanValue = value.replace(/[^\d.]/g, '');

    // 确保只有一个小数点
    const parts = cleanValue.split('.');
    if (parts.length > 2) {
      cleanValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数点后最多2位
    if (parts.length === 2 && parts[1].length > 2) {
      cleanValue = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // 确保最小值为0.01（如果有数字的话）
    if (cleanValue && !isNaN(parseFloat(cleanValue))) {
      const num = parseFloat(cleanValue);
      if (num < 0.01 && num > 0) {
        cleanValue = '0.01';
      }
    }

    return cleanValue;
  };

  // 专门为金额字段格式化输入（最小值0.01）
  const formatAmountInput = (value) => {
    if (!value) return '';

    // 移除非数字和小数点的字符
    let cleanValue = value.replace(/[^\d.]/g, '');

    // 确保只有一个小数点
    const parts = cleanValue.split('.');
    if (parts.length > 2) {
      cleanValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数点后最多2位
    if (parts.length === 2 && parts[1].length > 2) {
      cleanValue = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // 确保最小值为0.01（如果有数字的话）
    if (cleanValue && !isNaN(parseFloat(cleanValue))) {
      const num = parseFloat(cleanValue);
      if (num < 0.01 && num > 0) {
        cleanValue = '0.01';
      }
    }

    return cleanValue;
  };

  // 专门为百分比字段格式化输入（可以是0）
  const formatPercentageInput = (value) => {
    if (!value) return '';

    // 移除非数字和小数点的字符
    let cleanValue = value.replace(/[^\d.]/g, '');

    // 确保只有一个小数点
    const parts = cleanValue.split('.');
    if (parts.length > 2) {
      cleanValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数点后最多2位
    if (parts.length === 2 && parts[1].length > 2) {
      cleanValue = parts[0] + '.' + parts[1].substring(0, 2);
    }

    return cleanValue;
  };

  // 计算产品总成本
  useEffect(() => {
    if (isManualTotalCost) {
      // 如果手动输入了总成本，不进行自动计算
      return;
    }

    const purchase = parseFloat(purchaseCost) || 0;
    const shipping = parseFloat(shippingCost) || 0;
    const packaging = parseFloat(packagingCost) || 0;
    const platformFeeValue = parseFloat(platformFee) || 0;

    // 计算基础总成本
    const baseTotal = purchase + shipping + packaging;

    // 计算平台手续费（基于销售价）
    const sale = parseFloat(salePrice) || 0;
    const platformFeeAmount = sale * (platformFeeValue / 100);

    // 总成本 = 基础成本 + 平台手续费
    const calculatedTotal = baseTotal + platformFeeAmount;

    if (calculatedTotal > 0) {
      setTotalCost(formatDisplayValue(calculatedTotal.toString()));
    } else {
      setTotalCost('');
    }
  }, [purchaseCost, shippingCost, packagingCost, isManualTotalCost, platformFee, salePrice]);

  // 计算保本ROI和实际保本ROI
  useEffect(() => {
    const sale = parseFloat(salePrice) || 0;
    const cost = parseFloat(totalCost) || 0;
    const returnRateValue = parseFloat(returnRate) || 0;

    if (sale > 0 && cost > 0) {
      // 计算利润
      const profit = sale - cost;

      // 保本ROI = 销售价 / 利润
      // 确保利润不为0，避免除零错误
      const breakeven = profit !== 0 ? sale / profit : 0;
      setBreakevenROI(breakeven.toFixed(2));

      // 实际保本ROI = 保本ROI / (1 - 退货率)
      if (returnRateValue > 0 && returnRateValue < 100) {
        const actualBreakeven = breakeven / (1 - returnRateValue / 100);
        setActualBreakevenROI(actualBreakeven.toFixed(2));
      } else {
        setActualBreakevenROI(breakeven.toFixed(2));
      }
    } else {
      setBreakevenROI(0);
      setActualBreakevenROI(0);
    }
  }, [salePrice, totalCost, returnRate]);

  // 监控前面计算结果，决定是否显示反推计算分区
  useEffect(() => {
    const sale = parseFloat(salePrice) || 0;
    const cost = parseFloat(totalCost) || 0;

    // 当销售价和总成本都有值时，显示反推计算分区
    if (sale > 0 && cost > 0) {
      setShowReverseCalculator(true);
    } else {
      setShowReverseCalculator(false);
      // 清空反推计算的数据
      setAdCost('');
      setTargetROI('');
      setActualRevenue('');
      setExpectedRevenue('');
      setOrderCount('');
      setEstimatedReturnRate('');
      setBaseShippingFee('');
      setIsManualActualRevenue(false); // 重置为自动模式
    }
  }, [salePrice, totalCost]);

  // ROI反推计算处理函数
  const handleAdCostChange = (value) => {
    setEditingField('adCost');

    if (!value) {
      setAdCost('');
      return;
    }

    // 移除非数字和小数点的字符
    let cleanValue = value.replace(/[^\d.]/g, '');

    // 确保只有一个小数点
    const parts = cleanValue.split('.');
    if (parts.length > 2) {
      cleanValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数点后最多2位
    if (parts.length === 2 && parts[1].length > 2) {
      cleanValue = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // 允许用户输入，包括正在输入小数点的情况
    setAdCost(cleanValue);
  };

  const handleTargetROIChange = (value) => {
    setEditingField('targetROI');

    if (!value) {
      setTargetROI('');
      return;
    }

    // 移除非数字和小数点的字符
    let cleanValue = value.replace(/[^\d.]/g, '');

    // 确保只有一个小数点
    const parts = cleanValue.split('.');
    if (parts.length > 2) {
      cleanValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数点后最多2位
    if (parts.length === 2 && parts[1].length > 2) {
      cleanValue = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // 允许用户输入，包括正在输入小数点的情况
    setTargetROI(cleanValue);
  };

  const handleActualRevenueChange = (value) => {
    setEditingField('actualRevenue');
    setIsManualActualRevenue(true); // 用户手动输入时，切换到手动模式

    if (!value) {
      setActualRevenue('');
      setIsManualActualRevenue(false); // 空值时切换回自动模式
      return;
    }

    // 移除非数字和小数点的字符
    let cleanValue = value.replace(/[^\d.]/g, '');

    // 确保只有一个小数点
    const parts = cleanValue.split('.');
    if (parts.length > 2) {
      cleanValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数点后最多2位
    if (parts.length === 2 && parts[1].length > 2) {
      cleanValue = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // 允许用户输入，包括正在输入小数点的情况
    setActualRevenue(cleanValue);
  };

  const handleExpectedRevenueChange = (value) => {
    setEditingField('expectedRevenue');

    if (!value) {
      setExpectedRevenue('');
      return;
    }

    // 移除非数字和小数点的字符
    let cleanValue = value.replace(/[^\d.]/g, '');

    // 确保只有一个小数点
    const parts = cleanValue.split('.');
    if (parts.length > 2) {
      cleanValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数点后最多2位
    if (parts.length === 2 && parts[1].length > 2) {
      cleanValue = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // 允许用户输入，包括正在输入小数点的情况
    setExpectedRevenue(cleanValue);
  };

  const handleOrderCountChange = (value) => {
    setEditingField('orderCount');

    if (!value) {
      setOrderCount('');
      return;
    }

    // 订单数只允许整数，移除小数点和其他非数字字符
    let cleanValue = value.replace(/[^\d]/g, '');

    // 设置最小值为1
    if (cleanValue && !isNaN(parseInt(cleanValue))) {
      const num = parseInt(cleanValue);
      if (num < 1 && num > 0) {
        cleanValue = '1';
      }
    }

    setOrderCount(cleanValue);
  };

  const handleEstimatedReturnRateChange = (value) => {
    setEditingField('estimatedReturnRate');

    if (!value) {
      setEstimatedReturnRate('');
      return;
    }

    // 移除非数字和小数点的字符
    let cleanValue = value.replace(/[^\d.]/g, '');

    // 确保只有一个小数点
    const parts = cleanValue.split('.');
    if (parts.length > 2) {
      cleanValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数点后最多2位
    if (parts.length === 2 && parts[1].length > 2) {
      cleanValue = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // 限制范围在0-100之间
    if (cleanValue && !isNaN(parseFloat(cleanValue))) {
      const num = parseFloat(cleanValue);
      if (num > 100) {
        cleanValue = '100';
      }
    }

    setEstimatedReturnRate(cleanValue);
  };

  const handleBaseShippingFeeChange = (value) => {
    setEditingField('baseShippingFee');

    if (!value) {
      setBaseShippingFee('');
      return;
    }

    // 移除非数字和小数点的字符
    let cleanValue = value.replace(/[^\d.]/g, '');

    // 确保只有一个小数点
    const parts = cleanValue.split('.');
    if (parts.length > 2) {
      cleanValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数点后最多2位
    if (parts.length === 2 && parts[1].length > 2) {
      cleanValue = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // 确保最小值为0.01（如果有数字的话）
    if (cleanValue && !isNaN(parseFloat(cleanValue))) {
      const num = parseFloat(cleanValue);
      if (num < 0.01 && num > 0) {
        cleanValue = '0.01';
      }
    }

    setBaseShippingFee(cleanValue);
  };

  // ROI反推计算逻辑
  useEffect(() => {
    // 如果用户正在编辑某个字段，不进行自动计算
    if (editingField) return;

    const adCostValue = parseFloat(adCost) || 0;
    const targetROIValue = parseFloat(targetROI) || 0;
    const expectedRevenueValue = parseFloat(expectedRevenue) || 0;
    const sale = parseFloat(salePrice) || 0;
    const cost = parseFloat(totalCost) || 0;
    const orderCountValue = parseInt(orderCount) || 1; // 默认为1双鞋子
    const estimatedReturnRateValue = parseFloat(estimatedReturnRate) || 0; // 预估退货率
    const baseShippingFeeValue = parseFloat(baseShippingFee) || 0; // 基础运费

    // 计算总产品成本（单件成本 × 订单数）
    const totalProductCost = cost * orderCountValue;

    // 实际收入计算：如果不是手动输入，则自动计算；否则使用手动输入的值
    let actualRevenueValue;
    if (!isManualActualRevenue) {
      // 自动计算：实际收入 = 销售单价 × 订单数
      actualRevenueValue = sale * orderCountValue;
      setActualRevenue(formatDisplayValue(actualRevenueValue.toString()));
    } else {
      // 手动输入模式：使用现有的actualRevenue值
      actualRevenueValue = parseFloat(actualRevenue) || 0;
    }

    // ROI反推计算：根据广告费和目标ROI计算所需的其他参数
    if (adCostValue > 0 && targetROIValue > 0) {
      // 已知广告费和目标ROI，分析当前条件下的ROI
      // 按照新公式修正：
      // 基础利润 = 实际收入 - 广告费 - 总产品成本
      // 单件基础利润 = 销售价 - 单件成本
      // 退货减少的利润 = 退货数量 × 单件基础利润
      // 退货成本 = 退货数量 × 基础运费
      // 实际利润 = 基础利润 - 退货数量 × 退货减少的本应得利润 - 退货数量 × 基础运费
      // ROI = 实际利润 / (总产品成本 + 广告费)

      const unitBaseProfit = sale - cost; // 单件基础利润
      const returnOrderCount = orderCountValue * (estimatedReturnRateValue / 100); // 退货数量
      const lostProfitFromReturns = returnOrderCount * unitBaseProfit; // 退货减少的本应得利润
      const returnShippingCost = returnOrderCount * baseShippingFeeValue; // 退货运费成本

      // 计算当前实际利润
      const baseProfit = actualRevenueValue - adCostValue - totalProductCost;
      const actualProfit = baseProfit - lostProfitFromReturns - returnShippingCost;

      // 计算当前ROI
      const currentROI = actualProfit / (totalProductCost + adCostValue);

      // 如果当前ROI与目标ROI不匹配，可以在这里给出提示或进行相应调整
      // 这里我们只计算实际利润，不进行反推
    } else if (adCostValue > 0 && actualRevenueValue > 0 && targetROIValue === 0) {
      // 已知广告费和实际收入，计算目标ROI
      const unitBaseProfit = sale - cost;
      const returnOrderCount = orderCountValue * (estimatedReturnRateValue / 100);
      const lostProfitFromReturns = returnOrderCount * unitBaseProfit;
      const returnShippingCost = returnOrderCount * baseShippingFeeValue;

      const baseProfit = actualRevenueValue - adCostValue - totalProductCost;
      const actualProfit = baseProfit - lostProfitFromReturns - returnShippingCost;
      const calculatedROI = actualProfit / (totalProductCost + adCostValue);
      setTargetROI(calculatedROI > 0 ? calculatedROI.toFixed(2) : '0.01');
    }

    // 计算实际利润收入
    if (actualRevenueValue > 0) {
      // 基础利润 = 实际收入 - 广告费 - 总产品成本
      const baseProfit = actualRevenueValue - adCostValue - totalProductCost;

      // 退货数量 = 订单数 × 预估退货率
      const returnOrderCount = orderCountValue * (estimatedReturnRateValue / 100);

      // 单件基础利润 = 销售价 - 单件成本
      const unitBaseProfit = sale - cost;

      // 退货减少的本应得利润 = 退货数量 × 单件基础利润
      const lostProfitFromReturns = returnOrderCount * unitBaseProfit;

      // 退货成本 = 退货数量 × 基础运费
      const returnCost = returnOrderCount * baseShippingFeeValue;

      // 实际利润 = 基础利润 - 退货减少的利润 - 退货成本
      const actualProfit = baseProfit - lostProfitFromReturns - returnCost;

      setExpectedRevenue(actualProfit > 0 ? formatDisplayValue(actualProfit.toString()) : '0.00');
    } else {
      setExpectedRevenue('');
    }
  }, [adCost, targetROI, expectedRevenue, salePrice, totalCost, orderCount, estimatedReturnRate, baseShippingFee, editingField, isManualActualRevenue, actualRevenue]);

  const handleTotalCostChange = (value) => {
    const formattedValue = formatUserInput(value);
    setTotalCost(formattedValue);
    setIsManualTotalCost(true);
    // 如果手动输入了总成本，清空其他成本字段
    if (formattedValue) {
      setPurchaseCost('');
      setShippingCost('');
      setPackagingCost('');
    }
  };

  const handleCostFieldChange = (field, value) => {
    const formattedValue = formatUserInput(value);

    // 当修改成本字段时，切换回自动计算模式
    if (formattedValue) {
      setIsManualTotalCost(false);
    }

    switch (field) {
      case 'purchase':
        setPurchaseCost(formattedValue);
        break;
      case 'shipping':
        setShippingCost(formattedValue);
        break;
      case 'packaging':
        setPackagingCost(formattedValue);
        break;
    }
  };

  const handleSalePriceChange = (value) => {
    const formattedValue = formatUserInput(value);
    setSalePrice(formattedValue);
  };

  const handleReturnRateChange = (value) => {
    if (!value) {
      setReturnRate('');
      return;
    }

    // 移除非数字和小数点的字符
    let cleanValue = value.replace(/[^\d.]/g, '');

    // 确保只有一个小数点
    const parts = cleanValue.split('.');
    if (parts.length > 2) {
      cleanValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数点后最多2位
    if (parts.length === 2 && parts[1].length > 2) {
      cleanValue = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // 直接设置，让用户可以正常输入，包括正在输入小数点的情况
    setReturnRate(cleanValue);
  };

  const handlePlatformFeeChange = (value) => {
    if (!value) {
      setPlatformFee('');
      return;
    }

    // 移除非数字和小数点的字符
    let cleanValue = value.replace(/[^\d.]/g, '');

    // 确保只有一个小数点
    const parts = cleanValue.split('.');
    if (parts.length > 2) {
      cleanValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数点后最多2位
    if (parts.length === 2 && parts[1].length > 2) {
      cleanValue = parts[0] + '.' + parts[1].substring(0, 2);
    }

    // 直接设置，让用户可以正常输入，包括正在输入小数点的情况
    setPlatformFee(cleanValue);
  };

  // 处理输入框失焦事件，格式化显示
  const handleBlur = (field, value) => {
    if (!value) return;

    switch (field) {
      case 'salePrice':
        setSalePrice(formatDisplayValue(value));
        break;
      case 'purchaseCost':
        setPurchaseCost(formatDisplayValue(value));
        break;
      case 'shippingCost':
        setShippingCost(formatDisplayValue(value));
        break;
      case 'packagingCost':
        setPackagingCost(formatDisplayValue(value));
        break;
      case 'totalCost':
        setTotalCost(formatDisplayValue(value));
        break;
      case 'returnRate':
        const num = parseFloat(value);
        if (!isNaN(num)) {
          if (num === 0) {
            setReturnRate('0.00');
          } else {
            const clampedValue = Math.min(100, Math.max(0, num));
            setReturnRate(clampedValue.toFixed(2));
          }
        } else {
          setReturnRate('');
        }
        break;
      case 'platformFee':
        const feeNum = parseFloat(value);
        if (!isNaN(feeNum)) {
          if (feeNum === 0) {
            setPlatformFee('0.00');
          } else if (feeNum < 0.01) {
            setPlatformFee('0.01');
          } else {
            const clampedFeeValue = Math.min(100, feeNum);
            setPlatformFee(clampedFeeValue.toFixed(2));
          }
        } else {
          setPlatformFee('');
        }
        break;
      case 'adCost':
        setAdCost(formatDisplayValue(value));
        setEditingField(null);
        break;
      case 'targetROI':
        const roiNum = parseFloat(value);
        if (!isNaN(roiNum)) {
          if (roiNum === 0) {
            setTargetROI('0.00');
          } else if (roiNum < 0.01) {
            setTargetROI('0.01');
          } else {
            setTargetROI(roiNum.toFixed(2));
          }
        } else {
          setTargetROI('');
        }
        setEditingField(null);
        break;
      case 'actualRevenue':
        setActualRevenue(formatDisplayValue(value));
        setEditingField(null);
        break;
      case 'expectedRevenue':
        setExpectedRevenue(formatDisplayValue(value));
        setEditingField(null);
        break;
      case 'orderCount':
        const orderNum = parseInt(value);
        if (!isNaN(orderNum) && orderNum > 0) {
          setOrderCount(orderNum.toString());
        } else {
          setOrderCount('1');
        }
        setEditingField(null);
        break;
      case 'estimatedReturnRate':
        const returnRateNum = parseFloat(value);
        if (!isNaN(returnRateNum)) {
          const clampedValue = Math.min(100, Math.max(0, returnRateNum));
          setEstimatedReturnRate(clampedValue.toFixed(2));
        } else {
          setEstimatedReturnRate('');
        }
        setEditingField(null);
        break;
      case 'baseShippingFee':
        setBaseShippingFee(formatDisplayValue(value));
        setEditingField(null);
        break;
    }
  };

  const formatNumber = (num) => {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white shadow-xl rounded-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-8 py-6">
            <h1 className="text-3xl font-bold text-white text-center">ROI 计算器</h1>
            <p className="text-blue-100 text-center mt-2">计算您的投资回报率</p>
          </div>

          <div className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* 销售价 */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  销售价 (¥)
                </label>
                <input
                  type="text"
                  value={salePrice}
                  onChange={(e) => handleSalePriceChange(e.target.value)}
                  onBlur={() => handleBlur('salePrice', salePrice)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  placeholder="请输入销售价"
                />
              </div>

              {/* 商品退货率 */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  商品退货率 (%)
                </label>
                <input
                  type="text"
                  value={returnRate}
                  onChange={(e) => handleReturnRateChange(e.target.value)}
                  onBlur={() => handleBlur('returnRate', returnRate)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  placeholder="请输入退货率"
                />
              </div>

              {/* 平台手续费 */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700">
                  平台手续费扣点 (%)
                </label>
                <input
                  type="text"
                  value={platformFee}
                  onChange={(e) => handlePlatformFeeChange(e.target.value)}
                  onBlur={() => handleBlur('platformFee', platformFee)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  placeholder="请输入平台手续费率"
                />
              </div>
            </div>

            <div className="mt-8">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">
                成本计算
              </h3>

              <div className="space-y-4">
                {/* 进货成本 */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    进货成本 (¥)
                  </label>
                  <input
                    type="text"
                    value={purchaseCost}
                    onChange={(e) => handleCostFieldChange('purchase', e.target.value)}
                    onBlur={() => handleBlur('purchaseCost', purchaseCost)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="请输入进货成本"
                  />
                </div>

                {/* 运费 */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    运费 (¥)
                  </label>
                  <input
                    type="text"
                    value={shippingCost}
                    onChange={(e) => handleCostFieldChange('shipping', e.target.value)}
                    onBlur={() => handleBlur('shippingCost', shippingCost)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="请输入运费"
                  />
                </div>

                {/* 包材 */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    包材 (¥)
                  </label>
                  <input
                    type="text"
                    value={packagingCost}
                    onChange={(e) => handleCostFieldChange('packaging', e.target.value)}
                    onBlur={() => handleBlur('packagingCost', packagingCost)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="请输入包装材料成本"
                  />
                </div>

                {/* 产品总成本 */}
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    产品总成本 (¥)
                    <span className="text-xs text-gray-500 ml-2">
                      (自动计算 = 基础成本 + 平台手续费，或直接输入)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={totalCost}
                    onChange={(e) => handleTotalCostChange(e.target.value)}
                    onBlur={() => handleBlur('totalCost', totalCost)}
                    className="w-full px-4 py-3 border-2 border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-blue-50"
                    placeholder="产品总成本将自动计算"
                  />
                </div>
              </div>
            </div>

            {/* 计算结果 */}
            {(salePrice && totalCost) && (
              <div className="mt-8 p-6 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">计算结果</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white p-4 rounded-lg shadow-sm border border-green-100">
                    <div className="text-sm text-gray-600 mb-1">保本ROI</div>
                    <div className={`text-2xl font-bold ${breakevenROI >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {breakevenROI}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      销售价 / 利润
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-lg shadow-sm border border-green-100">
                    <div className="text-sm text-gray-600 mb-1">实际保本ROI</div>
                    <div className={`text-2xl font-bold ${actualBreakevenROI >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {actualBreakevenROI}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      保本ROI / (1 - 退货率)
                    </div>
                  </div>
                </div>

                {/* 利润信息 */}
                <div className="mt-4 pt-4 border-t border-green-200">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">单件利润</span>
                    <span className={`font-semibold ${(salePrice - totalCost) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      ¥{formatNumber((salePrice - totalCost).toFixed(2))}
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-sm text-gray-600">利润率</span>
                    <span className={`font-semibold ${((salePrice - totalCost) / salePrice * 100) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {salePrice ? (((salePrice - totalCost) / salePrice * 100).toFixed(2)) : 0}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-sm text-gray-600">基础成本</span>
                    <span className="font-semibold text-blue-600">
                      ¥{formatNumber(((parseFloat(purchaseCost) || 0) + (parseFloat(shippingCost) || 0) + (parseFloat(packagingCost) || 0)).toFixed(2))}
                    </span>
                  </div>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-sm text-gray-600">平台手续费</span>
                    <span className="font-semibold text-orange-600">
                      ¥{formatNumber((salePrice * ((parseFloat(platformFee) || 0) / 100)).toFixed(2))}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* ROI反推计算分区 */}
            {showReverseCalculator && (
              <div className="mt-8 p-6 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl border border-purple-200">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                  <span className="mr-2">🎯</span>
                  ROI 反推计算
                  <span className="text-xs text-gray-500 ml-2 font-normal">
                    (输入任意2个参数，自动计算第3个)
                  </span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* 广告费 */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      广告费 (¥)
                    </label>
                    <input
                      type="text"
                      value={adCost}
                      onChange={(e) => handleAdCostChange(e.target.value)}
                      onBlur={() => handleBlur('adCost', adCost)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                      placeholder="请输入广告费用"
                    />
                  </div>

                  {/* 实际ROI */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      实际ROI目标
                    </label>
                    <input
                      type="text"
                      value={targetROI}
                      onChange={(e) => handleTargetROIChange(e.target.value)}
                      onBlur={() => handleBlur('targetROI', targetROI)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                      placeholder="请输入目标ROI"
                    />
                  </div>

                  {/* 预估退货率 */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      预估退货率 (%)
                    </label>
                    <input
                      type="text"
                      value={estimatedReturnRate}
                      onChange={(e) => handleEstimatedReturnRateChange(e.target.value)}
                      onBlur={() => handleBlur('estimatedReturnRate', estimatedReturnRate)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                      placeholder="请输入预估退货率"
                    />
                  </div>

                  {/* 基础运费 */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      基础运费 (¥/单)
                      <span className="text-xs text-gray-500 ml-2">
                        (每单退货的运费成本)
                      </span>
                    </label>
                    <input
                      type="text"
                      value={baseShippingFee}
                      onChange={(e) => handleBaseShippingFeeChange(e.target.value)}
                      onBlur={() => handleBlur('baseShippingFee', baseShippingFee)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                      placeholder="请输入每单退货运费"
                    />
                  </div>

                  {/* 订单数 */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      订单数（双）
                    </label>
                    <input
                      type="text"
                      value={orderCount}
                      onChange={(e) => handleOrderCountChange(e.target.value)}
                      onBlur={() => handleBlur('orderCount', orderCount)}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                      placeholder="请输入鞋子数量"
                    />
                  </div>

                  {/* 实际收入 */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      实际收入 (¥)
                      <span className="text-xs text-gray-500 ml-2">
                        ({isManualActualRevenue ? '手动输入' : '自动计算 = 销售单价 × 订单数'})
                      </span>
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={actualRevenue}
                        onChange={(e) => handleActualRevenueChange(e.target.value)}
                        onBlur={() => handleBlur('actualRevenue', actualRevenue)}
                        className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all ${
                          isManualActualRevenue
                            ? 'border-blue-300 bg-blue-50'
                            : 'border-2 border-purple-300 bg-purple-50'
                        }`}
                        placeholder={isManualActualRevenue ? "请输入实际收入" : "实际收入将自动计算"}
                      />
                      {isManualActualRevenue && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsManualActualRevenue(false);
                            setEditingField(null);
                          }}
                          className="absolute right-2 top-1/2 transform -translate-y-1/2 text-xs text-blue-600 hover:text-blue-800 bg-white px-2 py-1 rounded border border-blue-300"
                        >
                          自动计算
                        </button>
                      )}
                    </div>
                    {!isManualActualRevenue && (
                      <p className="text-xs text-gray-500 mt-1">
                        提示：可直接输入以启用手动模式（如考虑优惠券折扣）
                      </p>
                    )}
                  </div>
                </div>

                {/* 实际利润收入 */}
                <div className="mt-4 space-y-2">
                  <label className="block text-sm font-medium text-gray-700">
                    实际利润收入 (¥)
                    <span className="text-xs text-gray-500 ml-2">
                      (自动计算 = 基础利润 - 退货数量×退货减少的利润 - 退货数量×基础运费)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={expectedRevenue}
                    onChange={(e) => handleExpectedRevenueChange(e.target.value)}
                    onBlur={() => handleBlur('expectedRevenue', expectedRevenue)}
                    className="w-full px-4 py-3 border-2 border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all bg-purple-50"
                    placeholder="实际利润收入将自动计算"
                    readOnly
                  />
                </div>

                {/* 反推计算结果 */}
                {(adCost || targetROI || actualRevenue) && (
                  <div className="mt-6 p-4 bg-white rounded-lg border border-purple-200">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">计算结果</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">销售单价:</span>
                        <span className="font-semibold text-blue-600">
                          ¥{formatNumber((parseFloat(salePrice) || 0).toFixed(2))}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">订单数:</span>
                        <span className="font-semibold text-purple-600">
                          {orderCount || '1'} 双
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">实际收入:</span>
                        <div className="flex items-center">
                          <span className={`font-semibold ${isManualActualRevenue ? 'text-blue-600' : 'text-green-600'}`}>
                            ¥{formatNumber(actualRevenue)}
                          </span>
                          {isManualActualRevenue && (
                            <span className="ml-2 text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded">
                              手动
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">总产品成本:</span>
                        <span className="font-semibold text-orange-600">
                          ¥{formatNumber(((parseFloat(totalCost) || 0) * (parseInt(orderCount) || 1)).toFixed(2))}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">总投资:</span>
                        <span className="font-semibold text-purple-600">
                          ¥{formatNumber(((parseFloat(totalCost) || 0) * (parseInt(orderCount) || 1) + (parseFloat(adCost) || 0)).toFixed(2))}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">预估退货率:</span>
                        <span className="font-semibold text-yellow-600">
                          {estimatedReturnRate || '0.00'}%
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">实际ROI:</span>
                        <span className="font-semibold text-blue-600">
                          {(() => {
                            const sale = parseFloat(salePrice) || 0;
                            const cost = parseFloat(totalCost) || 0;
                            const orderCountValue = parseInt(orderCount) || 1;
                            const adCostValue = parseFloat(adCost) || 0;
                            const estimatedReturnRateValue = parseFloat(estimatedReturnRate) || 0;
                            const baseShippingFeeValue = parseFloat(baseShippingFee) || 0;

                            const totalProductCost = cost * orderCountValue;
                            const actualRevenueValue = sale * orderCountValue;
                            const unitBaseProfit = sale - cost;
                            const returnOrderCount = orderCountValue * (estimatedReturnRateValue / 100);
                            const lostProfitFromReturns = returnOrderCount * unitBaseProfit;
                            const returnShippingCost = returnOrderCount * baseShippingFeeValue;
                            const baseProfit = actualRevenueValue - adCostValue - totalProductCost;
                            const actualProfit = baseProfit - lostProfitFromReturns - returnShippingCost;

                            return (totalProductCost + adCostValue) > 0
                              ? (actualProfit / (totalProductCost + adCostValue)).toFixed(2)
                              : '0.00';
                          })()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">目标ROI:</span>
                        <span className="font-semibold text-purple-600">
                          {targetROI || '0.00'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-purple-200">
                      <h5 className="text-sm font-semibold text-gray-700 mb-3">利润分析（最新修正公式）</h5>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">基础利润:</span>
                          <span className="font-semibold text-blue-600">
                            ¥{formatNumber(((parseFloat(salePrice) || 0) * (parseInt(orderCount) || 1) - (parseFloat(adCost) || 0) - (parseFloat(totalCost) || 0) * (parseInt(orderCount) || 1)).toFixed(2))}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">预估退货订单数:</span>
                          <span className="font-semibold text-yellow-600">
                            {((parseInt(orderCount) || 1) * ((parseFloat(estimatedReturnRate) || 0) / 100)).toFixed(2)} 双
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">单件基础利润:</span>
                          <span className="font-semibold text-blue-600">
                            ¥{formatNumber(((parseFloat(salePrice) || 0) - (parseFloat(totalCost) || 0)).toFixed(2))}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">退货减少的利润:</span>
                          <span className="font-semibold text-orange-600">
                            ¥{formatNumber(((parseInt(orderCount) || 1) * ((parseFloat(estimatedReturnRate) || 0) / 100) * ((parseFloat(salePrice) || 0) - (parseFloat(totalCost) || 0))).toFixed(2))}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">退货运费成本:</span>
                          <span className="font-semibold text-red-600">
                            ¥{formatNumber(((parseInt(orderCount) || 1) * ((parseFloat(estimatedReturnRate) || 0) / 100) * (parseFloat(baseShippingFee) || 0)).toFixed(2))}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600">实际利润:</span>
                          <span className="font-semibold text-green-600">
                            ¥{formatNumber((parseFloat(expectedRevenue) || 0).toFixed(2))}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 使用说明 */}
                <div className="mt-4 p-3 bg-purple-50 rounded-lg">
                  <p className="text-xs text-gray-600">
                    <strong>使用说明：</strong>此分区用于ROI计算分析。实际收入默认基于销售单价和订单数自动计算，也支持手动输入（如考虑优惠券折扣）；输入广告费可计算目标ROI，或输入目标ROI可分析所需条件。订单数、预估退货率和基础运费会影响最终的实际利润计算。
                    <br />
                    <strong>最新修正的计算公式：</strong>
                    <br />
                    <strong>实际收入：</strong>支持两种模式：
                    <br />
                    &nbsp;&nbsp;• 自动计算：实际收入 = 销售单价 × 订单数
                    <br />
                    &nbsp;&nbsp;• 手动输入：直接输入实际收入（考虑优惠券、折扣等因素）
                    <br />
                    <strong>总产品成本：</strong>总产品成本 = 单件成本 × 订单数
                    <br />
                    <strong>基础利润：</strong>基础利润 = 实际收入 - 广告费 - 总产品成本
                    <br />
                    <strong>单件基础利润：</strong>单件基础利润 = 销售价 - 单件成本
                    <br />
                    <strong>预估退货订单数：</strong>预估退货订单数 = 订单数 × 预估退货率
                    <br />
                    <strong>退货减少的利润：</strong>退货减少的利润 = 退货数量 × 单件基础利润
                    <br />
                    <strong>退货成本：</strong>退货成本 = 退货数量 × 基础运费（每单退货的运费成本）
                    <br />
                    <strong>实际利润：</strong>实际利润 = 基础利润 - 退货减少的利润 - 退货成本
                    <br />
                    <strong>ROI：</strong>ROI = 实际利润 / (总产品成本 + 广告费)（用实际利润做分子，更贴近最终回报）
                  </p>
                </div>
              </div>
            )}

            {/* 计算公式说明 */}
            <div className="mt-8 p-4 bg-gray-50 rounded-lg">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">计算公式说明</h3>
              <div className="text-xs text-gray-600 space-y-1">
                <div>• 基础成本 = 进货成本 + 运费 + 包材</div>
                <div>• 平台手续费 = 销售价 × 平台手续费率</div>
                <div>• 总成本 = 基础成本 + 平台手续费</div>
                <div>• 利润 = 销售价 - 总成本</div>
                <div>• 保本ROI = 销售价 / 利润</div>
                <div>• 实际保本ROI = 保本ROI / (1 - 退货率/100)</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ROICalculator;
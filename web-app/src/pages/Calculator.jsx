import React, { useState, useEffect } from 'react';
import { calculateROI } from '../../shared/calculator/roiCalculator.js';
import { formatCurrency, formatPercentage, formatNumber } from '../../shared/utils/formatters.js';
import { validateCalculatorParams } from '../../shared/utils/validators.js';
import { CALCULATOR_VALUES } from '../../shared/constants/calculator.js';
import { CalculationService } from '../services/dataService.js';
import { useAuth } from '../context/AuthContext';

/**
 * ROI计算器页面组件
 */
const Calculator = () => {
  const { user } = useAuth();

  // 基础输入状态
  const [salePrice, setSalePrice] = useState('');
  const [totalCost, setTotalCost] = useState('');
  const [platformFee, setPlatformFee] = useState('');
  const [platformRate, setPlatformRate] = useState('');
  const [estimatedReturnRate, setEstimatedReturnRate] = useState('');
  const [baseShippingFee, setBaseShippingFee] = useState('');

  // 扩展输入状态（在主计算完成后显示）
  const [adCost, setAdCost] = useState('');
  const [targetROI, setTargetROI] = useState('');
  const [expectedRevenue, setExpectedRevenue] = useState('');
  const [actualROI, setActualROI] = useState('');

  // 计算结果状态
  const [calculationResult, setCalculationResult] = useState(null);
  const [errors, setErrors] = useState([]);
  const [saveStatus, setSaveStatus] = useState('');

  // 自动计算产品总成本
  const [autoCalculatedCost, setAutoCalculatedCost] = useState(false);

  // 计算名称输入
  const [calculationName, setCalculationName] = useState('');
  const [showSaveModal, setShowSaveModal] = useState(false);

  // 输入处理函数
  const handleNumberInput = (value, setter, allowDecimal = true, min = 0) => {
    if (value === '' || value === undefined) {
      setter('');
      return;
    }

    // 移除非数字字符（保留小数点）
    let numValue = value.replace(/[^\d.]/g, '');

    // 处理小数点
    const parts = numValue.split('.');
    if (parts.length > 2) {
      numValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数位数
    if (allowDecimal && parts.length > 1 && parts[1].length > 2) {
      numValue = parts[0] + '.' + parts[1].substring(0, 2);
    } else if (!allowDecimal && parts.length > 1) {
      numValue = parts[0];
    }

    // 转换为数字并验证范围
    const parsedValue = parseFloat(numValue);
    if (!isNaN(parsedValue) && parsedValue >= min) {
      setter(numValue);
    } else if (numValue === '') {
      setter('');
    }
  };

  const handlePercentageInput = (value, setter) => {
    handleNumberInput(value, setter, true, 0);
  };

  // 自动计算产品总成本
  const calculateTotalCost = () => {
    const sale = parseFloat(salePrice) || 0;
    const fee = parseFloat(platformFee) || 0;
    const rate = parseFloat(platformRate) || 0;
    const shipping = parseFloat(baseShippingFee) || 0;

    if (sale > 0) {
      const platformFeeAmount = sale * (rate / 100);
      const total = sale - platformFeeAmount - shipping;
      setTotalCost(total > 0.01 ? total.toFixed(2) : '0.01');
      setAutoCalculatedCost(true);
    }
  };

  // 重置产品总成本
  const resetTotalCost = () => {
    setTotalCost('');
    setAutoCalculatedCost(false);
  };

  // 主计算函数
  const handleCalculate = () => {
    const params = {
      salePrice,
      totalCost,
      adCost: parseFloat(adCost) || 0,
      orderCount: 1,
      estimatedReturnRate,
      baseShippingFee: parseFloat(baseShippingFee) || 0,
      platformRate: parseFloat(platformRate) || 0,
      platformFee: parseFloat(platformFee) || 0
    };

    const validation = validateCalculatorParams(params);
    if (!validation.valid) {
      setErrors(validation.errors);
      setCalculationResult(null);
      return;
    }

    setErrors([]);

    const result = calculateROI(validation.params);
    setCalculationResult(result);
  };

  // 反向计算函数
  const handleReverseCalculate = (field, value) => {
    if (!calculationResult) return;

    const numValue = parseFloat(value);
    if (isNaN(numValue) || numValue <= 0) return;

    const { profitPerOrder } = calculationResult;

    if (field === 'targetROI') {
      // 根据目标ROI计算预计收入
      const expectedRevenue = numValue * profitPerOrder;
      setExpectedRevenue(expectedRevenue.toFixed(2));
    } else if (field === 'expectedRevenue') {
      // 根据预计收入计算实际ROI
      const actualROIValue = numValue / profitPerOrder;
      setActualROI(actualROIValue.toFixed(2));
    }
  };

  // 监听广告费变化，计算实际ROI
  useEffect(() => {
    if (calculationResult && adCost) {
      const adCostValue = parseFloat(adCost) || 0;
      const { profitPerOrder } = calculationResult;
      const actualRevenue = profitPerOrder - adCostValue;

      if (actualRevenue > 0) {
        const actualROIValue = profitPerOrder / adCostValue;
        setActualROI(actualROIValue.toFixed(2));
      } else {
        setActualROI('0');
      }
    }
  }, [adCost, calculationResult]);

  // 保存计算结果
  const handleSaveCalculation = async () => {
    if (!user) {
      setSaveStatus('请先登录后再保存计算结果');
      return;
    }

    if (!calculationResult) {
      setSaveStatus('请先完成计算后再保存');
      return;
    }

    if (!calculationName.trim()) {
      setSaveStatus('请输入计算名称');
      return;
    }

    try {
      setSaveStatus('');

      const calculationData = {
        name: calculationName.trim(),
        salePrice: parseFloat(salePrice),
        totalCost: parseFloat(totalCost),
        platformFee: parseFloat(platformFee) || 0,
        platformRate: parseFloat(platformRate) || 0,
        estimatedReturnRate: parseFloat(estimatedReturnRate) || 0,
        baseShippingFee: parseFloat(baseShippingFee) || 0,
        adCost: parseFloat(adCost) || 0,
        roi: calculationResult.roi,
        profitPerOrder: calculationResult.profitPerOrder,
        totalPlatformFee: calculationResult.totalPlatformFee,
        effectiveMarginRate: calculationResult.effectiveMarginRate,
        actualRevenue: calculationResult.actualRevenue,
        returnLoss: calculationResult.returnLoss,
        // 包含计算结果的所有详细信息
        calculationDetails: calculationResult
      };

      await CalculationService.createCalculation(calculationData);
      setSaveStatus('success');
      setCalculationName('');
      setShowSaveModal(false);

      // 3秒后清除成功状态
      setTimeout(() => setSaveStatus(''), 3000);
    } catch (error) {
      console.error('Save calculation error:', error);
      setSaveStatus('error');
    }
  };

  // 重置所有计算
  const handleReset = () => {
    setSalePrice('');
    setTotalCost('');
    setPlatformFee('');
    setPlatformRate('');
    setEstimatedReturnRate('');
    setBaseShippingFee('');
    setAdCost('');
    setTargetROI('');
    setExpectedRevenue('');
    setActualROI('');
    setCalculationResult(null);
    setErrors([]);
    setAutoCalculatedCost(false);
    setCalculationName('');
    setShowSaveModal(false);
    setSaveStatus('');
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      {/* 标题 */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">ROI 计算器</h1>
        <p className="text-gray-600">计算电商广告投放的投资回报率</p>

        {/* 保存状态提示 */}
        {saveStatus && (
          <div className={`mt-4 inline-flex items-center px-4 py-2 rounded-md text-sm ${
            saveStatus === 'success' ? 'bg-green-100 text-green-800' :
            saveStatus === 'error' ? 'bg-red-100 text-red-800' :
            'bg-yellow-100 text-yellow-800'
          }`}>
            {saveStatus === 'success' ? (
              <>
                <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                计算结果已保存
              </>
            ) : saveStatus === 'error' ? (
              <>
                <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                保存失败，请重试
              </>
            ) : (
              <>
                <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
                {saveStatus}
              </>
            )}
          </div>
        )}
      </div>

      {/* 错误显示 */}
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">计算错误</h3>
              <div className="mt-2 text-sm text-red-700">
                <ul className="list-disc pl-5 space-y-1">
                  {errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 主要输入区域 */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-6">基础参数</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 销售价 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              销售价 (元)
            </label>
            <input
              type="text"
              value={salePrice}
              onChange={(e) => handleNumberInput(e.target.value, setSalePrice)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0.00"
            />
          </div>

          {/* 单件成本 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              单件成本 (元)
              <button
                type="button"
                onClick={calculateTotalCost}
                className="ml-2 text-xs text-blue-600 hover:text-blue-800"
              >
                自动计算
              </button>
              {autoCalculatedCost && (
                <button
                  type="button"
                  onClick={resetTotalCost}
                  className="ml-1 text-xs text-gray-500 hover:text-gray-700"
                >
                  重置
                </button>
              )}
            </label>
            <input
              type="text"
              value={totalCost}
              onChange={(e) => handleNumberInput(e.target.value, setTotalCost)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0.00"
            />
          </div>

          {/* 平台固定费用 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              平台固定费用 (元)
            </label>
            <input
              type="text"
              value={platformFee}
              onChange={(e) => handleNumberInput(e.target.value, setPlatformFee)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0.00"
            />
          </div>

          {/* 平台扣点率 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              平台扣点率 (%)
            </label>
            <input
              type="text"
              value={platformRate}
              onChange={(e) => handlePercentageInput(e.target.value, setPlatformRate)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0.00"
            />
          </div>

          {/* 预估退货率 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              预估退货率 (%)
            </label>
            <input
              type="text"
              value={estimatedReturnRate}
              onChange={(e) => handlePercentageInput(e.target.value, setEstimatedReturnRate)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0.00"
            />
          </div>

          {/* 基础运费 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              基础运费 (元)
            </label>
            <input
              type="text"
              value={baseShippingFee}
              onChange={(e) => handleNumberInput(e.target.value, setBaseShippingFee)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="0.00"
            />
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="mt-8 flex justify-center space-x-4">
          <button
            onClick={handleCalculate}
            className="px-6 py-3 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            计算 ROI
          </button>
          <button
            onClick={handleReset}
            className="px-6 py-3 bg-gray-300 text-gray-700 font-medium rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
          >
            重置
          </button>
        </div>
      </div>

      {/* 计算结果 */}
      {calculationResult && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-800">计算结果</h2>
            {user && (
              <button
                onClick={() => setShowSaveModal(true)}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V2" />
                </svg>
                保存计算
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {formatNumber(calculationResult.roi)}
              </div>
              <div className="text-sm text-gray-600 mt-1">保本ROI</div>
            </div>

            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {formatCurrency(calculationResult.profitPerOrder)}
              </div>
              <div className="text-sm text-gray-600 mt-1">每单利润</div>
            </div>

            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">
                {formatCurrency(calculationResult.totalPlatformFee)}
              </div>
              <div className="text-sm text-gray-600 mt-1">平台费用</div>
            </div>

            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {formatPercentage(calculationResult.effectiveMarginRate)}
              </div>
              <div className="text-sm text-gray-600 mt-1">毛利率</div>
            </div>
          </div>

          {/* 详细信息 */}
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="text-lg font-medium text-gray-800 mb-4">详细信息</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">销售价:</span>
                <span className="font-medium">{formatCurrency(calculationResult.salePrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">单件成本:</span>
                <span className="font-medium">{formatCurrency(calculationResult.totalCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">平台固定费用:</span>
                <span className="font-medium">{formatCurrency(calculationResult.platformFee)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">平台扣点费用:</span>
                <span className="font-medium">{formatCurrency(calculationResult.platformRateAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">退货损失:</span>
                <span className="font-medium">{formatCurrency(calculationResult.returnLoss)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">实际收入:</span>
                <span className="font-medium">{formatCurrency(calculationResult.actualRevenue)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 扩展计算区域 - 只在主计算完成后显示 */}
      {calculationResult && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-6">广告投放分析</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* 广告费 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                广告费 (元)
              </label>
              <input
                type="text"
                value={adCost}
                onChange={(e) => handleNumberInput(e.target.value, setAdCost)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0.00"
              />
            </div>

            {/* 目标ROI */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                目标ROI
              </label>
              <input
                type="text"
                value={targetROI}
                onChange={(e) => {
                  handleNumberInput(e.target.value, setTargetROI);
                  handleReverseCalculate('targetROI', e.target.value);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0.00"
              />
            </div>

            {/* 预计收入 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                预计收入 (元)
              </label>
              <input
                type="text"
                value={expectedRevenue}
                onChange={(e) => {
                  handleNumberInput(e.target.value, setExpectedRevenue);
                  handleReverseCalculate('expectedRevenue', e.target.value);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0.00"
              />
            </div>
          </div>

          {/* 实际ROI结果 */}
          {actualROI && (
            <div className="mt-6 p-4 bg-green-50 rounded-lg">
              <div className="text-center">
                <div className="text-lg font-medium text-gray-700 mb-2">实际ROI</div>
                <div className="text-3xl font-bold text-green-600">
                  {formatNumber(actualROI)}
                </div>
                <div className="text-sm text-gray-600 mt-2">
                  广告费: {formatCurrency(parseFloat(adCost) || 0)} |
                  每单利润: {formatCurrency(calculationResult.profitPerOrder)}
                </div>
              </div>
            </div>
          )}

          {/* 分析结果 */}
          {adCost && (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="text-center p-4 bg-orange-50 rounded-lg">
                <div className="text-lg font-medium text-gray-700 mb-2">广告成本占比</div>
                <div className="text-2xl font-bold text-orange-600">
                  {formatPercentage((parseFloat(adCost) / calculationResult.actualRevenue) * 100)}
                </div>
              </div>

              <div className="text-center p-4 bg-indigo-50 rounded-lg">
                <div className="text-lg font-medium text-gray-700 mb-2">净利润率</div>
                <div className="text-2xl font-bold text-indigo-600">
                  {formatPercentage(((calculationResult.profitPerOrder - parseFloat(adCost)) / calculationResult.actualRevenue) * 100)}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 保存计算模态框 */}
      {showSaveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-medium text-gray-900 mb-4">保存计算结果</h3>

            {!user ? (
              <div className="text-center py-4">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">需要登录</h3>
                <p className="mt-1 text-sm text-gray-500">请先登录后再保存计算结果</p>
                <div className="mt-6 flex justify-center space-x-3">
                  <button
                    onClick={() => setShowSaveModal(false)}
                    className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                  >
                    取消
                  </button>
                  <a
                    href="/login"
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    去登录
                  </a>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    计算名称 *
                  </label>
                  <input
                    type="text"
                    value={calculationName}
                    onChange={(e) => setCalculationName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder="例如：春季T恤广告ROI计算"
                    autoFocus
                  />
                  {saveStatus && saveStatus !== 'success' && saveStatus !== 'error' && (
                    <p className="mt-1 text-sm text-red-600">{saveStatus}</p>
                  )}
                </div>

                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">计算概要</h4>
                  <div className="space-y-1 text-sm text-gray-600">
                    <div>销售价: {formatCurrency(parseFloat(salePrice) || 0)}</div>
                    <div>ROI: {formatNumber(calculationResult?.roi || 0)}</div>
                    <div>利润: {formatCurrency(calculationResult?.profitPerOrder || 0)}</div>
                  </div>
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => {
                      setShowSaveModal(false);
                      setCalculationName('');
                      setSaveStatus('');
                    }}
                    className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleSaveCalculation}
                    disabled={!calculationName.trim() || saveStatus === 'success'}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {saveStatus === 'success' ? '已保存' : '保存'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Calculator;
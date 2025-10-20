/**
 * 数据格式化工具函数
 */

/**
 * 格式化货币
 * @param {number} value - 金额
 * @param {string} currency - 货币代码
 * @param {string} locale - 地区代码
 * @returns {string} 格式化后的货币字符串
 */
export function formatCurrency(value, currency = 'CNY', locale = 'zh-CN') {
  if (typeof value !== 'number' || isNaN(value)) {
    return '¥0.00';
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value);
  } catch (error) {
    // 降级处理
    return `¥${value.toFixed(2)}`;
  }
}

/**
 * 格式化百分比
 * @param {number} value - 百分比值
 * @param {number} decimals - 小数位数
 * @returns {string} 格式化后的百分比字符串
 */
export function formatPercentage(value, decimals = 2) {
  if (typeof value !== 'number' || isNaN(value)) {
    return '0.00%';
  }

  return `${value.toFixed(decimals)}%`;
}

/**
 * 格式化数字
 * @param {number} value - 数字
 * @param {string} locale - 地区代码
 * @returns {string} 格式化后的数字字符串
 */
export function formatNumber(value, locale = 'zh-CN') {
  if (typeof value !== 'number' || isNaN(value)) {
    return '0';
  }

  try {
    return new Intl.NumberFormat(locale).format(value);
  } catch (error) {
    // 降级处理
    return value.toString();
  }
}

/**
 * 格式化日期
 * @param {Date|string|number} date - 日期
 * @param {string} locale - 地区代码
 * @param {Object} options - 格式选项
 * @returns {string} 格式化后的日期字符串
 */
export function formatDate(date, locale = 'zh-CN', options = {}) {
  const dateObj = new Date(date);

  if (isNaN(dateObj.getTime())) {
    return '无效日期';
  }

  const defaultOptions = {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    ...options
  };

  try {
    return new Intl.DateTimeFormat(locale, defaultOptions).format(dateObj);
  } catch (error) {
    // 降级处理
    return dateObj.toISOString().split('T')[0];
  }
}

/**
 * 格式化相对时间
 * @param {Date|string|number} date - 日期
 * @returns {string} 相对时间字符串
 */
export function formatRelativeTime(date) {
  const dateObj = new Date(date);
  const now = new Date();
  const diffMs = now - dateObj;
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) {
    return '刚刚';
  } else if (diffMins < 60) {
    return `${diffMins}分钟前`;
  } else if (diffHours < 24) {
    return `${diffHours}小时前`;
  } else if (diffDays < 7) {
    return `${diffDays}天前`;
  } else {
    return formatDate(dateObj, 'zh-CN', {
      month: 'short',
      day: 'numeric'
    });
  }
}

/**
 * 格式化文件大小
 * @param {number} bytes - 字节数
 * @returns {string} 格式化后的文件大小字符串
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';

  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * 格式化电话号码
 * @param {string} phone - 电话号码
 * @returns {string} 格式化后的电话号码
 */
export function formatPhone(phone) {
  if (!phone) return '';

  // 移除非数字字符
  const cleaned = phone.replace(/\D/g, '');

  // 中国手机号格式化
  if (cleaned.length === 11 && cleaned.startsWith('1')) {
    return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 7)} ${cleaned.slice(7)}`;
  }

  return cleaned;
}

/**
 * 格式化URL
 * @param {string} url - URL地址
 * @param {number} maxLength - 最大长度
 * @returns {string} 格式化后的URL字符串
 */
export function formatUrl(url, maxLength = 50) {
  if (!url) return '';

  try {
    const urlObj = new URL(url);
    const domain = urlObj.hostname;
    const path = urlObj.pathname;

    if (domain.length + path.length <= maxLength) {
      return url;
    }

    return `${domain}${path.slice(0, Math.max(1, maxLength - domain.length - 3))}...`;
  } catch (error) {
    return url.length > maxLength ? `${url.slice(0, maxLength - 3)}...` : url;
  }
}

/**
 * 格式化文本截断
 * @param {string} text - 文本内容
 * @param {number} maxLength - 最大长度
 * @param {string} suffix - 后缀
 * @returns {string} 截断后的文本
 */
export function truncateText(text, maxLength = 100, suffix = '...') {
  if (!text || text.length <= maxLength) {
    return text;
  }

  return text.slice(0, maxLength - suffix.length) + suffix;
}

/**
 * 格式化千分位分隔符
 * @param {number} num - 数字
 * @returns {string} 格式化后的数字字符串
 */
export function formatThousands(num) {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * 安全的JSON字符串化
 * @param {any} data - 数据
 * @param {number} space - 缩进空格数
 * @returns {string} JSON字符串
 */
export function safeJsonStringify(data, space = 2) {
  try {
    return JSON.stringify(data, null, space);
  } catch (error) {
    return String(data);
  }
}

/**
 * 格式化计算结果显示
 * @param {Object} result - 计算结果
 * @returns {Object} 格式化后的结果
 */
export function formatCalculationResult(result) {
  if (!result || !result.output) {
    return result;
  }

  const { output } = result;

  return {
    ...result,
    output: {
      ...output,
      actualProfit: formatCurrency(output.actualProfit),
      roi: formatPercentage(output.roi),
      unitActualProfit: formatCurrency(output.unitActualProfit),
      breakEvenROI: formatThousands(output.breakEvenROI),
      totalInvestment: formatCurrency(
        (result.calculations?.totalInvestment || 0)
      ),
      returnRate: formatPercentage(output.returnRate)
    }
  };
}

/**
 * 格式化表格数据
 * @param {Array} data - 表格数据数组
 * @param {Array} columns - 列配置
 * @returns {Array} 格式化后的表格数据
 */
export function formatTableData(data, columns) {
  if (!Array.isArray(data)) {
    return [];
  }

  return data.map(row => {
    const formattedRow = {};

    columns.forEach(column => {
      const value = row[column.key];

      if (column.formatter && typeof column.formatter === 'function') {
        formattedRow[column.key] = column.formatter(value, row);
      } else if (column.type === 'currency') {
        formattedRow[column.key] = formatCurrency(value);
      } else if (column.type === 'percentage') {
        formattedRow[column.key] = formatPercentage(value);
      } else if (column.type === 'date') {
        formattedRow[column.key] = formatDate(value);
      } else if (column.type === 'number') {
        formattedRow[column.key] = formatNumber(value);
      } else {
        formattedRow[column.key] = value;
      }
    });

    return formattedRow;
  });
}

/**
 * 格式化搜索关键词高亮
 * @param {string} text - 文本内容
 * @param {string} keyword - 搜索关键词
 * @param {string} className - 高亮CSS类名
 * @returns {string} 高亮后的HTML字符串
 */
export function highlightKeyword(text, keyword, className = 'highlight') {
  if (!text || !keyword) {
    return text;
  }

  const regex = new RegExp(`(${escapeRegExp(keyword)})`, 'gi');
  return text.replace(regex, `<span class="${className}">$1</span>`);
}

/**
 * 转义正则表达式特殊字符
 * @param {string} string - 字符串
 * @returns {string} 转义后的字符串
 */
function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// 导出默认配置
export const DEFAULT_FORMAT_CONFIG = {
  currency: 'CNY',
  locale: 'zh-CN',
  dateFormat: {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  },
  numberFormat: {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }
};
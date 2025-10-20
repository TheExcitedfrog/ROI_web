/**
 * 页面数据提取器
 * 用于从不同电商页面提取ROI计算所需的数据
 */

/**
 * 检测当前页面是否支持数据提取
 * @param {string} url - 当前页面URL
 * @returns {boolean} 是否支持
 */
export function isSupportedPage(url) {
    const supportedDomains = [
        'bytedance.com',
        'douyin.com',
        'toutiao.com',
        'oceanengine.com',
        'qianchuan.com',
        'kuaishou.com',
        'taobao.com',
        'tmall.com',
        'jd.com',
        'pinduoduo.com'
    ];

    try {
        const hostname = new URL(url).hostname;
        return supportedDomains.some(domain => hostname.includes(domain));
    } catch (error) {
        return false;
    }
}

/**
 * 提取巨量千川页面数据
 * @returns {Object|null} 提取的数据或null
 */
export function extractQianchuanData() {
    try {
        // 尝试获取商品信息
        const productSelectors = [
            '.product-title',
            '.product-name',
            '.goods-title',
            '[data-testid*="product"]'
        ];

        const priceSelectors = [
            '.price',
            '.amount',
            '.cost',
            '[data-testid*="price"]'
        ];

        const data = {
            platform: 'qianchuan',
            title: null,
            price: null,
            rawData: null
        };

        // 提取商品标题
        for (const selector of productSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                data.title = element.textContent?.trim() || element.title || null;
                if (data.title) break;
            }
        }

        // 提取价格
        for (const selector of priceSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                const priceText = element.textContent || element.innerText || '';
                const price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
                if (!isNaN(price) && price > 0) {
                    data.price = price;
                    break;
                }
            }
        }

        // 如果没有找到数据，尝试从页面标题中提取
        if (!data.title) {
            data.title = document.title;
        }

        return data.title || data.price ? data : null;
    } catch (error) {
        console.error('提取巨量千川数据失败:', error);
        return null;
    }
}

/**
 * 提取抖音页面数据
 * @returns {Object|null} 提取的数据或null
 */
export function extractDouyinData() {
    try {
        // 尝试获取商品信息
        const productSelectors = [
            '.product-title',
            '.goods-title',
            '.video-title',
            '[data-e2e="product-title"]'
        ];

        const priceSelectors = [
            '.price',
            '.amount',
            '[data-e2e="price"]'
        ];

        const data = {
            platform: 'douyin',
            title: null,
            price: null,
            rawData: null
        };

        // 提取商品标题
        for (const selector of productSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                data.title = element.textContent?.trim() || element.title || null;
                if (data.title) break;
            }
        }

        // 提取价格
        for (const selector of priceSelectors) {
            const element = document.querySelector(selector);
            if (element) {
                const priceText = element.textContent || element.innerText || '';
                const price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
                if (!isNaN(price) && price > 0) {
                    data.price = price;
                    break;
                }
            }
        }

        return data.title || data.price ? data : null;
    } catch (error) {
        console.error('提取抖音数据失败:', error);
        return null;
    }
}

/**
 * 提取淘宝页面数据
 * @returns {Object|null} 提取的数据或null
 */
export function extractTaobaoData() {
    try {
        const data = {
            platform: 'taobao',
            title: null,
            price: null,
            rawData: null
        };

        // 提取商品标题
        const titleElement = document.querySelector('.tb-main-title') ||
                           document.querySelector('[data-spm="title"]') ||
                           document.querySelector('h1');

        if (titleElement) {
            data.title = titleElement.textContent?.trim() || null;
        }

        // 提取价格
        const priceElement = document.querySelector('.tb-rmb-num') ||
                           document.querySelector('[data-spm="price"]') ||
                           document.querySelector('.price');

        if (priceElement) {
            const priceText = priceElement.textContent || '';
            const price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
            if (!isNaN(price) && price > 0) {
                data.price = price;
            }
        }

        return data.title || data.price ? data : null;
    } catch (error) {
        console.error('提取淘宝数据失败:', error);
        return null;
    }
}

/**
 * 提取京东页面数据
 * @returns {Object|null} 提取的数据或null
 */
export function extractJDData() {
    try {
        const data = {
            platform: 'jd',
            title: null,
            price: null,
            rawData: null
        };

        // 提取商品标题
        const titleElement = document.querySelector('.sku-name') ||
                           document.querySelector('[data-sku-name]') ||
                           document.querySelector('h1');

        if (titleElement) {
            data.title = titleElement.textContent?.trim() || null;
        }

        // 提取价格
        const priceElement = document.querySelector('.price') ||
                           document.querySelector('.p-price') ||
                           document.querySelector('[data-price]');

        if (priceElement) {
            const priceText = priceElement.textContent || '';
            const price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
            if (!isNaN(price) && price > 0) {
                data.price = price;
            }
        }

        return data.title || data.price ? data : null;
    } catch (error) {
        console.error('提取京东数据失败:', error);
        return null;
    }
}

/**
 * 提取拼多多页面数据
 * @returns {Object|null} 提取的数据或null
 */
export function extractPinduoduoData() {
    try {
        const data = {
            platform: 'pinduoduo',
            title: null,
            price: null,
            rawData: null
        };

        // 提取商品标题
        const titleElement = document.querySelector('.goods-title') ||
                           document.querySelector('[data-goods-title]') ||
                           document.querySelector('h1');

        if (titleElement) {
            data.title = titleElement.textContent?.trim() || null;
        }

        // 提取价格
        const priceElement = document.querySelector('.goods-price') ||
                           document.querySelector('[data-goods-price]') ||
                           document.querySelector('.price');

        if (priceElement) {
            const priceText = priceElement.textContent || '';
            const price = parseFloat(priceText.replace(/[^0-9.]/g, ''));
            if (!isNaN(price) && price > 0) {
                data.price = price;
            }
        }

        return data.title || data.price ? data : null;
    } catch (error) {
        console.error('提取拼多多数据失败:', error);
        return null;
    }
}

/**
 * 主提取函数 - 根据页面类型提取数据
 * @returns {Object|null} 提取的数据或null
 */
export function extractPageData() {
    const url = window.location.href;

    if (!isSupportedPage(url)) {
        return null;
    }

    const hostname = new URL(url).hostname;

    try {
        // 根据域名选择提取方法
        if (hostname.includes('bytedance.com') ||
            hostname.includes('qianchuan.com') ||
            hostname.includes('oceanengine.com')) {
            return extractQianchuanData();
        } else if (hostname.includes('douyin.com')) {
            return extractDouyinData();
        } else if (hostname.includes('taobao.com') || hostname.includes('tmall.com')) {
            return extractTaobaoData();
        } else if (hostname.includes('jd.com')) {
            return extractJDData();
        } else if (hostname.includes('pinduoduo.com')) {
            return extractPinduoduoData();
        }

        return null;
    } catch (error) {
        console.error('页面数据提取失败:', error);
        return null;
    }
}

/**
 * 获取页面基本信息
 * @returns {Object} 页面信息
 */
export function getPageInfo() {
    return {
        url: window.location.href,
        title: document.title,
        hostname: window.location.hostname,
        pathname: window.location.pathname,
        platform: detectPlatform(window.location.hostname)
    };
}

/**
 * 检测平台类型
 * @param {string} hostname - 域名
 * @returns {string} 平台名称
 */
function detectPlatform(hostname) {
    if (hostname.includes('bytedance.com') || hostname.includes('qianchuan.com')) {
        return 'qianchuan';
    } else if (hostname.includes('douyin.com')) {
        return 'douyin';
    } else if (hostname.includes('taobao.com') || hostname.includes('tmall.com')) {
        return 'taobao';
    } else if (hostname.includes('jd.com')) {
        return 'jd';
    } else if (hostname.includes('pinduoduo.com')) {
        return 'pinduoduo';
    } else if (hostname.includes('kuaishou.com')) {
        return 'kuaishou';
    } else {
        return 'unknown';
    }
}

export default {
    isSupportedPage,
    extractPageData,
    extractQianchuanData,
    extractDouyinData,
    extractTaobaoData,
    extractJDData,
    extractPinduoduoData,
    getPageInfo
};
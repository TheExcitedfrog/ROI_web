/**
 * 消息处理器
 * 处理扩展内部不同组件之间的消息通信
 */

export class MessageHandler {
  constructor() {
    this.handlers = new Map();
    this.setupDefaultHandlers();
  }

  setupDefaultHandlers() {
    // 注册默认消息处理器
    this.register('GET_STORAGE_DATA', this.handleGetStorageData);
    this.register('SET_STORAGE_DATA', this.handleSetStorageData);
    this.register('API_REQUEST', this.handleAPIRequest);
    this.register('CALCULATE_ROI', this.handleCalculateROI);
    this.register('EXTRACT_PAGE_DATA', this.handleExtractPageData);
    this.register('SHOW_NOTIFICATION', this.handleShowNotification);
    this.register('UPDATE_BADGE', this.handleUpdateBadge);
  }

  register(type, handler) {
    this.handlers.set(type, handler);
  }

  async handle(message, sender, sendResponse) {
    const { type, data, id } = message;

    if (!type) {
      return sendResponse({ success: false, error: '消息类型未指定' });
    }

    const handler = this.handlers.get(type);
    if (!handler) {
      return sendResponse({ success: false, error: `未知消息类型: ${type}` });
    }

    try {
      const result = await handler.call(this, data, sender);
      return sendResponse({ success: true, data: result, id });
    } catch (error) {
      console.error(`Error handling message ${type}:`, error);
      return sendResponse({
        success: false,
        error: error.message,
        id
      });
    }
  }

  // 存储数据处理器
  async handleGetStorageData(data) {
    const { key } = data;
    const { StorageManager } = await import('./storage.js');
    const storage = new StorageManager();
    return await storage.get(key);
  }

  async handleSetStorageData(data) {
    const { key, value } = data;
    const { StorageManager } = await import('./storage.js');
    const storage = new StorageManager();
    return await storage.set({ [key]: value });
  }

  // API请求处理器
  async handleAPIRequest(data) {
    const { method, endpoint, payload } = data;
    const { APIService } = await import('./api.js');
    const api = new APIService();

    switch (method) {
      case 'GET':
        return await api.get(endpoint, payload);
      case 'POST':
        return await api.post(endpoint, payload);
      case 'PUT':
        return await api.put(endpoint, payload);
      case 'DELETE':
        return await api.delete(endpoint);
      default:
        throw new Error(`不支持的HTTP方法: ${method}`);
    }
  }

  // ROI计算处理器
  async handleCalculateROI(data) {
    const { calculationParams } = data;
    const { calculateROI } = await import('./roiCalculator.js');
    return calculateROI(calculationParams);
  }

  // 页面数据提取处理器
  async handleExtractPageData(data) {
    const { url, selector } = data;
    const { PageDataExtractor } = await import('./pageExtractor.js');
    const extractor = new PageDataExtractor();
    return await extractor.extract(url, selector);
  }

  // 通知处理器
  async handleShowNotification(data) {
    const { title, message, type = 'basic' } = data;

    return chrome.notifications.create({
      type,
      iconUrl: chrome.runtime.getURL('assets/icons/icon48.png'),
      title,
      message
    });
  }

  // 徽章更新处理器
  async handleUpdateBadge(data) {
    const { text, color, tabId } = data;

    if (text !== undefined) {
      await chrome.action.setBadgeText({ text, tabId });
    }

    if (color) {
      await chrome.action.setBadgeBackgroundColor({ color, tabId });
    }
  }
}

// 消息发送工具类
export class MessageSender {
  static async sendToBackground(type, data) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type, data }, (response) => {
        resolve(response);
      });
    });
  }

  static async sendToContentScript(tabId, type, data) {
    return new Promise((resolve) => {
      chrome.tabs.sendMessage(tabId, { type, data }, (response) => {
        resolve(response);
      });
    });
  }

  static async broadcastToContentScripts(type, data) {
    const tabs = await chrome.tabs.query({});
    const promises = tabs.map(tab => {
      return this.sendToContentScript(tab.id, type, data).catch(() => null);
    });

    return Promise.all(promises);
  }

  static async sendToPopup(type, data) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type, data }, (response) => {
        resolve(response);
      });
    });
  }
}
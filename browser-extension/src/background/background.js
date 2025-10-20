/**
 * Background Service Worker
 * 处理插件的后台逻辑、事件监听和数据管理
 */

import { StorageManager } from '@shared/storage.js';
import { APIService } from '@shared/api.js';
import { MessageHandler } from '@shared/messages.js';

class BackgroundService {
  constructor() {
    this.storage = new StorageManager();
    this.api = new APIService();
    this.messageHandler = new MessageHandler();

    this.init();
  }

  async init() {
    console.log('ROI Calculator Extension - Background Service Started');

    // 初始化消息处理器
    this.setupMessageHandlers();

    // 设置事件监听器
    this.setupEventListeners();

    // 初始化存储
    await this.initializeStorage();
  }

  setupMessageHandlers() {
    // 处理来自content script和popup的消息
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      return this.messageHandler.handle(message, sender, sendResponse);
    });
  }

  setupEventListeners() {
    // 插件安装时的处理
    chrome.runtime.onInstalled.addListener(async (details) => {
      if (details.reason === 'install') {
        await this.handleInstall();
      } else if (details.reason === 'update') {
        await this.handleUpdate();
      }
    });

    // 标签页更新时的处理
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.status === 'complete') {
        this.handleTabUpdate(tabId, tab);
      }
    });

    // 标签页激活时的处理
    chrome.tabs.onActivated.addListener((activeInfo) => {
      this.handleTabActivated(activeInfo.tabId);
    });

    // 存储变化时的处理
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local') {
        this.handleStorageChange(changes);
      }
    });
  }

  async handleInstall() {
    console.log('Extension installed');

    // 设置默认配置
    await this.storage.set({
      settings: {
        autoCalculate: true,
        showNotifications: true,
        theme: 'light',
        language: 'zh-CN'
      },
      isFirstTime: true,
      version: chrome.runtime.getManifest().version
    });

    // 打开欢迎页面
    chrome.tabs.create({
      url: chrome.runtime.getURL('src/options/options.html?page=welcome')
    });
  }

  async handleUpdate() {
    console.log('Extension updated');

    const currentVersion = chrome.runtime.getManifest().version;
    const previousVersion = await this.storage.get('version');

    if (previousVersion !== currentVersion) {
      await this.storage.set({ version: currentVersion });

      // 显示更新通知
      chrome.notifications.create({
        type: 'basic',
        iconUrl: chrome.runtime.getURL('assets/icons/icon48.png'),
        title: 'ROI计算器已更新',
        message: `已更新到版本 ${currentVersion}`
      });
    }
  }

  handleTabUpdate(tabId, tab) {
    // 检查是否是支持的页面
    if (this.isSupportedPage(tab.url)) {
      // 向content script发送页面信息
      chrome.tabs.sendMessage(tabId, {
        type: 'PAGE_UPDATE',
        url: tab.url,
        title: tab.title
      }).catch(() => {
        // content script可能未加载，忽略错误
      });
    }
  }

  handleTabActivated(tabId) {
    chrome.tabs.get(tabId, (tab) => {
      if (this.isSupportedPage(tab.url)) {
        this.updateExtensionBadge(tabId);
      }
    });
  }

  async handleStorageChange(changes) {
    // 处理配置变化
    if (changes.settings) {
      // 通知所有打开的标签页配置已更新
      chrome.tabs.query({}, (tabs) => {
        tabs.forEach(tab => {
          if (this.isSupportedPage(tab.url)) {
            chrome.tabs.sendMessage(tab.id, {
              type: 'SETTINGS_UPDATED',
              settings: changes.settings.newValue
            }).catch(() => {});
          }
        });
      });
    }
  }

  isSupportedPage(url) {
    const supportedDomains = [
      'bytedance.com',
      'douyin.com',
      'toutiao.com',
      'oceanengine.com',
      'qianchuan.com',
      'byted.org',
      'kuaishou.com',
      'taobao.com',
      'tmall.com',
      'jd.com',
      'pinduoduo.com'
    ];

    try {
      const urlObj = new URL(url);
      return supportedDomains.some(domain =>
        urlObj.hostname.includes(domain)
      );
    } catch {
      return false;
    }
  }

  async updateExtensionBadge(tabId) {
    try {
      // 获取页面状态并更新徽章
      const status = await this.storage.get(`page_status_${tabId}`);

      if (status && status.hasData) {
        chrome.action.setBadgeText({
          text: 'ROI',
          tabId: tabId
        });
        chrome.action.setBadgeBackgroundColor({
          color: '#22c55e',
          tabId: tabId
        });
      } else {
        chrome.action.setBadgeText({
          text: '',
          tabId: tabId
        });
      }
    } catch (error) {
      console.error('Failed to update badge:', error);
    }
  }

  async initializeStorage() {
    // 确保必要的存储键存在
    const defaults = {
      calculations: [],
      settings: {
        autoCalculate: true,
        showNotifications: true,
        theme: 'light',
        language: 'zh-CN'
      }
    };

    for (const [key, value] of Object.entries(defaults)) {
      const existing = await this.storage.get(key);
      if (existing === null) {
        await this.storage.set({ [key]: value });
      }
    }
  }
}

// 初始化背景服务
const backgroundService = new BackgroundService();
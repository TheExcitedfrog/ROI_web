/**
 * 存储管理器
 * 处理Chrome扩展的本地存储和数据缓存
 */

export class StorageManager {
  constructor() {
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5分钟缓存
  }

  async get(key) {
    try {
      // 先检查缓存
      const cached = this.cache.get(key);
      if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
        return cached.value;
      }

      // 从Chrome存储获取
      const result = await chrome.storage.local.get(key);
      const value = result[key] || null;

      // 更新缓存
      this.cache.set(key, {
        value,
        timestamp: Date.now()
      });

      return value;
    } catch (error) {
      console.error(`Failed to get storage key ${key}:`, error);
      return null;
    }
  }

  async set(data) {
    try {
      await chrome.storage.local.set(data);

      // 更新缓存
      for (const [key, value] of Object.entries(data)) {
        this.cache.set(key, {
          value,
          timestamp: Date.now()
        });
      }

      return true;
    } catch (error) {
      console.error('Failed to set storage data:', error);
      return false;
    }
  }

  async remove(keys) {
    try {
      await chrome.storage.local.remove(keys);

      // 清除缓存
      if (Array.isArray(keys)) {
        keys.forEach(key => this.cache.delete(key));
      } else {
        this.cache.delete(keys);
      }

      return true;
    } catch (error) {
      console.error(`Failed to remove storage keys ${keys}:`, error);
      return false;
    }
  }

  async clear() {
    try {
      await chrome.storage.local.clear();
      this.cache.clear();
      return true;
    } catch (error) {
      console.error('Failed to clear storage:', error);
      return false;
    }
  }

  async getAll() {
    try {
      const result = await chrome.storage.local.get(null);
      return result;
    } catch (error) {
      console.error('Failed to get all storage data:', error);
      return {};
    }
  }

  // 缓存管理
  clearCache() {
    this.cache.clear();
  }

  // 批量操作
  async getMultiple(keys) {
    const result = await chrome.storage.local.get(keys);
    return keys.map(key => result[key]);
  }

  async setMultiple(data) {
    return await this.set(data);
  }
}
/**
 * 数据服务 - 处理数据持久化和状态管理
 */

import { calculationAPI, projectAPI, systemAPI } from './api.js';

// 本地存储键名
const STORAGE_KEYS = {
  CALCULATIONS: 'roi_calculations',
  PROJECTS: 'roi_projects',
  SETTINGS: 'roi_settings',
  CACHE_PREFIX: 'roi_cache_'
};

// 缓存过期时间（毫秒）
const CACHE_EXPIRY = {
  CALCULATIONS: 5 * 60 * 1000, // 5分钟
  PROJECTS: 10 * 60 * 1000, // 10分钟
  USER_STATS: 60 * 1000, // 1分钟
  SYSTEM_CONFIG: 24 * 60 * 60 * 1000 // 24小时
};

/**
 * 本地存储工具类
 */
class LocalStorage {
  static set(key, value, expiration = null) {
    try {
      const data = {
        value,
        timestamp: Date.now(),
        expiration
      };
      localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error('LocalStorage set error:', error);
    }
  }

  static get(key) {
    try {
      const item = localStorage.getItem(key);
      if (!item) return null;

      const data = JSON.parse(item);

      // 检查是否过期
      if (data.expiration && Date.now() > data.expiration) {
        localStorage.removeItem(key);
        return null;
      }

      return data.value;
    } catch (error) {
      console.error('LocalStorage get error:', error);
      return null;
    }
  }

  static remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error('LocalStorage remove error:', error);
    }
  }

  static clear() {
    try {
      localStorage.clear();
    } catch (error) {
      console.error('LocalStorage clear error:', error);
    }
  }
}

/**
 * 缓存管理
 */
class CacheManager {
  static set(key, data, expiration) {
    const cacheKey = `${STORAGE_KEYS.CACHE_PREFIX}${key}`;
    LocalStorage.set(cacheKey, data, Date.now() + expiration);
  }

  static get(key) {
    const cacheKey = `${STORAGE_KEYS.CACHE_PREFIX}${key}`;
    return LocalStorage.get(cacheKey);
  }

  static remove(key) {
    const cacheKey = `${STORAGE_KEYS.CACHE_PREFIX}${key}`;
    LocalStorage.remove(cacheKey);
  }

  static clear() {
    // 清除所有缓存
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith(STORAGE_KEYS.CACHE_PREFIX)) {
        LocalStorage.remove(key);
      }
    });
  }

  static cleanup() {
    // 清理过期的缓存
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith(STORAGE_KEYS.CACHE_PREFIX)) {
        LocalStorage.get(key); // 会自动检查过期并删除
      }
    });
  }
}

/**
 * 计算数据服务
 */
export class CalculationService {
  // 获取计算列表
  static async getCalculations(params = {}) {
    try {
      // 检查缓存
      const cacheKey = `calculations_${JSON.stringify(params)}`;
      const cached = CacheManager.get(cacheKey);
      if (cached) {
        return cached;
      }

      // 从API获取数据
      const response = await calculationAPI.getList(params);

      if (response.success) {
        // 缓存数据
        CacheManager.set(cacheKey, response.data, CACHE_EXPIRY.CALCULATIONS);

        // 保存到本地存储（离线使用）
        LocalStorage.set(STORAGE_KEYS.CALCULATIONS, response.data);

        return response.data;
      }

      throw new Error(response.error?.message || '获取计算列表失败');
    } catch (error) {
      console.error('Get calculations error:', error);

      // 如果API失败，尝试从本地存储获取
      const localData = LocalStorage.get(STORAGE_KEYS.CALCULATIONS);
      if (localData) {
        return localData;
      }

      throw error;
    }
  }

  // 创建计算
  static async createCalculation(calculationData) {
    try {
      const response = await calculationAPI.create(calculationData);

      if (response.success) {
        // 清除缓存
        CacheManager.remove('calculations');

        // 更新本地存储
        const localData = LocalStorage.get(STORAGE_KEYS.CALCULATIONS) || [];
        localData.unshift(response.data);
        LocalStorage.set(STORAGE_KEYS.CALCULATIONS, localData);

        return response.data;
      }

      throw new Error(response.error?.message || '创建计算失败');
    } catch (error) {
      console.error('Create calculation error:', error);
      throw error;
    }
  }

  // 更新计算
  static async updateCalculation(id, calculationData) {
    try {
      const response = await calculationAPI.update(id, calculationData);

      if (response.success) {
        // 清除缓存
        CacheManager.remove('calculations');

        // 更新本地存储
        const localData = LocalStorage.get(STORAGE_KEYS.CALCULATIONS) || [];
        const index = localData.findIndex(item => item.id === id);
        if (index !== -1) {
          localData[index] = response.data;
          LocalStorage.set(STORAGE_KEYS.CALCULATIONS, localData);
        }

        return response.data;
      }

      throw new Error(response.error?.message || '更新计算失败');
    } catch (error) {
      console.error('Update calculation error:', error);
      throw error;
    }
  }

  // 删除计算
  static async deleteCalculation(id) {
    try {
      const response = await calculationAPI.delete(id);

      if (response.success) {
        // 清除缓存
        CacheManager.remove('calculations');

        // 更新本地存储
        const localData = LocalStorage.get(STORAGE_KEYS.CALCULATIONS) || [];
        const filteredData = localData.filter(item => item.id !== id);
        LocalStorage.set(STORAGE_KEYS.CALCULATIONS, filteredData);

        return true;
      }

      throw new Error(response.error?.message || '删除计算失败');
    } catch (error) {
      console.error('Delete calculation error:', error);
      throw error;
    }
  }

  // 复制计算
  static async duplicateCalculation(id, name) {
    try {
      const response = await calculationAPI.duplicate(id, { name });

      if (response.success) {
        // 清除缓存
        CacheManager.remove('calculations');

        // 更新本地存储
        const localData = LocalStorage.get(STORAGE_KEYS.CALCULATIONS) || [];
        localData.unshift(response.data);
        LocalStorage.set(STORAGE_KEYS.CALCULATIONS, localData);

        return response.data;
      }

      throw new Error(response.error?.message || '复制计算失败');
    } catch (error) {
      console.error('Duplicate calculation error:', error);
      throw error;
    }
  }

  // 批量操作
  static async batchOperations(operations) {
    try {
      const results = await apiClient.batch(operations);

      // 如果有任何成功的操作，清除缓存
      const hasSuccess = results.some(result => result.success);
      if (hasSuccess) {
        CacheManager.remove('calculations');
        // 从API重新获取最新数据
        await this.getCalculations();
      }

      return results;
    } catch (error) {
      console.error('Batch operations error:', error);
      throw error;
    }
  }
}

/**
 * 项目数据服务
 */
export class ProjectService {
  // 获取项目列表
  static async getProjects(params = {}) {
    try {
      // 检查缓存
      const cacheKey = `projects_${JSON.stringify(params)}`;
      const cached = CacheManager.get(cacheKey);
      if (cached) {
        return cached;
      }

      // 从API获取数据
      const response = await projectAPI.getList(params);

      if (response.success) {
        // 缓存数据
        CacheManager.set(cacheKey, response.data, CACHE_EXPIRY.PROJECTS);

        // 保存到本地存储
        LocalStorage.set(STORAGE_KEYS.PROJECTS, response.data);

        return response.data;
      }

      throw new Error(response.error?.message || '获取项目列表失败');
    } catch (error) {
      console.error('Get projects error:', error);

      // 如果API失败，尝试从本地存储获取
      const localData = LocalStorage.get(STORAGE_KEYS.PROJECTS);
      if (localData) {
        return localData;
      }

      throw error;
    }
  }

  // 创建项目
  static async createProject(projectData) {
    try {
      const response = await projectAPI.create(projectData);

      if (response.success) {
        // 清除缓存
        CacheManager.remove('projects');

        // 更新本地存储
        const localData = LocalStorage.get(STORAGE_KEYS.PROJECTS) || [];
        localData.unshift(response.data);
        LocalStorage.set(STORAGE_KEYS.PROJECTS, localData);

        return response.data;
      }

      throw new Error(response.error?.message || '创建项目失败');
    } catch (error) {
      console.error('Create project error:', error);
      throw error;
    }
  }

  // 更新项目
  static async updateProject(id, projectData) {
    try {
      const response = await projectAPI.update(id, projectData);

      if (response.success) {
        // 清除缓存
        CacheManager.remove('projects');

        // 更新本地存储
        const localData = LocalStorage.get(STORAGE_KEYS.PROJECTS) || [];
        const index = localData.findIndex(item => item.id === id);
        if (index !== -1) {
          localData[index] = response.data;
          LocalStorage.set(STORAGE_KEYS.PROJECTS, localData);
        }

        return response.data;
      }

      throw new Error(response.error?.message || '更新项目失败');
    } catch (error) {
      console.error('Update project error:', error);
      throw error;
    }
  }

  // 删除项目
  static async deleteProject(id) {
    try {
      const response = await projectAPI.delete(id);

      if (response.success) {
        // 清除缓存
        CacheManager.remove('projects');

        // 更新本地存储
        const localData = LocalStorage.get(STORAGE_KEYS.PROJECTS) || [];
        const filteredData = localData.filter(item => item.id !== id);
        LocalStorage.set(STORAGE_KEYS.PROJECTS, filteredData);

        return true;
      }

      throw new Error(response.error?.message || '删除项目失败');
    } catch (error) {
      console.error('Delete project error:', error);
      throw error;
    }
  }

  // 获取项目详情
  static async getProject(id) {
    try {
      const response = await projectAPI.get(id);

      if (response.success) {
        return response.data;
      }

      throw new Error(response.error?.message || '获取项目详情失败');
    } catch (error) {
      console.error('Get project error:', error);
      throw error;
    }
  }

  // 添加项目成员
  static async addMember(projectId, memberData) {
    try {
      const response = await projectAPI.addMember(projectId, memberData);

      if (response.success) {
        // 清除项目缓存
        CacheManager.remove(`project_${projectId}`);
        return response.data;
      }

      throw new Error(response.error?.message || '添加成员失败');
    } catch (error) {
      console.error('Add project member error:', error);
      throw error;
    }
  }

  // 移除项目成员
  static async removeMember(projectId, memberId) {
    try {
      const response = await projectAPI.removeMember(projectId, memberId);

      if (response.success) {
        // 清除项目缓存
        CacheManager.remove(`project_${projectId}`);
        return true;
      }

      throw new Error(response.error?.message || '移除成员失败');
    } catch (error) {
      console.error('Remove project member error:', error);
      throw error;
    }
  }

  // 更新项目设置
  static async updateSettings(projectId, settings) {
    try {
      const response = await projectAPI.updateSettings(projectId, settings);

      if (response.success) {
        // 清除项目缓存
        CacheManager.remove(`project_${projectId}`);
        return response.data;
      }

      throw new Error(response.error?.message || '更新项目设置失败');
    } catch (error) {
      console.error('Update project settings error:', error);
      throw error;
    }
  }
}

/**
 * 系统服务
 */
export class SystemService {
  // 获取系统配置
  static async getConfig() {
    try {
      const cacheKey = 'system_config';
      const cached = CacheManager.get(cacheKey);
      if (cached) {
        return cached;
      }

      const response = await systemAPI.getConfig();

      if (response.success) {
        CacheManager.set(cacheKey, response.data, CACHE_EXPIRY.SYSTEM_CONFIG);
        return response.data;
      }

      throw new Error(response.error?.message || '获取系统配置失败');
    } catch (error) {
      console.error('Get system config error:', error);
      throw error;
    }
  }

  // 检查系统状态
  static async checkStatus() {
    try {
      const response = await systemAPI.getStatus();

      if (response.success) {
        return response.data;
      }

      throw new Error(response.error?.message || '检查系统状态失败');
    } catch (error) {
      console.error('Check system status error:', error);
      throw error;
    }
  }

  // 健康检查
  static async healthCheck() {
    try {
      const response = await systemAPI.healthCheck();

      if (response.success) {
        return response.data;
      }

      throw new Error(response.error?.message || '健康检查失败');
    } catch (error) {
      console.error('Health check error:', error);
      throw error;
    }
  }

  // 搜索功能
  static async search(params) {
    try {
      const response = await systemAPI.search(params);

      if (response.success) {
        return response.data;
      }

      throw new Error(response.error?.message || '搜索失败');
    } catch (error) {
      console.error('Search error:', error);
      throw error;
    }
  }
}

/**
 * 设置服务
 */
export class SettingsService {
  // 获取用户设置
  static getSettings() {
    return LocalStorage.get(STORAGE_KEYS.SETTINGS) || {
      theme: 'light',
      language: 'zh-CN',
      autoSave: true,
      notifications: {
        email: true,
        browser: true,
        calculationReminders: true
      },
      privacy: {
        analytics: false,
        crashReporting: false
      }
    };
  }

  // 保存用户设置
  static saveSettings(settings) {
    LocalStorage.set(STORAGE_KEYS.SETTINGS, settings);
    return settings;
  }

  // 更新设置
  static updateSettings(updates) {
    const currentSettings = this.getSettings();
    const newSettings = { ...currentSettings, ...updates };
    return this.saveSettings(newSettings);
  }

  // 重置设置
  static resetSettings() {
    LocalStorage.remove(STORAGE_KEYS.SETTINGS);
    return this.getSettings();
  }
}

/**
 * 数据同步服务
 */
export class SyncService {
  // 同步所有数据
  static async syncAll() {
    try {
      const [calculations, projects] = await Promise.all([
        CalculationService.getCalculations(),
        ProjectService.getProjects()
      ]);

      return {
        calculations,
        projects,
        lastSyncTime: new Date().toISOString()
      };
    } catch (error) {
      console.error('Sync all data error:', error);
      throw error;
    }
  }

  // 强制刷新数据
  static async forceRefresh() {
    try {
      // 清除所有缓存
      CacheManager.clear();

      // 清除本地存储
      LocalStorage.remove(STORAGE_KEYS.CALCULATIONS);
      LocalStorage.remove(STORAGE_KEYS.PROJECTS);

      // 重新获取数据
      return await this.syncAll();
    } catch (error) {
      console.error('Force refresh error:', error);
      throw error;
    }
  }

  // 清理过期数据
  static cleanup() {
    CacheManager.cleanup();
    LocalStorage.remove('roi_temp_*');
  }
}

// 页面加载时清理过期缓存
if (typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    SyncService.cleanup();
  });
}

// 所有类都已使用 export class 导出
/**
 * API客户端 - 处理与后端API的通信
 */

// API基础配置
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';
const API_VERSION = 'v1';

// 创建axios实例（使用fetch polyfill）
class ApiClient {
  constructor() {
    this.baseURL = API_BASE_URL;
    this.version = API_VERSION;
    this.accessToken = null;
    this.refreshToken = null;
  }

  // 设置认证令牌
  setTokens(accessToken, refreshToken) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;

    // 存储到localStorage
    localStorage.setItem('authToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
  }

  // 清除认证令牌
  clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;

    // 从localStorage清除
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
  }

  // 从localStorage恢复令牌
  restoreTokens() {
    this.accessToken = localStorage.getItem('authToken');
    this.refreshToken = localStorage.getItem('refreshToken');
  }

  // 构建完整URL
  buildUrl(endpoint) {
    return `${this.baseURL}/api/${this.version}${endpoint}`;
  }

  // 构建请求头
  buildHeaders(customHeaders = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...customHeaders
    };

    if (this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }

    return headers;
  }

  // 处理响应
  async handleResponse(response, endpoint) {
    const data = await response.json();

    if (!response.ok) {
      // 处理认证错误
      if (response.status === 401) {
        await this.handleAuthError();
        throw new Error(data.error?.message || '认证失败');
      }

      // 处理其他错误
      throw new Error(data.error?.message || data.message || `请求失败: ${response.status}`);
    }

    return data;
  }

  // 处理认证错误
  async handleAuthError() {
    if (this.refreshToken) {
      try {
        const response = await this.refresh();
        this.setTokens(response.data.tokens.accessToken, response.data.tokens.refreshToken);
      } catch (error) {
        // 刷新失败，清除令牌并重定向到登录页
        this.clearTokens();
        window.location.href = '/login';
        throw new Error('认证已过期，请重新登录');
      }
    } else {
      this.clearTokens();
      window.location.href = '/login';
      throw new Error('认证已过期，请重新登录');
    }
  }

  // 通用请求方法
  async request(endpoint, options = {}) {
    const url = this.buildUrl(endpoint);
    const headers = this.buildHeaders(options.headers);

    const config = {
      ...options,
      headers,
      signal: options.signal || AbortSignal.timeout(30000) // 30秒超时
    };

    try {
      const response = await fetch(url, config);
      return await this.handleResponse(response, endpoint);
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('请求超时');
      }
      throw error;
    }
  }

  // GET请求
  async get(endpoint, params = {}, options = {}) {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;

    return this.request(url, {
      method: 'GET',
      ...options
    });
  }

  // POST请求
  async post(endpoint, data = {}, options = {}) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
      ...options
    });
  }

  // PUT请求
  async put(endpoint, data = {}, options = {}) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
      ...options
    });
  }

  // PATCH请求
  async patch(endpoint, data = {}, options = {}) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(data),
      ...options
    });
  }

  // DELETE请求
  async delete(endpoint, options = {}) {
    return this.request(endpoint, {
      method: 'DELETE',
      ...options
    });
  }

  // 文件上传
  async upload(endpoint, file, options = {}) {
    const formData = new FormData();
    formData.append('file', file);

    // 添加额外字段
    if (options.data) {
      Object.entries(options.data).forEach(([key, value]) => {
        formData.append(key, value);
      });
    }

    return this.request(endpoint, {
      method: 'POST',
      body: formData,
      headers: {}, // 让浏览器自动设置Content-Type
      ...options
    });
  }

  // 下载文件
  async download(endpoint, filename, options = {}) {
    const url = this.buildUrl(endpoint);
    const headers = this.buildHeaders(options.headers);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(300000) // 5分钟超时
      });

      if (!response.ok) {
        throw new Error(`下载失败: ${response.status}`);
      }

      // 获取文件名
      const contentDisposition = response.headers.get('content-disposition');
      let serverFilename = filename;
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (filenameMatch && filenameMatch[1]) {
          serverFilename = filenameMatch[1].replace(/['"]/g, '');
        }
      }

      // 创建下载链接
      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = serverFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);

      return { success: true, filename: serverFilename };
    } catch (error) {
      throw new Error(`下载失败: ${error.message}`);
    }
  }

  // 批量请求
  async batch(requests) {
    const results = await Promise.allSettled(
      requests.map(({ method, endpoint, data, options }) => {
        return this[method](endpoint, data, options);
      })
    );

    return results.map((result, index) => ({
      index,
      success: result.status === 'fulfilled',
      data: result.status === 'fulfilled' ? result.value : null,
      error: result.status === 'rejected' ? result.reason : null
    }));
  }

  // 请求重试
  async retry(endpoint, options = {}, maxRetries = 3) {
    let lastError;

    for (let i = 0; i < maxRetries; i++) {
      try {
        return await this.request(endpoint, options);
      } catch (error) {
        lastError = error;

        // 如果是认证错误，不重试
        if (error.message.includes('认证') || error.message.includes('401')) {
          throw error;
        }

        // 最后一次重试，不等待
        if (i < maxRetries - 1) {
          // 指数退避
          const delay = Math.pow(2, i) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError;
  }
}

// 创建全局API客户端实例
export const apiClient = new ApiClient();

// 在页面加载时恢复认证状态
if (typeof window !== 'undefined') {
  apiClient.restoreTokens();
}

// 认证相关API
export const authAPI = {
  // 用户注册
  register: (userData) => apiClient.post('/auth/register', userData),

  // 用户登录
  login: (credentials) => apiClient.post('/auth/login', credentials),

  // 用户登出
  logout: () => apiClient.post('/auth/logout'),

  // 刷新令牌
  refresh: () => apiClient.post('/auth/refresh', {
    refreshToken: apiClient.refreshToken
  }),

  // 忘记密码
  forgotPassword: (email) => apiClient.post('/auth/forgot-password', { email }),

  // 重置密码
  resetPassword: (token, newPassword) => apiClient.post('/auth/reset-password', {
    token,
    newPassword
  }),

  // 验证令牌
  verifyToken: (token) => apiClient.get('/auth/verify', { token })
};

// 用户相关API
export const userAPI = {
  // 获取用户信息
  getProfile: () => apiClient.get('/users/me'),

  // 更新用户信息
  updateProfile: (userData) => apiClient.put('/users/me', userData),

  // 修改密码
  changePassword: (passwords) => apiClient.put('/users/me/password', passwords),

  // 删除账户
  deleteAccount: () => apiClient.delete('/users/me'),

  // 获取用户统计
  getStats: () => apiClient.get('/users/me/stats'),

  // 获取用户活动日志
  getActivity: (params = {}) => apiClient.get('/users/me/activity', params)
};

// 计算相关API
export const calculationAPI = {
  // 获取计算列表
  getList: (params = {}) => apiClient.get('/calculations', params),

  // 创建计算
  create: (calculationData) => apiClient.post('/calculations', calculationData),

  // 获取计算详情
  get: (id) => apiClient.get(`/calculations/${id}`),

  // 更新计算
  update: (id, calculationData) => apiClient.put(`/calculations/${id}`, calculationData),

  // 删除计算
  delete: (id) => apiClient.delete(`/calculations/${id}`),

  // 复制计算
  duplicate: (id, name) => apiClient.post(`/calculations/${id}/duplicate`, { name })
};

// 项目相关API
export const projectAPI = {
  // 获取项目列表
  getList: (params = {}) => apiClient.get('/projects', params),

  // 创建项目
  create: (projectData) => apiClient.post('/projects', projectData),

  // 获取项目详情
  get: (id) => apiClient.get(`/projects/${id}`),

  // 更新项目
  update: (id, projectData) => apiClient.put(`/projects/${id}`, projectData),

  // 删除项目
  delete: (id) => apiClient.delete(`/projects/${id}`),

  // 添加项目成员
  addMember: (id, memberData) => apiClient.post(`/projects/${id}/members`, memberData),

  // 移除项目成员
  removeMember: (id, memberId) => apiClient.delete(`/projects/${id}/members/${memberId}`),

  // 更新项目设置
  updateSettings: (id, settings) => apiClient.put(`/projects/${id}/settings`, settings)
};

// 通用API
export const systemAPI = {
  // 获取API信息
  getInfo: () => apiClient.get('/'),

  // 检查系统状态
  getStatus: () => apiClient.get('/status'),

  // 获取统计信息
  getStats: () => apiClient.get('/stats'),

  // 搜索
  search: (params) => apiClient.get('/search', params),

  // 获取系统配置
  getConfig: () => apiClient.get('/config'),

  // 健康检查
  healthCheck: () => apiClient.get('/health')
};

export default apiClient;
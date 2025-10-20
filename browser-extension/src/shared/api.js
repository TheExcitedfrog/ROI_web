/**
 * API服务
 * 处理与后端API的通信，支持认证和数据同步
 */

export class APIService {
  constructor() {
    this.baseURL = 'http://localhost:8787'; // 开发环境
    this.accessToken = null;
    this.refreshToken = null;
  }

  // 设置认证令牌
  setTokens(accessToken, refreshToken) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
  }

  // 清除认证令牌
  clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
  }

  // 通用请求方法
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers
    };

    if (this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }

    const config = {
      ...options,
      headers,
      signal: AbortSignal.timeout(30000) // 30秒超时
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          // 尝试刷新令牌
          await this.refreshTokenRequest();
          // 重试原请求
          if (this.accessToken) {
            headers.Authorization = `Bearer ${this.accessToken}`;
            const retryResponse = await fetch(url, { ...config, headers });
            return await retryResponse.json();
          }
        }
        throw new Error(data.error?.message || data.message || `请求失败: ${response.status}`);
      }

      return data;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('请求超时');
      }
      throw error;
    }
  }

  // 刷新令牌
  async refreshTokenRequest() {
    if (!this.refreshToken) {
      throw new Error('无刷新令牌');
    }

    try {
      const response = await this.request('/api/v1/auth/refresh', {
        method: 'POST',
        body: JSON.stringify({ refreshToken: this.refreshToken })
      });

      if (response.success) {
        this.setTokens(
          response.data.tokens.accessToken,
          response.data.tokens.refreshToken
        );
        return response.data;
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
      this.clearTokens();
      throw error;
    }
  }

  // GET请求
  async get(endpoint, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;

    return this.request(url, { method: 'GET' });
  }

  // POST请求
  async post(endpoint, data = {}) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  // PUT请求
  async put(endpoint, data = {}) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  // DELETE请求
  async delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }

  // 认证相关API
  async login(credentials) {
    const response = await this.post('/api/v1/auth/login', credentials);
    if (response.success) {
      this.setTokens(
        response.data.tokens.accessToken,
        response.data.tokens.refreshToken
      );
    }
    return response;
  }

  async register(userData) {
    const response = await this.post('/api/v1/auth/register', userData);
    if (response.success) {
      this.setTokens(
        response.data.tokens.accessToken,
        response.data.tokens.refreshToken
      );
    }
    return response;
  }

  async logout() {
    try {
      await this.post('/api/v1/auth/logout');
    } finally {
      this.clearTokens();
    }
  }

  async getCurrentUser() {
    return this.get('/api/v1/users/me');
  }

  // 计算相关API
  async getCalculations(params = {}) {
    return this.get('/api/v1/calculations', params);
  }

  async createCalculation(calculationData) {
    return this.post('/api/v1/calculations', calculationData);
  }

  async updateCalculation(id, calculationData) {
    return this.put(`/api/v1/calculations/${id}`, calculationData);
  }

  async deleteCalculation(id) {
    return this.delete(`/api/v1/calculations/${id}`);
  }

  async duplicateCalculation(id, name) {
    return this.post(`/api/v1/calculations/${id}/duplicate`, { name });
  }

  // 项目相关API
  async getProjects(params = {}) {
    return this.get('/api/v1/projects', params);
  }

  async createProject(projectData) {
    return this.post('/api/v1/projects', projectData);
  }

  async updateProject(id, projectData) {
    return this.put(`/api/v1/projects/${id}`, projectData);
  }

  async deleteProject(id) {
    return this.delete(`/api/v1/projects/${id}`);
  }

  // 健康检查
  async healthCheck() {
    return this.get('/health');
  }
}
import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, apiClient } from '../services/api.js';

/**
 * 认证上下文
 */
const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // 初始化认证状态
  useEffect(() => {
    const initAuth = async () => {
      try {
        // 从localStorage恢复token
        apiClient.restoreTokens();

        if (apiClient.accessToken) {
          // 验证token并获取用户信息
          const response = await authAPI.getProfile();
          if (response.success) {
            setUser(response.data);
          } else {
            // Token无效，清除本地存储
            apiClient.clearTokens();
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        apiClient.clearTokens();
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  // 登录功能
  const login = async (email, password) => {
    setIsLoading(true);
    try {
      const response = await authAPI.login({ email, password });

      if (response.success) {
        const { user: userData, tokens } = response.data;

        // 设置认证令牌
        apiClient.setTokens(tokens.accessToken, tokens.refreshToken);

        // 设置用户信息
        setUser(userData);

        return userData;
      } else {
        throw new Error(response.error?.message || '登录失败');
      }
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // 注册功能
  const register = async (email, password, name) => {
    setIsLoading(true);
    try {
      const response = await authAPI.register({
        email,
        password,
        name: name || undefined
      });

      if (response.success) {
        const { user: userData, tokens } = response.data;

        // 设置认证令牌
        apiClient.setTokens(tokens.accessToken, tokens.refreshToken);

        // 设置用户信息
        setUser(userData);

        return userData;
      } else {
        throw new Error(response.error?.message || '注册失败');
      }
    } catch (error) {
      console.error('Register error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // 退出登录
  const logout = async () => {
    try {
      // 调用API登出
      await authAPI.logout();
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      // 无论API调用是否成功，都清除本地数据
      apiClient.clearTokens();
      setUser(null);
    }
  };

  // 更新用户资料
  const updateProfile = async (updates) => {
    setIsLoading(true);
    try {
      const response = await userAPI.updateProfile(updates);

      if (response.success) {
        setUser(response.data);
        return response.data;
      } else {
        throw new Error(response.error?.message || '更新失败');
      }
    } catch (error) {
      console.error('Update profile error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // 修改密码
  const changePassword = async (passwords) => {
    setIsLoading(true);
    try {
      const response = await userAPI.changePassword(passwords);

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error?.message || '密码修改失败');
      }
    } catch (error) {
      console.error('Change password error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // 忘记密码
  const forgotPassword = async (email) => {
    setIsLoading(true);
    try {
      const response = await authAPI.forgotPassword({ email });

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error?.message || '发送重置邮件失败');
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // 重置密码
  const resetPassword = async (token, newPassword) => {
    setIsLoading(true);
    try {
      const response = await authAPI.resetPassword({ token, newPassword });

      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.error?.message || '密码重置失败');
      }
    } catch (error) {
      console.error('Reset password error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // 删除账户
  const deleteAccount = async () => {
    setIsLoading(true);
    try {
      const response = await userAPI.deleteAccount();

      if (response.success) {
        apiClient.clearTokens();
        setUser(null);
        return response.data;
      } else {
        throw new Error(response.error?.message || '删除账户失败');
      }
    } catch (error) {
      console.error('Delete account error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // 获取用户统计
  const getUserStats = async () => {
    try {
      const response = await userAPI.getStats();

      if (response.success) {
        return response.data;
      } else {
        console.error('Get user stats error:', response.error);
        return null;
      }
    } catch (error) {
      console.error('Get user stats error:', error);
      return null;
    }
  };

  // 刷新用户信息
  const refreshUser = async () => {
    try {
      const response = await authAPI.getProfile();
      if (response.success) {
        setUser(response.data);
        return response.data;
      }
    } catch (error) {
      console.error('Refresh user error:', error);
      // 如果刷新失败，可能token已过期，清除认证状态
      apiClient.clearTokens();
      setUser(null);
    }
  };

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    forgotPassword,
    resetPassword,
    deleteAccount,
    getUserStats,
    refreshUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
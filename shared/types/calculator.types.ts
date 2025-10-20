/**
 * ROI计算器相关类型定义
 */

// 基础计算参数
export interface CalculatorParams {
  salePrice: number;
  totalCost: number;
  adCost: number;
  orderCount?: number;
  estimatedReturnRate?: number;
  baseShippingFee?: number;
  actualRevenue?: number;
}

// 计算结果
export interface CalculationResult {
  input: CalculatorParams;
  calculations: {
    totalProductCost: number;
    baseProfit: number;
    unitBaseProfit: number;
    returnOrderCount: number;
    lostProfitFromReturns: number;
    returnShippingCost: number;
    totalInvestment: number;
  };
  output: {
    actualProfit: number;
    roi: number;
    unitActualProfit: number;
    breakEvenROI: number;
    returnRate: number;
  };
}

// ROI反推参数
export interface ReverseParams {
  targetField: 'revenue' | 'roi' | 'adCost';
  knownValues: Partial<CalculatorParams> & {
    roi?: number;
    actualRevenue?: number;
  };
}

// ROI反推结果
export interface ReverseResult {
  targetField: string;
  knownValues: Partial<CalculatorParams>;
  result: {
    actualRevenue?: number;
    roi?: number;
    adCost?: number;
    method: string;
  };
  baseCalculations: {
    totalProductCost: number;
    unitBaseProfit: number;
    returnOrderCount: number;
    lostProfitFromReturns: number;
    returnShippingCost: number;
  };
}

// 用户相关类型
export interface User {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  subscription: 'free' | 'premium';
  preferences: UserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: 'zh-CN' | 'en-US';
  defaultCurrency: 'CNY' | 'USD';
  notifications: {
    email: boolean;
    push: boolean;
  };
  calculator: {
    defaultReturnRate: number;
    defaultShippingFee: number;
    autoSave: boolean;
  };
}

// 计算记录类型
export interface CalculationRecord {
  id: string;
  userId: string;
  name: string;
  type: 'basic' | 'reverse' | 'batch';
  description?: string;
  inputData: CalculatorParams;
  outputData: CalculationResult['output'];
  tags: string[];
  isPublic: boolean;
  projectId?: string;
  createdAt: Date;
  updatedAt: Date;
}

// 项目相关类型
export interface Project {
  id: string;
  userId: string;
  name: string;
  description?: string;
  defaultParameters: Omit<CalculatorParams, 'actualRevenue'>;
  calculations: string[]; // 计算记录ID数组
  members: ProjectMember[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ProjectMember {
  userId: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: Date;
}

// 模板类型
export interface CalculationTemplate {
  id: string;
  userId: string;
  name: string;
  description?: string;
  type: 'basic' | 'reverse';
  defaultParams: CalculatorParams;
  isPublic: boolean;
  category?: string;
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

// API响应类型
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: {
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    timestamp: string;
  };
}

// 分页参数
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// 认证相关类型
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
  expiresIn: number;
}

// 统计数据类型
export interface DashboardStats {
  totalCalculations: number;
  monthlyCalculations: number;
  averageROI: number;
  topProjects: {
    id: string;
    name: string;
    calculationsCount: number;
    averageROI: number;
  }[];
  recentCalculations: CalculationRecord[];
}

// 插件相关类型
export interface PluginData {
  extractedData: {
    totalCost?: number;
    orderCount?: number;
    actualRevenue?: number;
    targetROI?: number;
  };
  manualInputs: Partial<CalculatorParams>;
  calculationResult?: CalculationResult;
  timestamp: Date;
  url: string;
}

export interface PageData {
  url: string;
  title: string;
  platform: 'oceanengine' | 'tiktok' | 'other';
  elements: {
    totalCost?: ElementInfo;
    orderCount?: ElementInfo;
    actualRevenue?: ElementInfo;
    targetROI?: ElementInfo;
  };
}

export interface ElementInfo {
  selector: string;
  value: string;
  element: Element;
  timestamp: Date;
}

// 配置类型
export interface AppConfig {
  api: {
    baseUrl: string;
    timeout: number;
    retries: number;
  };
  storage: {
    prefix: string;
    version: string;
  };
  features: {
    analytics: boolean;
    offlineMode: boolean;
    autoSave: boolean;
  };
}

// 错误类型
export class CalculatorError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: any
  ) {
    super(message);
    this.name = 'CalculatorError';
  }
}

// 验证错误类型
export interface ValidationError {
  field: string;
  message: string;
  value: any;
}

// 事件类型
export interface CalculationEvent {
  type: 'calculate' | 'save' | 'load' | 'delete';
  data: {
    calculationId?: string;
    userId?: string;
    params?: CalculatorParams;
    result?: CalculationResult;
  };
  timestamp: Date;
}

// 导出枚举
export enum CalculationType {
  BASIC = 'basic',
  REVERSE = 'reverse',
  BATCH = 'batch'
}

export enum UserRole {
  OWNER = 'owner',
  ADMIN = 'admin',
  MEMBER = 'member'
}

export enum SubscriptionType {
  FREE = 'free',
  PREMIUM = 'premium'
}

export enum Theme {
  LIGHT = 'light',
  DARK = 'dark',
  AUTO = 'auto'
}

// 工具类型
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;

export type OptionalFields<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
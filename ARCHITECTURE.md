# ROI计算器产品架构设计文档

## 📋 产品概述

### 产品定位
ROI计算器是一个面向电商运营的专业工具，提供两种使用方式：
1. **Web应用版本** - 轻量级在线ROI计算工具
2. **Chrome浏览器插件** - 集成巨量千川的智能计算助手

### 目标用户
- 电商运营人员
- 广告投手
- 店铺经营者
- 数据分析师

## 🏗️ 系统架构

### 整体架构图
```
┌─────────────────┐    ┌─────────────────┐
│   Web应用用户    │    │  插件用户        │
└─────────┬───────┘    └─────────┬───────┘
          │                      │
          ▼                      ▼
┌─────────────────┐    ┌─────────────────┐
│  Web前端        │    │  Chrome插件     │
│  (Vercel托管)    │    │  (本地安装)      │
└─────────┬───────┘    └─────────┬───────┘
          │                      │
          └──────────┬───────────┘
                     ▼
┌─────────────────────────────────┐
│    Cloudflare Workers API      │
│    (后端服务 + API网关)         │
└─────────────┬───────────────────┘
              │
              ▼
┌─────────────────────────────────┐
│    Cloudflare D1 数据库        │
│    (用户数据 + 计算记录)        │
└─────────────────────────────────┘
```

## 🎯 功能模块设计

### 1. Web应用版本功能边界

#### 核心功能模块
```
用户认证模块
├── 用户注册
├── 用户登录
├── 密码重置
└── 用户资料管理

ROI计算模块
├── 基础ROI计算
├── ROI反推计算
├── 多场景计算模板
└── 批量计算功能

数据管理模块
├── 计算历史记录
├── 收藏/收藏夹
├── 数据导出
└── 计算模板管理

项目管理模块
├── 项目创建/编辑
├── 项目成员管理
├── 项目数据汇总
└── 项目报表生成
```

#### 技术实现边界
- 前端：React + Vite + Tailwind CSS
- 状态管理：React Context + Hooks
- 路由：React Router
- 部署：Vercel静态托管
- 后端：通过API调用Cloudflare Workers

### 2. Chrome插件版本功能边界

#### 核心功能模块
```
页面识别模块
├── 巨量千川页面检测
├── 广告计划数据识别
├── 表格数据自动提取
└── 实时数据监听

数据提取模块
├── 整体消耗提取 → 广告费
├── 成交订单数提取 → 订单数
├── 净成交金额提取 → 实际收入
├── ROI目标提取 → 参考ROI
└── 手动参数输入

悬浮计算模块
├── 智能数据填充
├── 参数输入界面
├── 实时ROI计算
└── 结果展示/复制

数据同步模块
├── Web应用数据同步
├── 离线数据缓存
├── 计算记录保存
└── 用户设置同步
```

#### 技术实现边界
- 插件架构：Manifest V3
- 内容脚本：页面数据提取和DOM操作
- 后台脚本：API调用和数据管理
- 弹窗界面：悬浮计算窗口
- 权限控制：最小权限原则

## 📊 数据模型设计

### 用户模型
```typescript
interface User {
  id: string;
  email: string;
  passwordHash: string;
  name?: string;
  avatar?: string;
  subscription: 'free' | 'premium';
  createdAt: Date;
  updatedAt: Date;
}
```

### 计算记录模型
```typescript
interface Calculation {
  id: string;
  userId: string;
  type: 'basic' | 'reverse' | 'batch';
  name: string;
  inputData: {
    salePrice: number;
    totalCost: number;
    adCost: number;
    orderCount: number;
    estimatedReturnRate: number;
    baseShippingFee: number;
    actualRevenue?: number;
    targetROI?: number;
  };
  outputData: {
    breakevenROI: number;
    actualBreakevenROI: number;
    actualProfit: number;
    actualROI: number;
  };
  tags: string[];
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### 项目模型
```typescript
interface Project {
  id: string;
  userId: string;
  name: string;
  description?: string;
  defaultParameters: {
    salePrice: number;
    totalCost: number;
    estimatedReturnRate: number;
    baseShippingFee: number;
  };
  calculations: string[]; // 计算记录ID数组
  members: {
    userId: string;
    role: 'owner' | 'admin' | 'member';
  }[];
  createdAt: Date;
  updatedAt: Date;
}
```

## 🔌 API接口设计

### 认证接口
```
POST /api/auth/register     # 用户注册
POST /api/auth/login        # 用户登录
POST /api/auth/logout       # 用户登出
GET  /api/auth/profile      # 获取用户信息
PUT  /api/auth/profile      # 更新用户信息
```

### 计算接口
```
POST /api/calculator/basic     # 基础ROI计算
POST /api/calculator/reverse    # ROI反推计算
GET  /api/calculator/history    # 获取计算历史
POST /api/calculator/save       # 保存计算记录
GET  /api/calculator/:id        # 获取单条计算记录
DELETE /api/calculator/:id     # 删除计算记录
```

### 项目管理接口
```
GET    /api/projects           # 获取项目列表
POST   /api/projects           # 创建项目
GET    /api/projects/:id       # 获取项目详情
PUT    /api/projects/:id       # 更新项目
DELETE /api/projects/:id       # 删除项目
POST   /api/projects/:id/join   # 加入项目
```

### 插件数据接口
```
POST /api/plugin/sync          # 同步插件数据
GET  /api/plugin/templates      # 获取模板
POST /api/plugin/calculation    # 保存插件计算
GET  /api/plugin/settings       # 获取插件设置
PUT  /api/plugin/settings       # 更新插件设置
```

## 🔐 安全设计

### 认证机制
- JWT Token认证
- 刷新Token机制
- 密码加密存储（bcrypt）
- 登录失败次数限制

### API安全
- CORS跨域控制
- Rate Limiting
- API密钥管理
- HTTPS强制加密

### 插件安全
- 最小权限原则
- 内容安全策略（CSP）
- 安全的数据传输
- 敏感数据加密存储

## 📱 响应式设计

### Web应用适配
- 桌面端：1200px+ 完整功能
- 平板端：768px-1199px 适配布局
- 移动端：320px-767px 简化功能

### 插件适配
- 不同分辨率的悬浮窗口
- 响应式输入界面
- 适配不同网页布局

## 🚀 性能优化

### 前端优化
- 代码分割和懒加载
- 图片压缩和CDN
- Service Worker缓存
- Bundle大小优化

### 后端优化
- Cloudflare Edge缓存
- 数据库查询优化
- API响应压缩
- 连接池管理

### 插件优化
- 按需加载
- 内存使用优化
- DOM操作优化
- 后台任务处理

## 📊 监控和分析

### 技术监控
- 应用性能监控（APM）
- 错误日志收集
- API响应时间监控
- 用户行为分析

### 业务分析
- 用户增长指标
- 功能使用统计
- 计算频次分析
- 用户留存分析

## 🔄 版本控制策略

### Web应用版本
- 语义化版本控制（SemVer）
- 灰度发布机制
- A/B测试支持
- 回滚机制

### 插件版本
- 自动更新机制
- 版本兼容性检查
- 强制更新策略
- 渐进式升级

## 🎯 下一步行动

1. ✅ 完成架构设计文档
2. 🔄 开始技术栈规划
3. ⏳ 前端项目重构准备
4. ⏳ 后端API设计开发
5. ⏳ Chrome插件开发
6. ⏳ 部署和测试
7. ⏳ 正式发布上线
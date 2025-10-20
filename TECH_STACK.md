# ROI计算器技术栈规划

## 🎯 技术选型原则

### 核心原则
- **轻量化**：最小化依赖，快速加载
- **可扩展**：支持未来功能扩展
- **成本效益**：控制运营成本
- **开发效率**：提升开发速度
- **用户体验**：优秀的交互体验

### 技术架构选型
```
┌─────────────────┐    ┌─────────────────┐
│   前端技术栈     │    │   后端技术栈     │
├─────────────────┤    ├─────────────────┤
│ React 18.x      │    │ Cloudflare     │
│ Vite 5.x        │    │ Workers         │
│ Tailwind CSS    │    │ D1 Database     │
│ React Router    │    │ KV Storage      │
│ Zustand         │    │ R2 Storage      │
└─────────────────┘    └─────────────────┘
┌─────────────────┐    ┌─────────────────┐
│   部署平台       │    │   插件技术栈     │
├─────────────────┤    ├─────────────────┤
│ Vercel          │    │ Manifest V3     │
│ Cloudflare      │    │ TypeScript      │
│ GitHub Actions  │    │ Webpack 5       │
│ GitHub          │    │ React + Hooks   │
└─────────────────┘    └─────────────────┘
```

## 📱 前端技术栈详细规划

### Web应用技术栈

#### 核心框架
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "react-router-dom": "^6.8.1",
  "vite": "^4.3.9"
}
```

**选择理由：**
- **React 18**：成熟的生态系统，丰富的组件库
- **Vite 4**：快速的开发体验，优秀的构建性能
- **React Router 6**：现代化的路由解决方案

#### 状态管理
```json
{
  "zustand": "^4.3.6",
  "@tanstack/react-query": "^4.24.6"
}
```

**选择理由：**
- **Zustand**：轻量级状态管理，简单易用
- **React Query**：强大的服务端状态管理，自动缓存

#### UI框架
```json
{
  "tailwindcss": "^3.2.7",
  "@headlessui/react": "^1.7.13",
  "@heroicons/react": "^2.0.16",
  "framer-motion": "^9.0.4"
}
```

**选择理由：**
- **Tailwind CSS**：原子化CSS，快速样式开发
- **Headless UI**：无样式组件，高度可定制
- **Framer Motion**：流畅的动画效果

#### 表单处理
```json
{
  "react-hook-form": "^7.43.5",
  "@hookform/resolvers": "^3.0.1",
  "zod": "^3.20.6"
}
```

**选择理由：**
- **React Hook Form**：性能优秀的表单库
- **Zod**：TypeScript优先的模式验证

#### 工具库
```json
{
  "date-fns": "^2.29.3",
  "lodash-es": "^4.17.21",
  "axios": "^1.3.4",
  "numbro": "^2.3.6"
}
```

### Chrome插件技术栈

#### 核心依赖
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "typescript": "^4.9.5"
}
```

#### 构建工具
```json
{
  "webpack": "^5.75.0",
  "webpack-cli": "^5.0.1",
  "babel-loader": "^9.1.2",
  "css-loader": "^6.7.3",
  "style-loader": "^3.3.2"
}
```

#### 插件特定库
```json
{
  "@plasmohq/mv3-toolkit": "^1.0.1",
  "webextension-polyfill": "^0.9.0"
}
```

## 🚀 后端技术栈详细规划

### Cloudflare Workers

#### 核心框架
```javascript
// wrangler.toml
name = "roi-calculator-api"
main = "src/index.js"
compatibility_date = "2023-06-21"

[[d1_databases]]
binding = "DB"
database_name = "roi-calculator-db"
database_id = "your-database-id"

[[kv_namespaces]]
binding = "CACHE"
id = "your-kv-namespace"
preview_id = "your-kv-preview-id"
```

#### API框架
```javascript
// 使用Hono作为API框架
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';

const app = new Hono();
app.use('*', cors());
app.use('*', logger());
```

**选择理由：**
- **Hono**：轻量级，专为Edge优化
- **Cloudflare Workers**：全球分布式，低延迟
- **D1 Database**：SQLite兼容，简单易用

### 数据库设计

#### D1 Database Schema
```sql
-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT,
  avatar TEXT,
  subscription TEXT DEFAULT 'free',
  preferences TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 计算记录表
CREATE TABLE IF NOT EXISTS calculations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  input_data TEXT NOT NULL,
  output_data TEXT NOT NULL,
  tags TEXT,
  is_public BOOLEAN DEFAULT FALSE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 项目表
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  default_parameters TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 项目成员表
CREATE TABLE IF NOT EXISTS project_members (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

#### 数据库操作
```javascript
// 数据库查询优化
class DatabaseService {
  async getUser(id) {
    const stmt = this.db.prepare('SELECT * FROM users WHERE id = ?');
    return await stmt.bind(id).first();
  }

  async getUserCalculations(userId, limit = 50, offset = 0) {
    const stmt = this.db.prepare(`
      SELECT * FROM calculations
      WHERE user_id = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `);
    return await stmt.bind(userId, limit, offset).all();
  }
}
```

### 认证和授权

#### JWT实现
```javascript
import jwt from '@tsndr/cloudflare-worker-jwt';

class AuthService {
  constructor(secret) {
    this.secret = secret;
  }

  generateToken(payload) {
    return jwt.sign(payload, this.secret);
  }

  verifyToken(token) {
    return jwt.verify(token, this.secret);
  }
}
```

#### 权限控制
```javascript
// 中间件
const authMiddleware = async (c, next) => {
  const token = c.req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  try {
    const payload = authService.verifyToken(token);
    c.set('userId', payload.sub);
    await next();
  } catch (error) {
    return c.json({ error: 'Invalid token' }, 401);
  }
};
```

## 📦 部署平台详细配置

### Vercel配置

#### 项目配置
```json
{
  "name": "roi-calculator-web",
  "version": 2,
  "builds": [
    {
      "src": "package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "dist"
      }
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "https://roi-calculator-api.workers.dev/$1",
      "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    }
  ],
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        {
          "key": "Access-Control-Allow-Origin",
          "value": "*"
        },
        {
          "key": "Access-Control-Allow-Methods",
          "value": "GET, OPTIONS, POST, PUT, DELETE"
        },
        {
          "key": "Access-Control-Allow-Headers",
          "value": "Content-Type, Authorization"
        }
      ]
    }
  ],
  "functions": {
    "app/api/**/*.js": {
      "maxDuration": 30
    }
  }
}
```

#### 环境变量
```bash
# Vercel环境变量
VITE_API_URL=https://roi-calculator-api.workers.dev
VITE_APP_NAME=ROI计算器
VITE_VERSION=1.0.0
```

### Cloudflare Workers配置

#### wrangler.toml
```toml
name = "roi-calculator-api"
main = "src/index.js"
compatibility_date = "2023-06-21"

[env.production.vars]
ENVIRONMENT = "production"
JWT_SECRET = "your-jwt-secret"
DATABASE_URL = "your-database-url"

[env.development.vars]
ENVIRONMENT = "development"
JWT_SECRET = "dev-jwt-secret"

[[d1_databases]]
binding = "DB"
database_name = "roi-calculator-db"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"

[[kv_namespaces]]
binding = "CACHE"
id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
preview_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"

[triggers]
crons = ["0 2 * * *"]

[vars]
CORS_ORIGIN = "https://roi-calculator.vercel.app"
```

## 🔧 开发工具配置

### 代码质量工具

#### ESLint配置
```json
{
  "extends": [
    "@typescript-eslint/recommended",
    "react-hooks/exhaustive-deps",
    "prettier"
  ],
  "rules": {
    "react-hooks/exhaustive-deps": "warn",
    "@typescript-eslint/no-unused-vars": "error",
    "prefer-const": "error"
  }
}
```

#### Prettier配置
```json
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2
}
```

### Git配置

#### .gitignore
```
# Dependencies
node_modules/
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Build outputs
dist/
build/
*.tsbuildinfo

# Environment variables
.env
.env.local
.env.development.local
.env.test.local
.env.production.local

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
logs/
*.log

# Runtime data
pids/
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/

# Chrome Extension
web-ext-artifacts/
chrome-extension/dist/
```

## 🧪 测试技术栈

### 单元测试
```json
{
  "vitest": "^0.31.0",
  "@testing-library/react": "^13.4.0",
  "@testing-library/jest-dom": "^5.16.5",
  "@testing-library/user-event": "^14.4.3"
}
```

### E2E测试
```json
{
  "playwright": "^1.32.3",
  "@playwright/test": "^1.32.3"
}
```

### 插件测试
```json
{
  "web-ext": "^7.5.0",
  "sinon-chrome": "^3.0.1"
}
```

## 📊 监控和分析

### 错误监控
```javascript
// 使用Sentry进行错误监控
import * as Sentry from "@sentry/react";

Sentry.init({
  dsn: "your-sentry-dsn",
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});
```

### 性能监控
```javascript
// 使用Web Vitals监控
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

function sendToAnalytics(metric) {
  // 发送性能数据到分析服务
  gtag('event', metric.name, {
    value: metric.value,
    event_category: 'Web Vitals'
  });
}

getCLS(sendToAnalytics);
getFID(sendToAnalytics);
getFCP(sendToAnalytics);
getLCP(sendToAnalytics);
getTTFB(sendToAnalytics);
```

## 🔄 CI/CD配置

### GitHub Actions工作流
```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Build
        run: npm run build

  deploy-web:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}

  deploy-api:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Cloudflare Workers
        uses: cloudflare/wrangler-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
```

## 💰 成本分析

### 月度成本预估
| 服务 | 免费额度 | 预计用量 | 月度成本 |
|------|----------|----------|----------|
| Vercel Pro | - | 100GB带宽 | $20 |
| Cloudflare Workers | 100万请求/天 | 50万请求 | $5 |
| D1 Database | 25GB存储 | 10GB存储 | $5 |
| KV Storage | 100万读取/天 | 50万读取 | $1 |
| R2 Storage | 10GB存储 | 5GB存储 | $1 |
| Chrome Store | - | - | $5 |
| **总计** | - | - | **$37/月** |

### 成本优化策略
1. **缓存优化**：减少API调用次数
2. **数据压缩**：降低传输成本
3. **资源优化**：控制存储使用量
4. **CDN利用**：充分利用免费额度

## 🚀 下一步行动计划

### 立即执行
1. ✅ 完成技术栈规划文档
2. 🔄 创建项目基础结构
3. ⏳ 配置开发环境
4. ⏳ 搭建CI/CD流水线

### 本周目标
1. 完成项目初始化
2. 配置基础开发环境
3. 搭建基础API服务
4. 开始前端模块化重构

### 月度里程碑
- **Week 1**: 项目架构搭建
- **Week 2**: 后端API开发
- **Week 3**: 前端功能开发
- **Week 4**: Chrome插件开发
- **Week 5**: 测试和优化
- **Week 6**: 部署和发布
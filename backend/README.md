# ROI Calculator Backend API

基于 Cloudflare Workers 的 ROI 计算器后端 API 服务。

## 技术栈

- **Runtime**: Cloudflare Workers
- **Framework**: Hono
- **Database**: Cloudflare D1 (SQLite)
- **Storage**: Cloudflare KV (会话), Cloudflare R2 (文件)
- **Authentication**: JWT
- **Validation**: Joi

## 项目结构

```
backend/
├── src/
│   ├── routes/           # API 路由
│   │   ├── auth.js      # 认证相关
│   │   ├── users.js     # 用户管理
│   │   ├── calculations.js # 计算数据
│   │   ├── projects.js  # 项目管理
│   │   └── api.js       # 通用API
│   ├── middleware/       # 中间件
│   │   ├── auth.js      # 认证中间件
│   │   ├── errorHandler.js # 错误处理
│   │   └── rateLimit.js # 速率限制
│   ├── utils/           # 工具函数
│   │   ├── response.js  # 响应格式化
│   │   ├── jwt.js       # JWT工具
│   │   └── validation.js # 数据验证
│   └── index.js         # 入口文件
├── scripts/              # 脚本
├── schema.sql            # 数据库架构
├── wrangler.toml         # Cloudflare配置
└── package.json          # 依赖配置
```

## 开发环境设置

### 1. 安装依赖

```bash
npm install
```

### 2. 环境变量配置

复制 `wrangler.toml.example` 到 `wrangler.toml` 并配置：

```toml
[vars]
JWT_SECRET = "your-jwt-secret-key-here"
CORS_ORIGIN = "http://localhost:5173"
ENVIRONMENT = "development"

[[d1_databases]]
binding = "DB"
database_name = "roi-calculator-db"
database_id = "your-database-id-here"

[[kv_namespaces]]
binding = "SESSIONS"
id = "your-kv-namespace-id"
```

### 3. 数据库设置

创建 D1 数据库：

```bash
wrangler d1 create roi-calculator-db
```

应用数据库架构：

```bash
wrangler d1 migrations apply roi-calculator-db
```

### 4. 本地开发

```bash
npm run dev
```

## API 文档

### 认证端点

- `POST /api/v1/auth/register` - 用户注册
- `POST /api/v1/auth/login` - 用户登录
- `POST /api/v1/auth/logout` - 用户登出
- `POST /api/v1/auth/refresh` - 刷新令牌
- `POST /api/v1/auth/forgot-password` - 忘记密码
- `POST /api/v1/auth/reset-password` - 重置密码

### 用户端点

- `GET /api/v1/users/me` - 获取用户信息
- `PUT /api/v1/users/me` - 更新用户信息
- `PUT /api/v1/users/me/password` - 修改密码
- `DELETE /api/v1/users/me` - 删除账户
- `GET /api/v1/users/me/stats` - 获取用户统计
- `GET /api/v1/users/me/activity` - 获取用户活动

### 计算端点

- `GET /api/v1/calculations` - 获取计算列表
- `POST /api/v1/calculations` - 创建计算
- `GET /api/v1/calculations/:id` - 获取计算详情
- `PUT /api/v1/calculations/:id` - 更新计算
- `DELETE /api/v1/calculations/:id` - 删除计算
- `POST /api/v1/calculations/:id/duplicate` - 复制计算

### 项目端点

- `GET /api/v1/projects` - 获取项目列表
- `POST /api/v1/projects` - 创建项目
- `GET /api/v1/projects/:id` - 获取项目详情
- `PUT /api/v1/projects/:id` - 更新项目
- `DELETE /api/v1/projects/:id` - 删除项目
- `POST /api/v1/projects/:id/members` - 添加成员
- `DELETE /api/v1/projects/:id/members/:memberId` - 移除成员

### 通用API

- `GET /api/v1` - API信息
- `GET /api/v1/status` - 系统状态
- `GET /api/v1/stats` - 统计信息
- `GET /api/v1/search` - 搜索功能
- `GET /api/v1/config` - 系统配置

## 部署

### 开发环境

```bash
wrangler dev
```

### 生产环境

```bash
npm run deploy
```

### 预览环境

```bash
wrangler deploy --env staging
```

## 数据库架构

主要数据表：

- `users` - 用户信息
- `calculations` - ROI计算记录
- `projects` - 项目信息
- `project_members` - 项目成员关系
- `user_sessions` - 用户会话
- `api_keys` - API密钥
- `audit_logs` - 审计日志

## 安全特性

- JWT认证
- 速率限制
- CORS配置
- 数据验证
- SQL注入防护
- XSS防护
- 审计日志

## 监控和日志

- Cloudflare Workers Analytics
- 自定义审计日志
- 错误追踪
- 性能监控

## 开发指南

### 添加新API端点

1. 在对应的routes文件中添加路由
2. 使用中间件进行认证和验证
3. 实现业务逻辑
4. 添加错误处理
5. 更新API文档

### 数据验证

使用 Joi 模式进行数据验证：

```javascript
import { validationSchema } from '../utils/validation.js';

const validation = validateRequest(validationSchema, body);
if (!validation.isValid) {
  return c.json(validationErrorResponse(validation.errors), 422);
}
```

### 错误处理

使用标准化的错误响应：

```javascript
import { NotFoundError } from '../middleware/errorHandler.js';

if (!resource) {
  throw new NotFoundError('Resource not found');
}
```

## 许可证

MIT License
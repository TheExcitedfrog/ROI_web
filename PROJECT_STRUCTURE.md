# ROI计算器项目结构规划

## 📁 完整项目结构

```
roi-calculator/
├── README.md                    # 项目说明文档
├── ARCHITECTURE.md              # 架构设计文档
├── PROJECT_STRUCTURE.md         # 项目结构说明
├── LICENSE                      # 开源许可证
├── .gitignore                   # Git忽略文件
│
├── web-app/                     # Web应用版本
│   ├── public/
│   │   ├── index.html
│   │   ├── favicon.ico
│   │   └── manifest.json
│   ├── src/
│   │   ├── components/          # 共享组件
│   │   │   ├── common/          # 通用组件
│   │   │   │   ├── Header.jsx
│   │   │   │   ├── Footer.jsx
│   │   │   │   ├── Loading.jsx
│   │   │   │   └── ErrorBoundary.jsx
│   │   │   ├── calculator/      # 计算器组件
│   │   │   │   ├── ROICalculator.jsx
│   │   │   │   ├── BasicCalculator.jsx
│   │   │   │   ├── ReverseCalculator.jsx
│   │   │   │   └── CalculatorHistory.jsx
│   │   │   ├── auth/            # 认证组件
│   │   │   │   ├── LoginForm.jsx
│   │   │   │   ├── RegisterForm.jsx
│   │   │   │   └── ProfileForm.jsx
│   │   │   ├── project/         # 项目管理组件
│   │   │   │   ├── ProjectList.jsx
│   │   │   │   ├── ProjectDetail.jsx
│   │   │   │   └── CreateProject.jsx
│   │   │   └── dashboard/       # 仪表板组件
│   │   │       ├── Dashboard.jsx
│   │   │       ├── StatsCard.jsx
│   │   │       └── RecentCalculations.jsx
│   │   ├── pages/               # 页面组件
│   │   │   ├── Home.jsx
│   │   │   ├── Calculator.jsx
│   │   │   ├── History.jsx
│   │   │   ├── Projects.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── Login.jsx
│   │   ├── hooks/               # 自定义Hooks
│   │   │   ├── useAuth.jsx
│   │   │   ├── useCalculator.jsx
│   │   │   ├── useLocalStorage.jsx
│   │   │   └── useDebounce.jsx
│   │   ├── context/             # Context状态管理
│   │   │   ├── AuthContext.jsx
│   │   │   ├── CalculatorContext.jsx
│   │   │   └── ThemeContext.jsx
│   │   ├── services/            # API服务
│   │   │   ├── api.js
│   │   │   ├── auth.js
│   │   │   ├── calculator.js
│   │   │   └── project.js
│   │   ├── utils/               # 工具函数
│   │   │   ├── calculator.js
│   │   │   ├── formatters.js
│   │   │   ├── validators.js
│   │   │   └── constants.js
│   │   ├── styles/              # 样式文件
│   │   │   ├── globals.css
│   │   │   └── components.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── vercel.json               # Vercel部署配置
│
├── chrome-extension/             # Chrome插件版本
│   ├── manifest.json             # 插件配置文件
│   ├── public/
│   │   ├── icon16.png
│   │   ├── icon48.png
│   │   ├── icon128.png
│   │   └── popup.html
│   ├── src/
│   │   ├── content/               # 内容脚本
│   │   │   ├── oceanEngine.js    # 巨量千川页面处理
│   │   │   ├── dataExtractor.js   # 数据提取工具
│   │   │   └── injector.js       # UI注入器
│   │   ├── popup/                 # 弹窗界面
│   │   │   ├── Popup.jsx
│   │   │   ├── Calculator.jsx
│   │   │   └── Results.jsx
│   │   ├── background/            # 后台脚本
│   │   │   ├── background.js
│   │   │   ├── api.js
│   │   │   └── storage.js
│   │   ├── components/            # 共享组件
│   │   │   ├── InputField.jsx
│   │   │   ├── Button.jsx
│   │   │   └── Loading.jsx
│   │   ├── utils/                 # 工具函数
│   │   │   ├── calculator.js
│   │   │   ├── storage.js
│   │   │   └── messaging.js
│   │   └── styles/                # 样式文件
│   │       ├── popup.css
│   │       ├── calculator.css
│   │       └── content.css
│   ├── webpack.config.js          # 构建配置
│   ├── package.json
│   └── build.sh                   # 构建脚本
│
├── shared/                        # 共享代码库
│   ├── calculator/                # 计算器核心逻辑
│   │   ├── roiCalculator.js
│   │   ├── basicCalculator.js
│   │   └── reverseCalculator.js
│   ├── types/                     # TypeScript类型定义
│   │   ├── user.types.ts
│   │   ├── calculator.types.ts
│   │   └── api.types.ts
│   ├── utils/                     # 共享工具函数
│   │   ├── formatters.js
│   │   ├── validators.js
│   │   └── constants.js
│   └── config/                    # 配置文件
│       ├── api.config.js
│       └── calculator.config.js
│
├── backend/                       # 后端服务（Cloudflare Workers）
│   ├── src/
│   │   ├── index.js               # 入口文件
│   │   ├── auth/                  # 认证服务
│   │   │   ├── register.js
│   │   │   ├── login.js
│   │   │   └── middleware.js
│   │   ├── calculator/            # 计算服务
│   │   │   ├── basic.js
│   │   │   ├── reverse.js
│   │   │   └── batch.js
│   │   ├── user/                  # 用户服务
│   │   │   ├── profile.js
│   │   │   └── preferences.js
│   │   ├── project/               # 项目服务
│   │   │   ├── crud.js
│   │   │   └── analytics.js
│   │   ├── plugin/                # 插件API
│   │   │   ├── sync.js
│   │   │   └── templates.js
│   │   ├── database/              # 数据库操作
│   │   │   ├── schema.sql
│   │   │   ├── migrations/
│   │   │   └── queries.js
│   │   ├── middleware/            # 中间件
│   │   │   ├── cors.js
│   │   │   ├── auth.js
│   │   │   └── rateLimit.js
│   │   └── utils/                 # 工具函数
│   │       ├── jwt.js
│   │       ├── validation.js
│   │       └── response.js
│   ├── package.json
│   ├── wrangler.toml              # Cloudflare配置
│   ├── schema.sql                 # 数据库模式
│   └── .dev.vars                  # 开发环境变量
│
├── docs/                          # 文档
│   ├── API.md                     # API文档
│   ├── DEPLOYMENT.md              # 部署指南
│   ├── DEVELOPMENT.md             # 开发指南
│   ├── PLUGIN.md                  # 插件使用说明
│   └── CHANGELOG.md               # 更新日志
│
├── scripts/                       # 构建和部署脚本
│   ├── build.sh                   # 构建脚本
│   ├── deploy.sh                  # 部署脚本
│   ├── test.sh                    # 测试脚本
│   └── setup.sh                   # 环境设置脚本
│
└── tests/                         # 测试文件
    ├── unit/                      # 单元测试
    ├── integration/               # 集成测试
    ├── e2e/                       # 端到端测试
    └── fixtures/                  # 测试数据
```

## 🎯 各模块职责说明

### Web应用模块 (web-app/)
**职责**：提供完整的Web端ROI计算服务
- 用户注册登录和个人管理
- 完整的ROI计算功能
- 项目管理和团队协作
- 数据分析和报表生成

### Chrome插件模块 (chrome-extension/)
**职责**：在巨量千川页面提供便捷的ROI计算
- 页面数据自动识别和提取
- 悬浮式计算窗口
- 与Web应用数据同步
- 本地缓存和离线使用

### 共享代码库 (shared/)
**职责**：提供两个版本共享的核心逻辑
- ROI计算算法
- 数据类型定义
- 通用工具函数
- 配置文件管理

### 后端服务 (backend/)
**职责**：提供API服务和数据持久化
- 用户认证和授权
- API接口服务
- 数据存储和查询
- 业务逻辑处理

## 🔄 代码共享策略

### 共享组件
- ROI计算核心算法
- 数据格式化工具
- 类型定义文件
- API接口规范

### 版本差异处理
- Web版本：完整功能 + 用户系统
- 插件版本：核心功能 + 页面集成
- 通过条件编译区分功能

### 数据同步机制
- 统一的数据模型
- 标准化的API接口
- 实时数据同步
- 冲突解决策略

## 📦 构建和部署

### Web应用部署
```bash
# 构建Web应用
cd web-app
npm run build

# 部署到Vercel
vercel --prod
```

### Chrome插件构建
```bash
# 构建插件
cd chrome-extension
npm run build

# 打包插件
npm run package
```

### 后端部署
```bash
# 部署到Cloudflare Workers
cd backend
npm run deploy
```

## 🧪 测试策略

### 单元测试
- 计算器算法测试
- 工具函数测试
- API接口测试

### 集成测试
- 前后端集成测试
- 数据同步测试
- 用户流程测试

### 端到端测试
- Web应用完整流程
- 插件自动化测试
- 跨浏览器兼容性测试

## 📈 扩展性考虑

### 水平扩展
- 微服务架构支持
- API版本控制
- 数据库分片策略

### 功能扩展
- 插件化架构
- 第三方集成接口
- 自定义模板支持

### 性能优化
- 缓存策略
- CDN配置
- 数据库优化

## 🚀 开发流程

### 开发环境设置
1. 克隆代码仓库
2. 安装依赖包
3. 配置开发环境
4. 启动开发服务器

### 代码管理
1. 功能分支开发
2. 代码审查流程
3. 自动化测试
4. 持续集成部署

### 发布流程
1. 版本标签管理
2. 自动化构建
3. 测试环境验证
4. 生产环境发布

## 📋 下一步任务

1. ✅ 完成项目结构规划
2. 🔄 开始技术栈选型
3. ⏳ 创建共享代码库
4. ⏳ 重构Web应用代码
5. ⏳ 开发后端API服务
6. ⏳ 开发Chrome插件
7. ⏳ 配置部署环境
8. ⏳ 编写测试用例
9. ⏳ 准备发布文档
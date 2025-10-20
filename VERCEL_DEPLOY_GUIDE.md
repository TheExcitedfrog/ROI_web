# Vercel 部署指南

## 🚀 两种部署方法

### 方法一：通过 GitHub 连接 Vercel（推荐）

这是最简单的方法，无需任何命令行操作。

#### 步骤 1：将代码推送到 GitHub

如果你还没有 GitHub 仓库，请先创建一个：

```bash
# 1. 访问 https://github.com
# 2. 点击 "+" → "New repository"
# 3. 仓库名称: `ROI_web`
# 4. 描述: `ROI Calculator - 电商广告投放分析工具`
# 5. 设置为 Public
# 6. 不要勾选任何初始化选项
# 7. 点击 "Create repository"

# 推送代码到 GitHub (替换你的用户名)
cd /Users/pkh/Desktop/project/ROI_web
git remote add origin https://github.com/你的用户名/ROI_web.git
git branch -M main
git push -u origin main
```

#### 步骤 2：连接 Vercel

1. **访问 Vercel**: https://vercel.com
2. **登录账户**：
   - 使用 GitHub 账户登录（推荐）
   - 或者注册新账户
3. **导入项目**：
   - 点击 "Add New..." → "Project"
   - 选择 "Import Git Repository"
   - 输入你的 GitHub 仓库地址（如：`https://github.com/你的用户名/ROI_web`）
   - 或者直接从你的 GitHub 账户列表中选择
4. **配置项目**：
   - Framework: Vite
   - Root Directory: `./web-app`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`
5. **部署项目**：
   - 点击 "Deploy"
   - 等待构建完成

#### 步骤 3：配置域名（可选）

部署完成后，你可以：
- 使用免费的 Vercel 子域名
- 连接自定义域名
- 配置 SSL 证书

### 方法二：使用 Vercel CLI

#### 步骤 1：安装 Vercel CLI

```bash
npm install -g vercel
```

#### 步骤 2：登录 Vercel

```bash
vercel login
```

#### 步骤 3：部署项目

```bash
cd /Users/pkh/Desktop/project/ROI_web/web-app
vercel --prod
```

## 📂 项目配置

### Vercel 配置文件 (`web-app/vercel.json`)

```json
{
  "version": 2,
  "name": "roi-calculator",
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
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ],
  "framework": "vite",
  "installCommand": "npm install",
  "buildCommand": "npm run build",
  "outputDirectory": "dist"
}
```

### 环境变量

如果需要配置环境变量（如 API 地址），在 Vercel 仪表板中设置：

1. 进入项目设置
2. 点击 "Environment Variables"
3. 添加必要的变量：
   - `VITE_API_URL`: `https://roi-calculator-api.emailpkh3693.workers.dev`

## 🔧 项目结构

```
ROI_web/
├── web-app/                      # 前端应用（部署到 Vercel）
│   ├── src/
│   ├── dist/                      # 构建输出
│   ├── package.json
│   ├── vite.config.js
│   └── vercel.json                # Vercel 配置
├── backend/                      # 后端 API（已部署到 Cloudflare Workers）
├── browser-extension/             # 浏览器插件
└── README.md
```

## 🌐 部署后的访问地址

- **前端应用**: Vercel 提供的域名
- **后端API**: https://roi-calculator-api.emailpkh3693.workers.dev

## 📋 部署后验证

部署完成后，请验证：

1. ✅ 网站可以正常访问
2. ✅ ROI 计算功能正常
3. ✅ 与后端 API 连接正常
4. ✅ 所有页面都能正常加载
5. ✅ 用户认证功能可用

## 🔧 常见问题解决

### 构建失败

1. 检查 `package.json` 中的脚本是否正确
2. 确保所有依赖都已安装
3. 检查 Vite 配置是否正确

### API 连接问题

1. 确认后端 API 是否正常运行
2. 检查 CORS 配置
3. 验证环境变量设置

### 页面空白

1. 检查浏览器控制台的错误信息
2. 确认构建文件是否正确生成
3. 检查路由配置

## 📞 技术支持

- **Vercel 文档**: https://vercel.com/docs
- **Vercel CLI**: https://vercel.com/docs/cli
- **问题反馈**: 检查 Vercel 部署日志

---

**推荐使用方法一（通过 GitHub 连接）**，这是最简单且可靠的部署方式！
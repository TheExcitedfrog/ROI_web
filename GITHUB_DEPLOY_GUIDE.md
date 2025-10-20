# GitHub Pages 部署指南

## 🚀 快速部署步骤

### 1. 创建 GitHub 仓库

1. 访问 https://github.com
2. 点击右上角 "+" → "New repository"
3. 仓库名称: `ROI_web`
4. 描述: `ROI Calculator - 电商广告投放分析工具`
5. 设置为 **Public** (公开仓库)
6. **不要** 勾选 "Add a README file"
7. 点击 "Create repository"

### 2. 推送代码

创建仓库后，复制并运行以下命令：

```bash
# 进入项目目录
cd /Users/pkh/Desktop/project/ROI_web

# 添加远程仓库 (替换你的用户名)
git remote add origin https://github.com/你的用户名/ROI_web.git

# 重命名分支为 main
git branch -M main

# 推送代码
git push -u origin main
```

### 3. 启用 GitHub Pages

1. 进入仓库页面，点击 "Settings"
2. 在左侧菜单找到 "Pages"
3. 配置如下：
   - **Source**: Deploy from a branch
   - **Branch**: main
   - **Folder**: /root
4. 点击 "Save"

### 4. 等待部署

- GitHub Actions 会自动构建项目
- 部署完成后，网站将在以下地址可访问：
  `https://你的用户名.github.io/ROI_web/`

## 📁 项目结构说明

```
ROI_web/
├── .github/workflows/deploy.yml  # GitHub Actions 工作流
├── web-app/                      # 前端应用
│   ├── src/
│   ├── package.json
│   └── vite.config.js
├── backend/                      # 后端 API (已部署到 Cloudflare Workers)
├── browser-extension/             # 浏览器插件
└── README.md
```

## 🔧 技术栈

- **前端**: React + Vite + Tailwind CSS
- **后端**: Cloudflare Workers + Hono
- **数据库**: Cloudflare D1
- **部署**: GitHub Pages + Cloudflare Workers

## 🌐 访问地址

部署成功后的访问地址：
- **前端应用**: `https://你的用户名.github.io/ROI_web/`
- **后端API**: `https://roi-calculator-api.emailpkh3693.workers.dev`

## 📱 功能特点

- ✅ 完整的 ROI 计算器
- ✅ 用户认证和数据管理
- ✅ 计算历史记录
- ✅ 响应式设计
- ✅ 浏览器插件支持

## 🎯 部署验证

部署完成后，访问你的网站地址，验证以下功能：

1. ✅ 页面正常加载
2. ✅ 可以进行 ROI 计算
3. ✅ 后端 API 连接正常
4. ✅ 所有功能都可以使用

---

**遇到问题？**
- 检查 GitHub Actions 构建日志
- 确认仓库设置为公开
- 查看 Pages 设置是否正确
# ROI计算器 Chrome扩展

专业的电商广告ROI计算器Chrome扩展，支持巨量千川页面数据自动提取和实时计算。

## 功能特性

### 🎯 核心功能
- **智能页面识别**：自动检测巨量千川、抖音、淘宝、京东、拼多多等主流电商平台
- **数据自动提取**：自动识别和提取页面中的价格、产品信息、广告数据
- **实时ROI计算**：在页面内直接进行投资回报率计算
- **悬浮计算器**：可拖拽的ROI计算器悬浮窗口，不干扰正常浏览
- **快速计算模式**：通过插件图标快速访问ROI计算器
- **历史记录管理**：本地和云端的历史记录同步

### 📱 支持的平台
- **巨量千川** (qianchuan.com, oceanengine.com)
- **抖音** (douyin.com)
- **淘宝/天猫** (taobao.com, tmall.com)
- **京东** (jd.com)
- **拼多多** (pinduoduo.com)

### 🛠️ 高级功能
- **数据同步**：与Web应用无缝同步计算记录
- **个性化设置**：可自定义计算参数和界面偏好
- **多语言支持**：支持中文和英文界面
- **响应式设计**：适配不同屏幕尺寸

## 安装和使用

### 开发环境安装

1. 克隆项目到本地
```bash
git clone <repository-url>
cd ROI_web/browser-extension
```

2. 安装依赖
```bash
npm install
```

3. 构建扩展
```bash
npm run build
```

4. 加载到Chrome浏览器
   - 打开Chrome浏览器
   - 访问 `chrome://extensions/`
   - 开启"开发者模式"
   - 点击"加载已解压的扩展程序"
   - 选择 `dist` 文件夹

### 生产环境安装

从Chrome Web Store安装（发布后）

## 开发指南

### 项目结构

```
browser-extension/
├── manifest.json              # Chrome扩展配置文件
├── src/
│   ├── background/            # 后台服务
│   │   └── background.js      # Service Worker
│   ├── content/               # 内容脚本
│   │   └── content.js         # 页面注入脚本
│   ├── popup/                 # 弹出窗口
│   │   ├── popup.html         # 界面HTML
│   │   └── popup.js           # 界面逻辑
│   ├── options/               # 选项页面
│   │   ├── options.html       # 设置界面
│   │   └── options.js         # 设置逻辑
│   └── shared/                # 共享模块
│       ├── storage.js         # 存储管理
│       ├── api.js             # API通信
│       └── messages.js        # 消息处理
├── assets/icons/              # 图标文件
└── dist/                      # 构建输出目录
```

### 开发命令

```bash
# 开发模式构建（带热重载）
npm run dev

# 生产环境构建
npm run build

# 代码检查
npm run lint

# 代码格式化
npm run format

# 清理构建文件
npm run clean
```

### 调试技巧

1. **Background Script调试**：
   - 打开 `chrome://extensions/`
   - 找到扩展并点击"背景页面"
   - 在开发者工具中调试

2. **Content Script调试**：
   - 在目标页面按F12打开开发者工具
   - Console和Elements标签页会显示content script的日志

3. **Popup调试**：
   - 右键点击插件图标
   - 选择"检查弹出内容"

## API文档

### 消息通信

扩展内部使用Chrome消息API进行组件间通信：

```javascript
// 发送消息到background
chrome.runtime.sendMessage({
    type: 'CALCULATE_ROI',
    data: { salePrice: 100, cost: 50 }
}, response => {
    console.log('ROI结果:', response.data);
});

// 在background中监听消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'CALCULATE_ROI') {
        // 处理ROI计算
        sendResponse({ success: true, data: result });
    }
});
```

### 存储API

```javascript
// 保存数据
chrome.storage.local.set({ calculations: calculationList });

// 读取数据
chrome.storage.local.get(['calculations'], result => {
    console.log('计算记录:', result.calculations);
});
```

## 构建和发布

### 构建配置

项目使用Webpack进行构建，支持：
- ES6+转译
- 模块化打包
- 代码压缩和优化
- 资源文件处理

### 发布流程

1. 更新版本号
2. 运行生产构建
3. 测试功能完整性
4. 提交到Chrome Web Store

## 权限说明

扩展请求的权限及其用途：

- `activeTab`：访问当前活动标签页
- `storage`：本地数据存储
- `scripting`：注入内容脚本
- `tabs`：获取标签页信息
- `host_permissions`：访问特定网站内容

## 隐私政策

- 所有数据本地存储，不上传到第三方服务器
- 仅在用户明确授权的情况下与配置的API服务器通信
- 不收集任何个人身份信息
- 用户可随时清除本地数据

## 故障排除

### 常见问题

1. **扩展无法加载**
   - 检查manifest.json语法
   - 确认文件路径正确
   - 查看开发者工具错误信息

2. **页面数据提取失败**
   - 确认网站URL在支持列表中
   - 检查页面结构是否发生变化
   - 查看content script控制台日志

3. **计算结果不准确**
   - 检查提取的数据是否正确
   - 确认计算参数设置
   - 验证计算公式

## 贡献指南

欢迎提交Issue和Pull Request！

### 开发流程

1. Fork项目
2. 创建功能分支
3. 开发和测试
4. 提交Pull Request

### 代码规范

- 使用ESLint进行代码检查
- 遵循Prettier代码格式化规范
- 编写必要的注释和文档

## 许可证

MIT License - 详见LICENSE文件

## 更新日志

### v1.0.0 (2024-01-01)
- 初始版本发布
- 支持巨量千川、抖音等主流平台
- 实现ROI计算和数据同步功能
- 添加完整的设置界面

## 支持

- 文档：[项目Wiki](链接)
- 问题反馈：[GitHub Issues](链接)
- 联系邮箱：support@roi-calculator.com
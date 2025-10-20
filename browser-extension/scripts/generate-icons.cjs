/**
 * 图标生成脚本
 * 从SVG图标生成不同尺寸的PNG图标
 */

const fs = require('fs');
const path = require('path');

// 创建图标目录
const iconsDir = path.join(__dirname, '../assets/icons');
if (!fs.existsSync(iconsDir)) {
    fs.mkdirSync(iconsDir, { recursive: true });
}

// 简单的SVG图标内容
const iconSVG = `<svg width="128" height="128" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#3b82f6;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#1d4ed8;stop-opacity:1" />
    </linearGradient>
    <linearGradient id="chart-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#22c55e;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#16a34a;stop-opacity:1" />
    </linearGradient>
  </defs>

  <!-- Background -->
  <rect width="128" height="128" rx="24" fill="url(#bg-gradient)"/>

  <!-- Chart bars -->
  <rect x="20" y="70" width="12" height="38" rx="2" fill="white" opacity="0.9"/>
  <rect x="36" y="55" width="12" height="53" rx="2" fill="white" opacity="0.9"/>
  <rect x="52" y="40" width="12" height="68" rx="2" fill="white" opacity="0.9"/>
  <rect x="68" y="48" width="12" height="60" rx="2" fill="white" opacity="0.9"/>
  <rect x="84" y="35" width="12" height="73" rx="2" fill="url(#chart-gradient)"/>
  <rect x="100" y="58" width="12" height="50" rx="2" fill="white" opacity="0.9"/>

  <!-- ROI text -->
  <text x="64" y="105" font-family="Arial, sans-serif" font-size="14" font-weight="bold" text-anchor="middle" fill="white">ROI</text>
</svg>`;

// 保存SVG文件
fs.writeFileSync(path.join(iconsDir, 'icon.svg'), iconSVG);

console.log('✅ SVG图标已生成');

// 注意：在实际项目中，您需要使用像sharp或canvas这样的库来生成PNG图标
// 这里我们创建一个占位符的PNG文件

const placeholderPNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

const iconSizes = [16, 32, 48, 128];

iconSizes.forEach(size => {
    const pngPath = path.join(iconsDir, `icon${size}.png`);
    fs.writeFileSync(pngPath, placeholderPNG);
});

console.log('✅ 占位符PNG图标已生成');
console.log('⚠️  请使用真实的PNG图标替换这些占位符文件');

// 创建HTML文件用于在浏览器中查看图标
const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <title>图标预览</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            padding: 20px;
            background: #f5f5f5;
        }
        .icon-preview {
            display: inline-block;
            margin: 20px;
            text-align: center;
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        .icon-preview img {
            display: block;
            margin: 0 auto 10px;
        }
    </style>
</head>
<body>
    <h1>ROI计算器图标预览</h1>

    <div class="icon-preview">
        <img src="icon.svg" width="128" height="128" alt="SVG图标">
        <div>SVG (128x128)</div>
    </div>

    ${iconSizes.map(size => `
        <div class="icon-preview">
            <img src="icon${size}.png" width="${size}" height="${size}" alt="${size}x${size} PNG图标">
            <div>PNG (${size}x${size})</div>
        </div>
    `).join('')}

    <p style="margin-top: 30px; color: #666;">
        💡 提示：请使用专业的图标工具生成高质量的PNG图标来替换这些占位符文件。
    </p>
</body>
</html>
`;

fs.writeFileSync(path.join(iconsDir, 'preview.html'), htmlContent);

console.log('✅ 图标预览页面已生成');
console.log('📁 请在浏览器中打开 assets/icons/preview.html 查看图标预览');
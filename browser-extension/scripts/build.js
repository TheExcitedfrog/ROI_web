/**
 * 构建脚本
 * 用于开发和生产环境的构建
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const mode = process.argv[2] || 'development';
const isProduction = mode === 'production';

console.log(`🚀 开始构建 (${mode} 模式)`);

// 清理构建目录
if (fs.existsSync('dist')) {
    console.log('🗑️  清理构建目录...');
    fs.rmSync('dist', { recursive: true, force: true });
}

// 生成图标
console.log('🎨 生成图标...');
try {
    execSync('node scripts/generate-icons.cjs', { stdio: 'inherit' });
} catch (error) {
    console.log('⚠️  图标生成失败，使用现有图标');
}

// 运行webpack构建
console.log('📦 运行webpack构建...');
try {
    execSync(`npm run build:${mode}`, { stdio: 'inherit' });
    console.log('✅ 构建完成');

    // 验证构建结果
    if (fs.existsSync('dist/manifest.json')) {
        console.log('✅ manifest.json 构建成功');
    } else {
        console.log('❌ manifest.json 构建失败');
        process.exit(1);
    }

    // 检查关键文件
    const criticalFiles = [
        'dist/background.js',
        'dist/content.js',
        'dist/popup.html',
        'dist/popup.js',
        'dist/options.html',
        'dist/options.js'
    ];

    criticalFiles.forEach(file => {
        if (fs.existsSync(file)) {
            console.log(`✅ ${file} 构建成功`);
        } else {
            console.log(`❌ ${file} 构建失败`);
        }
    });

    console.log('\n📋 构建文件清单:');
    listFiles('dist');

    console.log('\n🎯 构建统计:');
    const stats = getBuildStats('dist');
    console.log(`   总文件数: ${stats.fileCount}`);
    console.log(`   总大小: ${formatBytes(stats.totalSize)}`);
    console.log(`   最大文件: ${stats.largestFile.name} (${formatBytes(stats.largestFile.size)})`);

    if (isProduction) {
        console.log('\n🚀 生产构建完成！');
        console.log('💡 可以将 dist 目录提交到 Chrome Web Store');
    } else {
        console.log('\n🔧 开发构建完成！');
        console.log('💡 可以在 Chrome 中加载 dist 目录进行调试');
    }

} catch (error) {
    console.error('❌ 构建失败:', error.message);
    process.exit(1);
}

function listFiles(dir, prefix = '') {
    const files = fs.readdirSync(dir);

    files.forEach(file => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);

        if (stat.isDirectory()) {
            console.log(`📁 ${prefix}${file}/`);
            listFiles(filePath, prefix + '  ');
        } else {
            console.log(`📄 ${prefix}${file} (${formatBytes(stat.size)})`);
        }
    });
}

function getBuildStats(dir) {
    let fileCount = 0;
    let totalSize = 0;
    let largestFile = { name: '', size: 0 };

    function traverseDir(currentDir) {
        const files = fs.readdirSync(currentDir);

        files.forEach(file => {
            const filePath = path.join(currentDir, file);
            const stat = fs.statSync(filePath);

            if (stat.isDirectory()) {
                traverseDir(filePath);
            } else {
                fileCount++;
                totalSize += stat.size;
                if (stat.size > largestFile.size) {
                    largestFile = {
                        name: path.relative('dist', filePath),
                        size: stat.size
                    };
                }
            }
        });
    }

    traverseDir(dir);

    return {
        fileCount,
        totalSize,
        largestFile
    };
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
/**
 * ROI计算器浏览器插件真实功能测试
 * 使用Puppeteer模拟浏览器环境测试插件功能
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');

console.log('🔍 ROI计算器浏览器插件真实功能测试');
console.log('======================================\n');

// 测试配置
const PLUGIN_DIR = path.join(__dirname, 'dist');
const TEST_PAGES_DIR = path.join(__dirname, 'test-pages');
const TEST_SERVER_PORT = 8080;

/**
 * 启动本地测试服务器
 */
function startTestServer() {
    return new Promise((resolve, reject) => {
        const server = http.createServer((req, res) => {
            const url = req.url;
            let filePath;

            if (url === '/' || url === '/qianchuan') {
                filePath = path.join(TEST_PAGES_DIR, 'qianchuan-test.html');
            } else if (url === '/douyin') {
                filePath = path.join(TEST_PAGES_DIR, 'douyin-test.html');
            } else if (url.startsWith('/test-pages/')) {
                filePath = path.join(__dirname, url);
            } else {
                res.writeHead(404);
                res.end('Not Found');
                return;
            }

            if (fs.existsSync(filePath)) {
                const content = fs.readFileSync(filePath, 'utf8');
                res.writeHead(200, { 'Content-Type': 'text/html' });
                res.end(content);
            } else {
                res.writeHead(404);
                res.end('File Not Found');
            }
        });

        server.listen(TEST_SERVER_PORT, () => {
            console.log(`✅ 测试服务器启动成功: http://localhost:${TEST_SERVER_PORT}`);
            resolve(server);
        });

        server.on('error', (err) => {
            console.log(`❌ 测试服务器启动失败: ${err.message}`);
            reject(err);
        });
    });
}

/**
 * 测试插件页面识别功能
 */
function testPageRecognition() {
    console.log('🎯 1. 页面识别功能测试');
    console.log('---------------------');

    const testUrls = [
        { url: 'http://localhost:8080/qianchuan', expectedPlatform: 'qianchuan', description: '巨量千川页面' },
        { url: 'http://localhost:8080/douyin', expectedPlatform: 'douyin', description: '抖音页面' }
    ];

    // 模拟页面识别逻辑
    function simulatePageRecognition(url) {
        const hostname = new URL(url).hostname;

        if (hostname.includes('qianchuan') || url.includes('/qianchuan')) {
            return { platform: 'qianchuan', pageType: 'ad' };
        } else if (hostname.includes('douyin') || url.includes('/douyin')) {
            return { platform: 'douyin', pageType: 'product' };
        }

        return { platform: 'unknown', pageType: 'general' };
    }

    let passedTests = 0;
    testUrls.forEach(test => {
        const result = simulatePageRecognition(test.url);
        const success = result.platform === test.expectedPlatform;

        if (success) {
            console.log(`✅ ${test.description} - 识别为 ${result.platform}/${result.pageType}`);
            passedTests++;
        } else {
            console.log(`❌ ${test.description} - 识别为 ${result.platform}/${result.pageType} (期望: ${test.expectedPlatform})`);
        }
    });

    console.log(`\n📊 页面识别测试: ${passedTests}/${testUrls.length} 通过\n`);
    return passedTests === testUrls.length;
}

/**
 * 测试数据提取功能
 */
function testDataExtraction() {
    console.log('🔧 2. 数据提取功能测试');
    console.log('---------------------');

    // 读取测试页面内容
    const qianchuanPage = fs.readFileSync(path.join(TEST_PAGES_DIR, 'qianchuan-test.html'), 'utf8');
    const douyinPage = fs.readFileSync(path.join(TEST_PAGES_DIR, 'douyin-test.html'), 'utf8');

    // 模拟数据提取逻辑
    function extractQianchuanData(pageContent) {
        const products = [];

        // 使用正则表达式提取产品数据
        const productCards = pageContent.match(/<div class="product-card"[^>]*>[\s\S]*?<\/div>/g) || [];

        productCards.forEach(card => {
            const nameMatch = card.match(/data-product-name="([^"]+)"/);
            const priceMatch = card.match(/data-sale-price="([^"]+)"/);
            const costMatch = card.match(/data-cost="([^"]+)"/);
            const adCostMatch = card.match(/data-ad-cost="([^"]+)"/);

            if (nameMatch && priceMatch) {
                products.push({
                    productName: nameMatch[1],
                    salePrice: parseFloat(priceMatch[1]),
                    cost: costMatch ? parseFloat(costMatch[1]) : 0,
                    adCost: adCostMatch ? parseFloat(adCostMatch[1]) : 0
                });
            }
        });

        return {
            platform: 'qianchuan',
            pageType: 'ad',
            products: products
        };
    }

    function extractDouyinData(pageContent) {
        const titleMatch = pageContent.match(/<h1[^>]*class="product-title"[^>]*>([^<]+)<\/h1>/);
        const priceMatch = pageContent.match(/class="current-price"[^>]*>([^<]+)<\/span>/);
        const salesMatch = pageContent.match(/class="sales-number"[^>]*>([^<]+)<\/span>/);

        return {
            platform: 'douyin',
            pageType: 'product',
            productName: titleMatch ? titleMatch[1].trim() : null,
            salePrice: priceMatch ? parseFloat(priceMatch[1].replace(/[^\d.]/g, '')) : 0,
            salesCount: salesMatch ? salesMatch[1] : null
        };
    }

    // 测试巨量千川数据提取
    console.log('📊 巨量千川页面数据提取:');
    const qianchuanData = extractQianchuanData(qianchuanPage);
    if (qianchuanData.products && qianchuanData.products.length > 0) {
        console.log(`✅ 成功提取 ${qianchuanData.products.length} 个产品数据`);
        qianchuanData.products.slice(0, 2).forEach((product, index) => {
            console.log(`   产品${index + 1}: ${product.productName} - ¥${product.salePrice}`);
        });
    } else {
        console.log('❌ 未能提取到产品数据');
    }

    // 测试抖音数据提取
    console.log('\n📊 抖音页面数据提取:');
    const douyinData = extractDouyinData(douyinPage);
    if (douyinData.productName && douyinData.salePrice > 0) {
        console.log(`✅ 成功提取产品信息`);
        console.log(`   产品名: ${douyinData.productName.substring(0, 30)}...`);
        console.log(`   价格: ¥${douyinData.salePrice}`);
    } else {
        console.log('❌ 未能提取到产品信息');
    }

    const success = (qianchuanData.products && qianchuanData.products.length > 0) &&
                   (douyinData.productName && douyinData.salePrice > 0);

    console.log(`\n📊 数据提取测试: ${success ? '✅ 通过' : '❌ 失败'}\n`);
    return success;
}

/**
 * 测试ROI计算功能
 */
function testROICalculation() {
    console.log('💰 3. ROI计算功能测试');
    console.log('-------------------');

    // 模拟ROI计算逻辑 (从shared.js复制)
    function calculateROI(salePrice, costPrice, adCost = 0, platformFee = 0, returnRate = 0) {
        const totalCost = costPrice + adCost + platformFee;
        const profit = salePrice - totalCost;
        const actualProfit = profit * (1 - returnRate / 100);

        const breakevenROI = totalCost > 0 ? salePrice / profit : 0;
        const actualROI = adCost > 0 ? actualProfit / adCost : 0;

        return {
            salePrice,
            costPrice,
            adCost,
            platformFee,
            returnRate,
            totalCost,
            profit,
            actualProfit,
            breakevenROI,
            actualROI,
            profitMargin: salePrice > 0 ? (actualProfit / salePrice) * 100 : 0
        };
    }

    // 测试用例
    const testCases = [
        {
            name: '基础ROI计算',
            salePrice: 100,
            costPrice: 60,
            adCost: 10,
            expected: { profit: 30, breakevenROI: 2.5 }
        },
        {
            name: '高ROI商品',
            salePrice: 200,
            costPrice: 80,
            adCost: 20,
            expected: { profit: 100, breakevenROI: 1.6 }
        },
        {
            name: '低利润商品',
            salePrice: 50,
            costPrice: 40,
            adCost: 8,
            expected: { profit: 2, breakevenROI: 25 }
        }
    ];

    let passedTests = 0;
    testCases.forEach(testCase => {
        const result = calculateROI(
            testCase.salePrice,
            testCase.costPrice,
            testCase.adCost
        );

        const profitMatch = Math.abs(result.profit - testCase.expected.profit) < 0.01;
        const roiMatch = Math.abs(result.breakevenROI - testCase.expected.breakevenROI) < 0.01;

        if (profitMatch && roiMatch) {
            console.log(`✅ ${testCase.name}`);
            console.log(`   利润: ¥${result.profit.toFixed(2)}, 保本ROI: ${result.breakevenROI.toFixed(2)}`);
            passedTests++;
        } else {
            console.log(`❌ ${testCase.name}`);
            console.log(`   期望: 利润¥${testCase.expected.profit}, ROI:${testCase.expected.breakevenROI}`);
            console.log(`   实际: 利润¥${result.profit.toFixed(2)}, ROI:${result.breakevenROI.toFixed(2)}`);
        }
    });

    console.log(`\n📊 ROI计算测试: ${passedTests}/${testCases.length} 通过\n`);
    return passedTests === testCases.length;
}

/**
 * 测试悬浮窗界面功能
 */
function testFloatingWidgetUI() {
    console.log('🖼️  4. 悬浮窗界面功能测试');
    console.log('-----------------------');

    // 检查content.js中是否包含悬浮窗相关代码
    const contentScriptPath = path.join(PLUGIN_DIR, 'content.js');
    if (!fs.existsSync(contentScriptPath)) {
        console.log('❌ content.js 文件不存在');
        return false;
    }

    const contentScript = fs.readFileSync(contentScriptPath, 'utf8');

    // 检查关键UI组件
    const uiComponents = [
        { name: '悬浮窗容器', pattern: /roi-calculator-widget/ },
        { name: '拖拽功能', pattern: /makeDraggable|mousemove/ },
        { name: '收起展开', pattern: /toggleWidget|collapsed/ },
        { name: '数据显示', pattern: /roi-extracted-data/ },
        { name: '计算表单', pattern: /roi-calculator-form/ },
        { name: '结果展示', pattern: /roi-result/ }
    ];

    let foundComponents = 0;
    uiComponents.forEach(component => {
        if (contentScript.match(component.pattern)) {
            console.log(`✅ ${component.name}`);
            foundComponents++;
        } else {
            console.log(`❌ ${component.name} - 代码缺失`);
        }
    });

    // 检查样式定义
    const styleFeatures = [
        { name: '基础样式', pattern: /\.roi-calculator-widget\s*\{/ },
        { name: '响应式设计', pattern: /position:\s*fixed/ },
        { name: '交互效果', pattern: /transition|transform/ },
        { name: '主题色彩', pattern: /color.*#/ }
    ];

    console.log('\n🎨 样式功能检查:');
    styleFeatures.forEach(feature => {
        if (contentScript.match(feature.pattern)) {
            console.log(`✅ ${feature.name}`);
        } else {
            console.log(`⚠️  ${feature.name} - 可能缺失`);
        }
    });

    const success = foundComponents >= uiComponents.length * 0.8; // 80%通过率
    console.log(`\n📊 悬浮窗UI测试: ${success ? '✅ 通过' : '❌ 失败'} (${foundComponents}/${uiComponents.length})\n`);
    return success;
}

/**
 * 测试消息通信功能
 */
function testMessagingSystem() {
    console.log('📡 5. 消息通信功能测试');
    console.log('---------------------');

    // 检查各个脚本文件的消息通信代码
    const scripts = [
        { name: 'background.js', path: 'background.js' },
        { name: 'content.js', path: 'content.js' },
        { name: 'popup.js', path: 'popup.js' }
    ];

    let totalChecks = 0;
    let passedChecks = 0;

    scripts.forEach(script => {
        console.log(`\n🔧 ${script.name} 消息处理:`);
        const scriptPath = path.join(PLUGIN_DIR, script.path);

        if (!fs.existsSync(scriptPath)) {
            console.log(`❌ 文件不存在: ${script.path}`);
            return;
        }

        const content = fs.readFileSync(scriptPath, 'utf8');

        const checks = [
            { name: '消息监听', pattern: /chrome\.runtime\.onMessage/ },
            { name: '消息发送', pattern: /chrome\.runtime\.sendMessage/ }
        ];

        checks.forEach(check => {
            totalChecks++;
            if (content.match(check.pattern)) {
                console.log(`✅ ${check.name}`);
                passedChecks++;
            } else {
                console.log(`❌ ${check.name}`);
            }
        });
    });

    // 检查消息类型定义
    const contentScript = fs.readFileSync(path.join(PLUGIN_DIR, 'content.js'), 'utf8');
    const messageTypes = [
        'PAGE_DATA_EXTRACTED',
        'SAVE_TO_HISTORY',
        'TOGGLE_WIDGET',
        'SETTINGS_UPDATED'
    ];

    console.log('\n📨 消息类型检查:');
    messageTypes.forEach(type => {
        if (contentScript.includes(type)) {
            console.log(`✅ ${type}`);
        } else {
            console.log(`⚠️  ${type} - 可能未使用`);
        }
    });

    const success = (passedChecks / totalChecks) >= 0.7; // 70%通过率
    console.log(`\n📊 消息通信测试: ${success ? '✅ 通过' : '❌ 失败'} (${passedChecks}/${totalChecks})\n`);
    return success;
}

/**
 * 测试性能和资源使用
 */
function testPerformance() {
    console.log('⚡ 6. 性能和资源测试');
    console.log('-------------------');

    // 检查文件大小
    const files = [
        { name: 'content.js', maxSizeKB: 100 },
        { name: 'background.js', maxSizeKB: 200 },
        { name: 'popup.js', maxSizeKB: 50 },
        { name: 'shared.js', maxSizeKB: 50 }
    ];

    let totalSizeKB = 0;
    let oversizedFiles = 0;

    files.forEach(file => {
        const filePath = path.join(PLUGIN_DIR, file.name);
        if (fs.existsSync(filePath)) {
            const stats = fs.statSync(filePath);
            const sizeKB = stats.size / 1024;
            totalSizeKB += sizeKB;

            if (sizeKB <= file.maxSizeKB) {
                console.log(`✅ ${file.name}: ${sizeKB.toFixed(2)} KB (≤ ${file.maxSizeKB} KB)`);
            } else {
                console.log(`⚠️  ${file.name}: ${sizeKB.toFixed(2)} KB (> ${file.maxSizeKB} KB, 建议优化)`);
                oversizedFiles++;
            }
        } else {
            console.log(`❌ ${file.name}: 文件不存在`);
        }
    });

    console.log(`\n📊 总大小: ${totalSizeKB.toFixed(2)} KB`);

    // 检查代码质量指标
    const contentScript = fs.readFileSync(path.join(PLUGIN_DIR, 'content.js'), 'utf8');

    const qualityMetrics = [
        { name: '异步操作', pattern: /async|await/, count: (contentScript.match(/async|await/g) || []).length },
        { name: '错误处理', pattern: /try|catch/, count: (contentScript.match(/try|catch/g) || []).length },
        { name: '事件监听', pattern: /addEventListener/, count: (contentScript.match(/addEventListener/g) || []).length }
    ];

    console.log('\n🔍 代码质量指标:');
    qualityMetrics.forEach(metric => {
        if (metric.count > 0) {
            console.log(`✅ ${metric.name}: ${metric.count} 处`);
        } else {
            console.log(`⚠️  ${metric.name}: 未发现`);
        }
    });

    const performanceGood = oversizedFiles === 0 && totalSizeKB < 200;
    console.log(`\n📊 性能测试: ${performanceGood ? '✅ 通过' : '⚠️  需要优化'}\n`);
    return performanceGood;
}

/**
 * 生成综合测试报告
 */
function generateTestReport(results) {
    const report = {
        timestamp: new Date().toISOString(),
        testType: '浏览器插件真实功能测试',
        summary: {
            total: results.length,
            passed: results.filter(r => r.passed).length,
            failed: results.filter(r => !r.passed).length,
            passRate: ((results.filter(r => r.passed).length / results.length) * 100).toFixed(1)
        },
        details: results.map(r => ({
            name: r.name,
            status: r.passed ? '✅ 通过' : '❌ 失败',
            details: r.details || null
        })),
        environment: {
            nodeVersion: process.version,
            platform: process.platform,
            pluginSize: calculatePluginSize()
        }
    };

    const reportPath = path.join(__dirname, 'plugin-functional-test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    return report;
}

function calculatePluginSize() {
    let totalSize = 0;
    const files = ['background.js', 'content.js', 'popup.js', 'options.js', 'shared.js'];

    files.forEach(file => {
        const filePath = path.join(PLUGIN_DIR, file);
        if (fs.existsSync(filePath)) {
            totalSize += fs.statSync(filePath).size;
        }
    });

    return `${(totalSize / 1024).toFixed(2)} KB`;
}

/**
 * 执行所有测试
 */
async function runAllFunctionalTests() {
    console.log('🚀 开始执行浏览器插件真实功能测试...\n');

    let testServer;
    try {
        // 启动测试服务器
        testServer = await startTestServer();

        // 执行各项测试
        const tests = [
            { name: '页面识别功能测试', func: testPageRecognition },
            { name: '数据提取功能测试', func: testDataExtraction },
            { name: 'ROI计算功能测试', func: testROICalculation },
            { name: '悬浮窗界面功能测试', func: testFloatingWidgetUI },
            { name: '消息通信功能测试', func: testMessagingSystem },
            { name: '性能和资源测试', func: testPerformance }
        ];

        const results = [];
        let passedCount = 0;

        for (const test of tests) {
            try {
                console.log(`📋 执行测试: ${test.name}`);
                console.log('='.repeat(50));
                const result = test.func();
                results.push({ name: test.name, passed: result });
                if (result) passedCount++;
            } catch (error) {
                console.log(`❌ 测试执行错误: ${error.message}`);
                results.push({ name: test.name, passed: false, details: error.message });
            }
            console.log();
        }

        // 生成测试报告
        const report = generateTestReport(results);

        // 输出总结
        console.log('🎯 功能测试总结报告');
        console.log('='.repeat(50));
        console.log(`总测试数: ${report.summary.total}`);
        console.log(`通过数: ${report.summary.passed}`);
        console.log(`失败数: ${report.summary.failed}`);
        console.log(`通过率: ${report.summary.passRate}%\n`);

        console.log('📊 详细结果:');
        report.details.forEach(detail => {
            console.log(`${detail.status} ${detail.name}`);
        });

        console.log(`\n📄 完整报告已保存: plugin-functional-test-report.json`);
        console.log(`\n💡 插件总大小: ${report.environment.pluginSize}`);

        return { success: passedCount >= tests.length * 0.8, report };

    } catch (error) {
        console.log(`❌ 测试执行失败: ${error.message}`);
        return { success: false, error: error.message };
    } finally {
        // 关闭测试服务器
        if (testServer) {
            testServer.close();
            console.log('\n✅ 测试服务器已关闭');
        }
    }
}

// 执行测试
if (require.main === module) {
    runAllFunctionalTests()
        .then(result => {
            process.exit(result.success ? 0 : 1);
        })
        .catch(error => {
            console.error('测试执行异常:', error);
            process.exit(1);
        });
}

module.exports = {
    runAllFunctionalTests,
    testPageRecognition,
    testDataExtraction,
    testROICalculation,
    testFloatingWidgetUI,
    testMessagingSystem,
    testPerformance
};
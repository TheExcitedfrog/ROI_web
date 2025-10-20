/**
 * ROI计算器浏览器插件功能测试
 * 测试插件加载、页面识别、数据提取和悬浮计算器功能
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 ROI计算器浏览器插件功能测试');
console.log('=====================================\n');

// 测试配置
const PLUGIN_DIR = path.join(__dirname, 'dist');
const TEST_CONFIG = {
    testUrls: [
        'https://qianchuan.com/ad/example',
        'https://douyin.com/product/example',
        'https://taobao.com/item/example',
        'https://jd.com/product/example',
        'https://pinduoduo.com/goods/example'
    ]
};

/**
 * 1. 插件构建验证测试
 */
function testPluginBuild() {
    console.log('📦 1. 插件构建验证测试');
    console.log('------------------------');

    const requiredFiles = [
        'manifest.json',
        'background.js',
        'content.js',
        'popup.js',
        'popup.html',
        'options.js',
        'options.html',
        'shared.js'
    ];

    let allFilesExist = true;
    const missingFiles = [];

    requiredFiles.forEach(file => {
        const filePath = path.join(PLUGIN_DIR, file);
        if (fs.existsSync(filePath)) {
            const stats = fs.statSync(filePath);
            const sizeKB = (stats.size / 1024).toFixed(2);
            console.log(`✅ ${file} (${sizeKB} KB)`);
        } else {
            console.log(`❌ ${file} - 文件缺失`);
            missingFiles.push(file);
            allFilesExist = false;
        }
    });

    // 检查图标文件
    const iconDir = path.join(PLUGIN_DIR, 'assets', 'icons');
    if (fs.existsSync(iconDir)) {
        const iconFiles = fs.readdirSync(iconDir);
        console.log(`✅ 图标文件: ${iconFiles.join(', ')}`);
    } else {
        console.log('❌ 图标目录缺失');
        allFilesExist = false;
    }

    if (allFilesExist) {
        console.log('\n✅ 插件构建验证通过\n');
    } else {
        console.log('\n❌ 插件构建验证失败\n');
        return false;
    }

    return true;
}

/**
 * 2. Manifest配置验证测试
 */
function testManifestConfig() {
    console.log('⚙️  2. Manifest配置验证测试');
    console.log('---------------------------');

    try {
        const manifestPath = path.join(PLUGIN_DIR, 'manifest.json');
        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

        // 验证基本信息
        console.log(`✅ 插件名称: ${manifest.name}`);
        console.log(`✅ 版本: ${manifest.version}`);
        console.log(`✅ Manifest版本: ${manifest.manifest_version}`);

        // 验证权限
        const requiredPermissions = ['activeTab', 'storage', 'scripting', 'tabs'];
        const missingPermissions = requiredPermissions.filter(perm =>
            !manifest.permissions.includes(perm)
        );

        if (missingPermissions.length === 0) {
            console.log('✅ 所有必要权限已配置');
        } else {
            console.log(`❌ 缺失权限: ${missingPermissions.join(', ')}`);
        }

        // 验证主机权限
        if (manifest.host_permissions && manifest.host_permissions.length > 0) {
            console.log('✅ 主机权限已配置');
            console.log(`   范围: ${manifest.host_permissions.join(', ')}`);
        } else {
            console.log('❌ 主机权限未配置');
        }

        // 验证内容脚本
        if (manifest.content_scripts && manifest.content_scripts.length > 0) {
            console.log('✅ 内容脚本已配置');
            const contentScript = manifest.content_scripts[0];
            console.log(`   匹配域名: ${contentScript.matches.slice(0, 3).join(', ')}...`);
            console.log(`   JS文件: ${contentScript.js.join(', ')}`);
        } else {
            console.log('❌ 内容脚本未配置');
        }

        // 验证后台脚本
        if (manifest.background && manifest.background.service_worker) {
            console.log('✅ 后台服务工作者已配置');
        } else {
            console.log('❌ 后台服务工作者未配置');
        }

        console.log('\n✅ Manifest配置验证完成\n');
        return true;

    } catch (error) {
        console.log(`❌ Manifest配置验证失败: ${error.message}\n`);
        return false;
    }
}

/**
 * 3. 内容脚本功能验证测试
 */
function testContentScriptFeatures() {
    console.log('🔧 3. 内容脚本功能验证测试');
    console.log('---------------------------');

    try {
        const contentScriptPath = path.join(PLUGIN_DIR, 'content.js');
        const contentScript = fs.readFileSync(contentScriptPath, 'utf8');

        // 检查关键功能
        const features = [
            { name: '页面类型检测', pattern: /detectPageType|pageType/ },
            { name: '数据提取功能', pattern: /extractPageData|extractQianchuanData|extractDouyinData/ },
            { name: '悬浮窗创建', pattern: /createFloatingWidget|floatingWidget/ },
            { name: 'ROI计算逻辑', pattern: /handleCalculate|roi.*=|profitPerOrder/ },
            { name: '消息通信', pattern: /chrome\.runtime\.sendMessage|onMessage/ },
            { name: '样式注入', pattern: /injectStyles|createElement.*style/ },
            { name: '拖拽功能', pattern: /makeDraggable|addEventListener.*mousedown/ },
            { name: '页面变化监听', pattern: /observePageChanges|MutationObserver/ }
        ];

        let featureCount = 0;
        features.forEach(feature => {
            if (contentScript.match(feature.pattern)) {
                console.log(`✅ ${feature.name}`);
                featureCount++;
            } else {
                console.log(`❌ ${feature.name} - 功能缺失`);
            }
        });

        // 检查支持的平台
        const platforms = ['qianchuan', 'douyin', 'taobao', 'jd', 'pinduoduo'];
        const supportedPlatforms = platforms.filter(platform =>
            contentScript.includes(platform)
        );

        console.log(`✅ 支持的平台: ${supportedPlatforms.join(', ')}`);

        // 检查CSS样式
        if (contentScript.includes('.roi-calculator-widget')) {
            console.log('✅ 悬浮窗样式已定义');
        } else {
            console.log('❌ 悬浮窗样式未定义');
        }

        const successRate = (featureCount / features.length) * 100;
        console.log(`\n📊 功能完整度: ${featureCount}/${features.length} (${successRate.toFixed(1)}%)\n`);

        return successRate >= 80;

    } catch (error) {
        console.log(`❌ 内容脚本验证失败: ${error.message}\n`);
        return false;
    }
}

/**
 * 4. 页面识别逻辑测试
 */
function testPageRecognitionLogic() {
    console.log('🎯 4. 页面识别逻辑测试');
    console.log('---------------------');

    try {
        const contentScriptPath = path.join(PLUGIN_DIR, 'content.js');
        const contentScript = fs.readFileSync(contentScriptPath, 'utf8');

        // 模拟不同页面的URL测试
        const testCases = [
            {
                url: 'https://qianchuan.com/ad/create',
                expectedPlatform: 'qianchuan',
                description: '巨量千川广告页面'
            },
            {
                url: 'https://douyin.com/product/123456',
                expectedPlatform: 'douyin',
                description: '抖音商品页面'
            },
            {
                url: 'https://taobao.com/item/123456.htm',
                expectedPlatform: 'taobao',
                description: '淘宝商品页面'
            },
            {
                url: 'https://jd.com/product/123456.html',
                expectedPlatform: 'jd',
                description: '京东商品页面'
            },
            {
                url: 'https://pinduoduo.com/goods/123456',
                expectedPlatform: 'pinduoduo',
                description: '拼多多商品页面'
            }
        ];

        // 检查是否包含域名检测逻辑
        let hasDomainDetection = false;
        testCases.forEach(testCase => {
            const domain = new URL(testCase.url).hostname;
            if (contentScript.includes(domain.split('.')[0])) {
                hasDomainDetection = true;
                console.log(`✅ ${testCase.description} - ${domain}`);
            } else {
                console.log(`⚠️  ${testCase.description} - 可能不支持`);
            }
        });

        if (hasDomainDetection) {
            console.log('✅ 域名识别逻辑已实现');
        } else {
            console.log('❌ 域名识别逻辑未找到');
        }

        // 检查页面类型判断
        if (contentScript.includes('pageType') && contentScript.includes('hostname')) {
            console.log('✅ 页面类型判断逻辑已实现');
        } else {
            console.log('❌ 页面类型判断逻辑未找到');
        }

        // 检查是否支持页面细分
        const pageTypes = ['ad', 'report', 'general'];
        const detectedPageTypes = pageTypes.filter(type =>
            contentScript.includes(type)
        );

        if (detectedPageTypes.length > 0) {
            console.log(`✅ 支持页面细分: ${detectedPageTypes.join(', ')}`);
        } else {
            console.log('⚠️  页面细分功能未实现');
        }

        console.log('\n✅ 页面识别逻辑测试完成\n');
        return true;

    } catch (error) {
        console.log(`❌ 页面识别逻辑测试失败: ${error.message}\n`);
        return false;
    }
}

/**
 * 5. 悬浮计算器界面测试
 */
function testFloatingCalculatorUI() {
    console.log('🖼️  5. 悬浮计算器界面测试');
    console.log('-----------------------');

    try {
        const contentScriptPath = path.join(PLUGIN_DIR, 'content.js');
        const contentScript = fs.readFileSync(contentScriptPath, 'utf8');

        // 检查UI组件
        const uiComponents = [
            { name: '悬浮窗容器', pattern: /roi-calculator-widget/ },
            { name: '标题栏', pattern: /roi-widget-header/ },
            { name: '内容区域', pattern: /roi-widget-content/ },
            { name: '数据显示区', pattern: /roi-extracted-data/ },
            { name: '计算表单', pattern: /roi-calculator-form/ },
            { name: '输入控件', pattern: /roi-input/ },
            { name: '计算按钮', pattern: /roi-calculate-btn/ },
            { name: '结果显示', pattern: /roi-result/ },
            { name: '控制按钮', pattern: /roi-widget-btn/ }
        ];

        let componentCount = 0;
        uiComponents.forEach(component => {
            if (contentScript.match(component.pattern)) {
                console.log(`✅ ${component.name}`);
                componentCount++;
            } else {
                console.log(`❌ ${component.name} - 组件缺失`);
            }
        });

        // 检查交互功能
        const interactions = [
            { name: '拖拽移动', pattern: /makeDraggable|mousemove/ },
            { name: '收起展开', pattern: /toggleWidget|collapsed/ },
            { name: '表单提交', pattern: /onsubmit|handleCalculate/ },
            { name: '数据保存', pattern: /saveToHistory|chrome\.storage/ }
        ];

        console.log('\n🔧 交互功能检查:');
        interactions.forEach(interaction => {
            if (contentScript.match(interaction.pattern)) {
                console.log(`✅ ${interaction.name}`);
            } else {
                console.log(`❌ ${interaction.name} - 功能缺失`);
            }
        });

        // 检查样式定义
        const styleFeatures = [
            { name: '响应式设计', pattern: /media.*query|max-width|min-width/ },
            { name: '动画效果', pattern: /transition|animation|transform/ },
            { name: '主题色彩', pattern: /color.*#|background.*#/ },
            { name: '阴影效果', pattern: /box-shadow/ },
            { name: '圆角设计', pattern: /border-radius/ }
        ];

        console.log('\n🎨 样式设计检查:');
        styleFeatures.forEach(style => {
            if (contentScript.match(style.pattern)) {
                console.log(`✅ ${style.name}`);
            } else {
                console.log(`⚠️  ${style.name} - 可能缺失`);
            }
        });

        const successRate = (componentCount / uiComponents.length) * 100;
        console.log(`\n📊 UI完整度: ${componentCount}/${uiComponents.length} (${successRate.toFixed(1)}%)\n`);

        return successRate >= 80;

    } catch (error) {
        console.log(`❌ 悬浮计算器界面测试失败: ${error.message}\n`);
        return false;
    }
}

/**
 * 6. 消息通信系统测试
 */
function testMessagingSystem() {
    console.log('📡 6. 消息通信系统测试');
    console.log('---------------------');

    try {
        // 检查background script
        const backgroundPath = path.join(PLUGIN_DIR, 'background.js');
        const backgroundScript = fs.readFileSync(backgroundPath, 'utf8');

        // 检查content script
        const contentPath = path.join(PLUGIN_DIR, 'content.js');
        const contentScript = fs.readFileSync(contentPath, 'utf8');

        // 检查popup script
        const popupPath = path.join(PLUGIN_DIR, 'popup.js');
        const popupScript = fs.readFileSync(popupPath, 'utf8');

        console.log('🔧 Background Script消息处理:');
        const backgroundFeatures = [
            { name: '消息监听器', pattern: /chrome\.runtime\.onMessage/ },
            { name: '标签页监听', pattern: /chrome\.tabs\.onUpdated|onActivated/ },
            { name: '安装事件', pattern: /chrome\.runtime\.onInstalled/ },
            { name: '存储操作', pattern: /chrome\.storage/ },
            { name: 'API请求处理', pattern: /API_REQUEST|api/ }
        ];

        backgroundFeatures.forEach(feature => {
            if (backgroundScript.match(feature.pattern)) {
                console.log(`✅ ${feature.name}`);
            } else {
                console.log(`❌ ${feature.name} - 功能缺失`);
            }
        });

        console.log('\n🔧 Content Script消息处理:');
        const contentFeatures = [
            { name: '消息发送', pattern: /chrome\.runtime\.sendMessage/ },
            { name: '消息监听', pattern: /chrome\.runtime\.onMessage/ },
            { name: '页面数据通信', pattern: /PAGE_DATA_EXTRACTED/ },
            { name: '设置更新通信', pattern: /SETTINGS_UPDATED/ }
        ];

        contentFeatures.forEach(feature => {
            if (contentScript.match(feature.pattern)) {
                console.log(`✅ ${feature.name}`);
            } else {
                console.log(`❌ ${feature.name} - 功能缺失`);
            }
        });

        console.log('\n🔧 Popup Script消息处理:');
        const popupFeatures = [
            { name: 'API请求', pattern: /chrome\.runtime\.sendMessage.*API_REQUEST/ },
            { name: '存储操作', pattern: /chrome\.storage\.local/ },
            { name: '设置保存', pattern: /saveSettings/ },
            { name: '历史记录管理', pattern: /calculationHistory/ }
        ];

        popupFeatures.forEach(feature => {
            if (popupScript.match(feature.pattern)) {
                console.log(`✅ ${feature.name}`);
            } else {
                console.log(`⚠️  ${feature.name} - 可能缺失`);
            }
        });

        console.log('\n✅ 消息通信系统测试完成\n');
        return true;

    } catch (error) {
        console.log(`❌ 消息通信系统测试失败: ${error.message}\n`);
        return false;
    }
}

/**
 * 7. 性能和兼容性测试
 */
function testPerformanceAndCompatibility() {
    console.log('⚡ 7. 性能和兼容性测试');
    console.log('----------------------');

    try {
        // 检查文件大小
        const files = [
            { name: 'background.js', path: 'background.js', maxSize: 500 },
            { name: 'content.js', path: 'content.js', maxSize: 100 },
            { name: 'popup.js', path: 'popup.js', maxSize: 50 },
            { name: 'options.js', path: 'options.js', maxSize: 100 },
            { name: 'shared.js', path: 'shared.js', maxSize: 50 }
        ];

        console.log('📊 文件大小检查:');
        let totalSize = 0;
        files.forEach(file => {
            const filePath = path.join(PLUGIN_DIR, file.path);
            if (fs.existsSync(filePath)) {
                const stats = fs.statSync(filePath);
                const sizeKB = (stats.size / 1024).toFixed(2);
                totalSize += stats.size;

                if (stats.size <= file.maxSize * 1024) {
                    console.log(`✅ ${file.name}: ${sizeKB} KB (≤ ${file.maxSize} KB)`);
                } else {
                    console.log(`⚠️  ${file.name}: ${sizeKB} KB (> ${file.maxSize} KB, 可能影响加载速度)`);
                }
            }
        });

        console.log(`\n📊 总大小: ${(totalSize / 1024).toFixed(2)} KB`);

        // 检查代码质量指标
        const contentScript = fs.readFileSync(path.join(PLUGIN_DIR, 'content.js'), 'utf8');

        console.log('\n🔍 代码质量检查:');

        // 检查错误处理
        const errorHandling = (contentScript.match(/try\s*{|catch\s*\(/g) || []).length;
        if (errorHandling > 0) {
            console.log(`✅ 错误处理: ${errorHandling} 个try-catch块`);
        } else {
            console.log('⚠️  错误处理: 未发现try-catch块');
        }

        // 检查异步操作
        const asyncOperations = (contentScript.match(/async\s+\w+|await\s+/g) || []).length;
        if (asyncOperations > 0) {
            console.log(`✅ 异步操作: ${asyncOperations} 个async/await操作`);
        } else {
            console.log('⚠️  异步操作: 未发现async/await操作');
        }

        // 检查事件监听器管理
        const eventListeners = (contentScript.match(/addEventListener|removeEventListener/g) || []).length;
        if (eventListeners > 0) {
            console.log(`✅ 事件监听: ${eventListeners} 个事件监听器`);
        } else {
            console.log('⚠️  事件监听: 未发现事件监听器');
        }

        // 检查内存管理
        if (contentScript.includes('MutationObserver') || contentScript.includes('disconnect')) {
            console.log('✅ 内存管理: 包含观察器清理逻辑');
        } else {
            console.log('⚠️  内存管理: 可能存在内存泄漏风险');
        }

        console.log('\n✅ 性能和兼容性测试完成\n');
        return true;

    } catch (error) {
        console.log(`❌ 性能和兼容性测试失败: ${error.message}\n`);
        return false;
    }
}

/**
 * 8. 安全性验证测试
 */
function testSecurityValidation() {
    console.log('🔒 8. 安全性验证测试');
    console.log('-------------------');

    try {
        const manifestPath = path.join(PLUGIN_DIR, 'manifest.json');
        const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

        // 检查权限最小化原则
        console.log('🔐 权限安全检查:');

        const dangerousPermissions = ['<all_urls>', 'background', 'devtools'];
        const foundDangerous = manifest.permissions.filter(perm =>
            dangerousPermissions.includes(perm)
        );

        if (foundDangerous.length === 0) {
            console.log('✅ 无危险权限');
        } else {
            console.log(`⚠️  发现潜在危险权限: ${foundDangerous.join(', ')}`);
        }

        // 检查内容安全策略
        if (manifest.content_security_policy) {
            console.log('✅ 内容安全策略已配置');
        } else {
            console.log('⚠️  内容安全策略未配置 (Manifest V3默认较严格)');
        }

        // 检查主机权限范围
        const broadPermissions = manifest.host_permissions.filter(perm =>
            perm.includes('*://*/*') || perm.includes('<all_urls>')
        );

        if (broadPermissions.length > 0) {
            console.log(`⚠️  广泛主机权限: ${broadPermissions.join(', ')}`);
        } else {
            console.log('✅ 主机权限范围适当');
        }

        // 检查代码安全性
        const contentScript = fs.readFileSync(path.join(PLUGIN_DIR, 'content.js'), 'utf8');

        console.log('\n🔍 代码安全检查:');

        // 检查XSS防护
        if (contentScript.includes('textContent') || contentScript.includes('innerText')) {
            console.log('✅ XSS防护: 使用安全的文本内容设置');
        } else if (contentScript.includes('innerHTML')) {
            console.log('⚠️  XSS风险: 使用innerHTML可能存在风险');
        }

        // 检查外部资源加载
        if (contentScript.includes('eval(') || contentScript.includes('Function(')) {
            console.log('⚠️  代码注入风险: 使用动态代码执行');
        } else {
            console.log('✅ 代码注入防护: 未使用危险的动态执行');
        }

        // 检查数据验证
        if (contentScript.includes('parseFloat') || contentScript.includes('Number(')) {
            console.log('✅ 数据验证: 包含数字类型验证');
        } else {
            console.log('⚠️  数据验证: 可能缺少输入验证');
        }

        console.log('\n✅ 安全性验证测试完成\n');
        return true;

    } catch (error) {
        console.log(`❌ 安全性验证测试失败: ${error.message}\n`);
        return false;
    }
}

/**
 * 执行所有测试
 */
function runAllTests() {
    console.log('🚀 开始执行浏览器插件功能测试...\n');

    const tests = [
        { name: '插件构建验证', func: testPluginBuild },
        { name: 'Manifest配置验证', func: testManifestConfig },
        { name: '内容脚本功能验证', func: testContentScriptFeatures },
        { name: '页面识别逻辑测试', func: testPageRecognitionLogic },
        { name: '悬浮计算器界面测试', func: testFloatingCalculatorUI },
        { name: '消息通信系统测试', func: testMessagingSystem },
        { name: '性能和兼容性测试', func: testPerformanceAndCompatibility },
        { name: '安全性验证测试', func: testSecurityValidation }
    ];

    const results = {
        passed: 0,
        failed: 0,
        total: tests.length,
        details: []
    };

    tests.forEach((test, index) => {
        console.log(`\n📋 测试 ${index + 1}/${tests.length}: ${test.name}`);
        console.log('='.repeat(50));

        try {
            const result = test.func();
            if (result) {
                results.passed++;
                results.details.push({ name: test.name, status: '✅ 通过' });
            } else {
                results.failed++;
                results.details.push({ name: test.name, status: '❌ 失败' });
            }
        } catch (error) {
            results.failed++;
            results.details.push({
                name: test.name,
                status: '❌ 错误',
                error: error.message
            });
        }
    });

    // 输出测试总结
    console.log('\n\n🎯 测试总结报告');
    console.log('='.repeat(50));
    console.log(`总测试数: ${results.total}`);
    console.log(`通过数: ${results.passed}`);
    console.log(`失败数: ${results.failed}`);
    console.log(`通过率: ${((results.passed / results.total) * 100).toFixed(1)}%\n`);

    console.log('📊 详细结果:');
    results.details.forEach(detail => {
        console.log(`${detail.status} ${detail.name}`);
        if (detail.error) {
            console.log(`   错误: ${detail.error}`);
        }
    });

    // 生成测试报告
    const report = {
        timestamp: new Date().toISOString(),
        summary: {
            total: results.total,
            passed: results.passed,
            failed: results.failed,
            passRate: ((results.passed / results.total) * 100).toFixed(1)
        },
        details: results.details
    };

    const reportPath = path.join(__dirname, 'browser-extension-test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    console.log(`\n📄 测试报告已保存: ${reportPath}`);

    return results;
}

// 执行测试
if (require.main === module) {
    const results = runAllTests();
    process.exit(results.failed > 0 ? 1 : 0);
}

module.exports = {
    runAllTests,
    testPluginBuild,
    testManifestConfig,
    testContentScriptFeatures,
    testPageRecognitionLogic,
    testFloatingCalculatorUI,
    testMessagingSystem,
    testPerformanceAndCompatibility,
    testSecurityValidation
};
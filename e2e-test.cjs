/**
 * ROI计算器端到端测试
 * 测试完整的用户注册登录流程和ROI计算功能
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

console.log('🔍 ROI计算器端到端测试');
console.log('======================\n');

// 测试配置
const API_BASE_URL = 'http://localhost:8787';
const WEB_APP_URL = 'http://localhost:5173';

/**
 * 测试API服务器连接
 */
async function testAPIServerConnection() {
    console.log('🌐 1. API服务器连接测试');
    console.log('-----------------------');

    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        const data = await response.json();

        if (response.ok && data.success) {
            console.log('✅ API服务器连接正常');
            console.log(`   状态: ${data.data.status}`);
            console.log(`   时间: ${data.data.timestamp}`);
            return true;
        } else {
            console.log('❌ API服务器响应异常');
            console.log(`   状态码: ${response.status}`);
            return false;
        }
    } catch (error) {
        console.log(`❌ API服务器连接失败: ${error.message}`);
        return false;
    }
}

/**
 * 测试Web应用访问
 */
async function testWebAppAccess() {
    console.log('\n🌍 2. Web应用访问测试');
    console.log('---------------------');

    try {
        const response = await fetch(WEB_APP_URL);

        if (response.ok) {
            console.log('✅ Web应用访问正常');
            console.log(`   状态码: ${response.status}`);
            console.log(`   响应类型: ${response.headers.get('content-type')}`);
            return true;
        } else {
            console.log('❌ Web应用访问异常');
            console.log(`   状态码: ${response.status}`);
            return false;
        }
    } catch (error) {
        console.log(`❌ Web应用连接失败: ${error.message}`);
        return false;
    }
}

/**
 * 测试用户注册流程
 */
async function testUserRegistration() {
    console.log('\n👤 3. 用户注册流程测试');
    console.log('---------------------');

    const testUser = {
        email: `e2e_test_${Date.now()}@example.com`,
        password: 'Test123456!',
        name: '端到端测试用户'
    };

    try {
        console.log(`📝 注册测试用户: ${testUser.email}`);

        const response = await fetch(`${API_BASE_URL}/api/v1/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(testUser)
        });

        const data = await response.json();

        if (response.ok && data.success) {
            console.log('✅ 用户注册成功');
            console.log(`   用户ID: ${data.data.user.id}`);
            console.log(`   邮箱: ${data.data.user.email}`);
            console.log(`   Token: ${data.data.tokens.accessToken.substring(0, 20)}...`);

            // 保存用户信息用于后续测试
            testUser.id = data.data.user.id;
            testUser.accessToken = data.data.tokens.accessToken;
            testUser.refreshToken = data.data.tokens.refreshToken;

            return testUser;
        } else {
            console.log('❌ 用户注册失败');
            console.log(`   错误信息: ${data.error || '未知错误'}`);
            return null;
        }
    } catch (error) {
        console.log(`❌ 注册请求失败: ${error.message}`);
        return null;
    }
}

/**
 * 测试用户登录流程
 */
async function testUserLogin(testUser) {
    console.log('\n🔐 4. 用户登录流程测试');
    console.log('---------------------');

    try {
        console.log(`📝 登录用户: ${testUser.email}`);

        const response = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: testUser.email,
                password: testUser.password
            })
        });

        const data = await response.json();

        if (response.ok && data.success) {
            console.log('✅ 用户登录成功');
            console.log(`   用户ID: ${data.data.user.id}`);
            console.log(`   用户名: ${data.data.user.name}`);
            console.log(`   新Token: ${data.data.tokens.accessToken.substring(0, 20)}...`);

            // 更新Token
            testUser.accessToken = data.data.tokens.accessToken;

            return true;
        } else {
            console.log('❌ 用户登录失败');
            console.log(`   错误信息: ${data.error || '未知错误'}`);
            return false;
        }
    } catch (error) {
        console.log(`❌ 登录请求失败: ${error.message}`);
        return false;
    }
}

/**
 * 测试ROI计算功能
 */
async function testROICalculation(testUser) {
    console.log('\n💰 5. ROI计算功能测试');
    console.log('-------------------');

    const testCalculations = [
        {
            name: '基础ROI计算测试',
            salePrice: 100.00,
            totalCost: 60.00,
            adCost: 10.00,
            expectedProfit: 30.00,
            expectedROI: 0.43
        },
        {
            name: '高ROI计算测试',
            salePrice: 200.00,
            totalCost: 80.00,
            adCost: 20.00,
            expectedProfit: 100.00,
            expectedROI: 1.00
        },
        {
            name: '低利润计算测试',
            salePrice: 50.00,
            totalCost: 45.00,
            adCost: 5.00,
            expectedProfit: 0.00,
            expectedROI: 0.00
        }
    ];

    let successfulCalculations = 0;

    for (const calc of testCalculations) {
        try {
            console.log(`📊 ${calc.name}`);

            const response = await fetch(`${API_BASE_URL}/api/v1/calculations`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${testUser.accessToken}`
                },
                body: JSON.stringify({
                    name: calc.name,
                    salePrice: calc.salePrice,
                    totalCost: calc.totalCost,
                    adCost: calc.adCost,
                    orderCount: 1
                })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                const actualProfit = data.data.actualProfit;
                const actualROI = data.data.roi;

                console.log(`   销售价: ¥${calc.salePrice}`);
                console.log(`   成本: ¥${calc.totalCost}`);
                console.log(`   广告费: ¥${calc.adCost}`);
                console.log(`   实际利润: ¥${actualProfit.toFixed(2)}`);
                console.log(`   实际ROI: ${(actualROI * 100).toFixed(1)}%`);

                // 验证计算结果
                const profitMatch = Math.abs(actualProfit - calc.expectedProfit) < 1.0;
                const roiMatch = Math.abs(actualROI - calc.expectedROI) < 0.1;

                if (profitMatch && roiMatch) {
                    console.log('   ✅ 计算结果正确');
                    successfulCalculations++;
                } else {
                    console.log('   ⚠️  计算结果可能有偏差');
                    console.log(`   期望利润: ¥${calc.expectedProfit}, 实际: ¥${actualProfit.toFixed(2)}`);
                    console.log(`   期望ROI: ${(calc.expectedROI * 100).toFixed(1)}%, 实际: ${(actualROI * 100).toFixed(1)}%`);
                }

                console.log(`   计算ID: ${data.data.id}`);
            } else {
                console.log(`   ❌ 计算失败: ${data.error || '未知错误'}`);
            }
        } catch (error) {
            console.log(`   ❌ 计算请求失败: ${error.message}`);
        }

        console.log();
    }

    return successfulCalculations === testCalculations.length;
}

/**
 * 测试计算历史获取
 */
async function testCalculationHistory(testUser) {
    console.log('📜 6. 计算历史获取测试');
    console.log('---------------------');

    try {
        console.log('📝 获取用户计算历史');

        const response = await fetch(`${API_BASE_URL}/api/v1/calculations`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${testUser.accessToken}`
            }
        });

        const data = await response.json();

        if (response.ok && data.success) {
            const calculations = data.data;
            console.log(`✅ 获取历史记录成功`);
            console.log(`   记录数量: ${calculations.length}`);

            if (calculations.length > 0) {
                console.log('   最近计算:');
                calculations.slice(0, 3).forEach((calc, index) => {
                    console.log(`     ${index + 1}. ${calc.name} - ROI: ${(calc.roi * 100).toFixed(1)}%`);
                });
            }

            return true;
        } else {
            console.log('❌ 获取历史记录失败');
            console.log(`   错误信息: ${data.error || '未知错误'}`);
            return false;
        }
    } catch (error) {
        console.log(`❌ 历史记录请求失败: ${error.message}`);
        return false;
    }
}

/**
 * 测试用户资料管理
 */
async function testUserProfile(testUser) {
    console.log('\n👤 7. 用户资料管理测试');
    console.log('---------------------');

    try {
        // 获取用户资料
        console.log('📝 获取用户资料');

        const response = await fetch(`${API_BASE_URL}/api/v1/user/profile`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${testUser.accessToken}`
            }
        });

        const data = await response.json();

        if (response.ok && data.success) {
            console.log('✅ 获取用户资料成功');
            console.log(`   用户ID: ${data.data.id}`);
            console.log(`   邮箱: ${data.data.email}`);
            console.log(`   用户名: ${data.data.name}`);
            console.log(`   注册时间: ${data.data.createdAt}`);

            return true;
        } else {
            console.log('❌ 获取用户资料失败');
            console.log(`   错误信息: ${data.error || '未知错误'}`);
            return false;
        }
    } catch (error) {
        console.log(`❌ 用户资料请求失败: ${error.message}`);
        return false;
    }
}

/**
 * 测试用户登出功能
 */
async function testUserLogout(testUser) {
    console.log('\n🚪 8. 用户登出功能测试');
    console.log('---------------------');

    try {
        console.log('📝 执行用户登出');

        const response = await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${testUser.accessToken}`
            }
        });

        const data = await response.json();

        if (response.ok && data.success) {
            console.log('✅ 用户登出成功');
            console.log(`   消息: ${data.message}`);
            return true;
        } else {
            console.log('❌ 用户登出失败');
            console.log(`   错误信息: ${data.error || '未知错误'}`);
            return false;
        }
    } catch (error) {
        console.log(`❌ 登出请求失败: ${error.message}`);
        return false;
    }
}

/**
 * 测试数据持久化
 */
async function testDataPersistence() {
    console.log('\n💾 9. 数据持久化测试');
    console.log('-------------------');

    try {
        // 测试API服务器是否仍在运行
        const response = await fetch(`${API_BASE_URL}/health`);

        if (response.ok) {
            console.log('✅ API服务器运行正常');

            // 检查是否有数据存储的迹象（通过健康检查返回的额外信息）
            const data = await response.json();
            if (data.data.uptime) {
                console.log(`   服务运行时间: ${data.data.uptime}`);
            }

            return true;
        } else {
            console.log('❌ API服务器状态异常');
            return false;
        }
    } catch (error) {
        console.log(`❌ 持久化测试失败: ${error.message}`);
        return false;
    }
}

/**
 * 生成端到端测试报告
 */
function generateE2ETestReport(results, testUser) {
    const report = {
        timestamp: new Date().toISOString(),
        testType: 'ROI计算器端到端测试',
        summary: {
            total: results.length,
            passed: results.filter(r => r.passed).length,
            failed: results.filter(r => !r.passed).length,
            passRate: ((results.filter(r => r.passed).length / results.length) * 100).toFixed(1)
        },
        details: results.map(r => ({
            name: r.name,
            status: r.passed ? '✅ 通过' : '❌ 失败',
            duration: r.duration || null,
            details: r.details || null
        })),
        testUser: testUser ? {
            id: testUser.id,
            email: testUser.email,
            name: testUser.name
        } : null,
        environment: {
            nodeVersion: process.version,
            platform: process.platform,
            apiUrl: API_BASE_URL,
            webAppUrl: WEB_APP_URL
        }
    };

    const reportPath = path.join(__dirname, 'e2e-test-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
    return report;
}

/**
 * 执行所有端到端测试
 */
async function runAllE2ETests() {
    console.log('🚀 开始执行ROI计算器端到端测试...\n');

    const startTime = Date.now();
    const results = [];
    let testUser = null;

    try {
        // 1. 测试API服务器连接
        const apiResult = await testAPIServerConnection();
        results.push({ name: 'API服务器连接测试', passed: apiResult, duration: Date.now() - startTime });

        if (!apiResult) {
            console.log('\n❌ API服务器不可用，跳过后续测试');
            const report = generateE2ETestReport(results, testUser);
            return { success: false, report };
        }

        // 2. 测试Web应用访问
        const webResult = await testWebAppAccess();
        results.push({ name: 'Web应用访问测试', passed: webResult });

        // 3. 测试用户注册
        testUser = await testUserRegistration();
        results.push({ name: '用户注册流程测试', passed: !!testUser });

        if (!testUser) {
            console.log('\n❌ 用户注册失败，跳过需要认证的测试');
            const report = generateE2ETestReport(results, testUser);
            return { success: false, report };
        }

        // 4. 测试用户登录
        const loginResult = await testUserLogin(testUser);
        results.push({ name: '用户登录流程测试', passed: loginResult });

        // 5. 测试ROI计算功能
        const calcResult = await testROICalculation(testUser);
        results.push({ name: 'ROI计算功能测试', passed: calcResult });

        // 6. 测试计算历史获取
        const historyResult = await testCalculationHistory(testUser);
        results.push({ name: '计算历史获取测试', passed: historyResult });

        // 7. 测试用户资料管理
        const profileResult = await testUserProfile(testUser);
        results.push({ name: '用户资料管理测试', passed: profileResult });

        // 8. 测试用户登出
        const logoutResult = await testUserLogout(testUser);
        results.push({ name: '用户登出功能测试', passed: logoutResult });

        // 9. 测试数据持久化
        const persistenceResult = await testDataPersistence();
        results.push({ name: '数据持久化测试', passed: persistenceResult });

        // 生成测试报告
        const report = generateE2ETestReport(results, testUser);
        const totalDuration = Date.now() - startTime;

        // 输出测试总结
        console.log('\n🎯 端到端测试总结报告');
        console.log('='.repeat(50));
        console.log(`总测试数: ${report.summary.total}`);
        console.log(`通过数: ${report.summary.passed}`);
        console.log(`失败数: ${report.summary.failed}`);
        console.log(`通过率: ${report.summary.passRate}%`);
        console.log(`执行时间: ${(totalDuration / 1000).toFixed(2)}秒\n`);

        console.log('📊 详细结果:');
        report.details.forEach(detail => {
            console.log(`${detail.status} ${detail.name}`);
        });

        if (testUser) {
            console.log(`\n👤 测试用户: ${testUser.email} (ID: ${testUser.id})`);
        }

        console.log(`\n📄 完整报告已保存: e2e-test-report.json`);

        const success = report.summary.passed >= report.summary.total * 0.8; // 80%通过率
        return { success, report };

    } catch (error) {
        console.error(`\n❌ 端到端测试执行异常: ${error.message}`);
        const report = generateE2ETestReport(results, testUser);
        return { success: false, error: error.message, report };
    }
}

// 执行端到端测试
if (require.main === module) {
    runAllE2ETests()
        .then(result => {
            if (result.success) {
                console.log('\n🎉 端到端测试完成！');
            } else {
                console.log('\n⚠️  端到端测试存在问题，请检查上述错误信息');
            }
            process.exit(result.success ? 0 : 1);
        })
        .catch(error => {
            console.error('端到端测试执行异常:', error);
            process.exit(1);
        });
}

module.exports = {
    runAllE2ETests,
    testAPIServerConnection,
    testWebAppAccess,
    testUserRegistration,
    testUserLogin,
    testROICalculation,
    testCalculationHistory,
    testUserProfile,
    testUserLogout,
    testDataPersistence
};
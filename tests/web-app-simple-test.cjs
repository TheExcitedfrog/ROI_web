/**
 * 简化的Web应用测试脚本
 * 使用curl和简单的HTTP请求测试前端功能
 */

const https = require('https');
const http = require('http');
const { execSync } = require('child_process');

const TEST_CONFIG = {
    webAppUrl: 'http://localhost:5173',
    apiUrl: 'http://localhost:8787'
};

class SimpleWebAppTester {
    constructor() {
        this.testResults = [];
    }

    async makeRequest(url) {
        return new Promise((resolve, reject) => {
            const protocol = url.startsWith('https') ? https : http;
            const request = protocol.get(url, (response) => {
                let data = '';
                response.on('data', chunk => data += chunk);
                response.on('end', () => {
                    resolve({
                        statusCode: response.statusCode,
                        headers: response.headers,
                        data: data
                    });
                });
            });

            request.on('error', reject);
            request.setTimeout(10000, () => {
                request.destroy();
                reject(new Error('请求超时'));
            });
        });
    }

    async testHomePage() {
        console.log('\n🏠 测试首页访问...');
        const startTime = Date.now();

        try {
            const response = await this.makeRequest(TEST_CONFIG.webAppUrl);

            if (response.statusCode === 200) {
                console.log('✅ 首页访问正常');

                // 检查页面内容
                if (response.data.includes('<html>') && response.data.includes('<div id="root">')) {
                    console.log('✅ 首页HTML结构正确');

                    this.testResults.push({
                        testCase: 'WEB-首页',
                        status: 'PASS',
                        duration: Date.now() - startTime,
                        details: '首页加载正常，HTML结构正确'
                    });
                } else {
                    throw new Error('首页HTML结构不正确');
                }
            } else {
                throw new Error(`首页返回状态码: ${response.statusCode}`);
            }

        } catch (error) {
            console.error('❌ 首页测试失败:', error.message);
            this.testResults.push({
                testCase: 'WEB-首页',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async testRegisterPage() {
        console.log('\n📝 测试注册页面访问...');
        const startTime = Date.now();

        try {
            const response = await this.makeRequest(`${TEST_CONFIG.webAppUrl}/register`);

            if (response.statusCode === 200) {
                console.log('✅ 注册页面访问正常');

                // 检查页面内容
                if (response.data.includes('创建新账户') || response.data.includes('注册')) {
                    console.log('✅ 注册页面内容正确');

                    this.testResults.push({
                        testCase: 'WEB-注册页',
                        status: 'PASS',
                        duration: Date.now() - startTime,
                        details: '注册页面加载正常'
                    });
                } else {
                    throw new Error('注册页面内容不正确');
                }
            } else {
                throw new Error(`注册页面返回状态码: ${response.statusCode}`);
            }

        } catch (error) {
            console.error('❌ 注册页面测试失败:', error.message);
            this.testResults.push({
                testCase: 'WEB-注册页',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async testLoginPage() {
        console.log('\n🔐 测试登录页面访问...');
        const startTime = Date.now();

        try {
            const response = await this.makeRequest(`${TEST_CONFIG.webAppUrl}/login`);

            if (response.statusCode === 200) {
                console.log('✅ 登录页面访问正常');

                // 检查页面内容
                if (response.data.includes('登录您的账户') || response.data.includes('登录')) {
                    console.log('✅ 登录页面内容正确');

                    this.testResults.push({
                        testCase: 'WEB-登录页',
                        status: 'PASS',
                        duration: Date.now() - startTime,
                        details: '登录页面加载正常'
                    });
                } else {
                    throw new Error('登录页面内容不正确');
                }
            } else {
                throw new Error(`登录页面返回状态码: ${response.statusCode}`);
            }

        } catch (error) {
            console.error('❌ 登录页面测试失败:', error.message);
            this.testResults.push({
                testCase: 'WEB-登录页',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async testCalculatorPage() {
        console.log('\n💰 测试计算器页面访问...');
        const startTime = Date.now();

        try {
            const response = await this.makeRequest(`${TEST_CONFIG.webAppUrl}/calculator`);

            if (response.statusCode === 200) {
                console.log('✅ 计算器页面访问正常');

                // 检查页面内容
                if (response.data.includes('ROI 计算器') || response.data.includes('计算器')) {
                    console.log('✅ 计算器页面内容正确');

                    this.testResults.push({
                        testCase: 'WEB-计算器页',
                        status: 'PASS',
                        duration: Date.now() - startTime,
                        details: '计算器页面加载正常'
                    });
                } else {
                    throw new Error('计算器页面内容不正确');
                }
            } else {
                throw new Error(`计算器页面返回状态码: ${response.statusCode}`);
            }

        } catch (error) {
            console.error('❌ 计算器页面测试失败:', error.message);
            this.testResults.push({
                testCase: 'WEB-计算器页',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async testStaticAssets() {
        console.log('\n📦 测试静态资源加载...');
        const startTime = Date.now();

        try {
            // 测试CSS文件
            const cssResponse = await this.makeRequest(`${TEST_CONFIG.webAppUrl}/src/index.css`);
            if (cssResponse.statusCode === 200) {
                console.log('✅ CSS文件加载正常');
            } else {
                throw new Error(`CSS文件返回状态码: ${cssResponse.statusCode}`);
            }

            // 测试JS文件
            const jsResponse = await this.makeRequest(`${TEST_CONFIG.webAppUrl}/src/main.jsx`);
            if (jsResponse.statusCode === 200) {
                console.log('✅ JS文件加载正常');
            } else {
                throw new Error(`JS文件返回状态码: ${jsResponse.statusCode}`);
            }

            this.testResults.push({
                testCase: 'WEB-静态资源',
                status: 'PASS',
                duration: Date.now() - startTime,
                details: '静态资源加载正常'
            });

        } catch (error) {
            console.error('❌ 静态资源测试失败:', error.message);
            this.testResults.push({
                testCase: 'WEB-静态资源',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async testAPIConnectivity() {
        console.log('\n🌐 测试前端API连接...');
        const startTime = Date.now();

        try {
            // 测试前端是否能连接到API
            const apiResponse = await this.makeRequest(`${TEST_CONFIG.apiUrl}/health`);
            if (apiResponse.statusCode === 200) {
                console.log('✅ 前端可连接到API服务器');

                this.testResults.push({
                    testCase: 'WEB-API连接',
                    status: 'PASS',
                    duration: Date.now() - startTime,
                    details: '前端与API服务器连接正常'
                });
            } else {
                throw new Error(`API服务器返回状态码: ${apiResponse.statusCode}`);
            }

        } catch (error) {
            console.error('❌ API连接测试失败:', error.message);
            this.testResults.push({
                testCase: 'WEB-API连接',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async testPageLoadPerformance() {
        console.log('\n⚡ 测试页面加载性能...');
        const startTime = Date.now();

        try {
            // 使用curl测试页面加载时间
            const curlCommand = `curl -w "%{time_total}" -o /dev/null -s "${TEST_CONFIG.webAppUrl}"`;
            const loadTime = execSync(curlCommand, { encoding: 'utf8' }).trim();

            const loadTimeMs = parseFloat(loadTime) * 1000;
            console.log(`📊 首页加载时间: ${loadTimeMs.toFixed(0)}ms`);

            if (loadTimeMs < 3000) { // 3秒以内
                this.testResults.push({
                    testCase: 'WEB-性能',
                    status: 'PASS',
                    duration: Date.now() - startTime,
                    details: `页面加载时间 ${loadTimeMs.toFixed(0)}ms (符合要求)`
                });
            } else {
                throw new Error(`页面加载时间过慢: ${loadTimeMs.toFixed(0)}ms`);
            }

        } catch (error) {
            console.error('❌ 性能测试失败:', error.message);
            this.testResults.push({
                testCase: 'WEB-性能',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async runAllTests() {
        try {
            console.log('🎯 开始Web应用简化测试...');
            console.log('测试环境:');
            console.log(`- Web应用: ${TEST_CONFIG.webAppUrl}`);
            console.log(`- API服务: ${TEST_CONFIG.apiUrl}`);

            // 执行测试用例
            await this.testHomePage();
            await this.testRegisterPage();
            await this.testLoginPage();
            await this.testCalculatorPage();
            await this.testStaticAssets();
            await this.testAPIConnectivity();
            await this.testPageLoadPerformance();

            // 输出测试摘要
            console.log('\n📊 Web应用测试摘要:');
            console.log('=====================');

            this.testResults.forEach(result => {
                const status = result.status === 'PASS' ? '✅' : '❌';
                console.log(`${status} ${result.testCase}: ${result.details} (${result.duration}ms)`);
            });

            const passCount = this.testResults.filter(r => r.status === 'PASS').length;
            const totalCount = this.testResults.length;
            console.log(`\n🎯 通过率: ${passCount}/${totalCount} (${((passCount/totalCount)*100).toFixed(1)}%)`);

            // 保存测试结果
            const fs = require('fs');
            fs.writeFileSync(
                '/Users/pkh/Desktop/project/ROI_web/test-results-web.json',
                JSON.stringify({
                    timestamp: new Date().toISOString(),
                    environment: TEST_CONFIG,
                    results: this.testResults,
                    summary: {
                        total: totalCount,
                        passed: passCount,
                        failed: totalCount - passCount,
                        passRate: ((passCount/totalCount)*100).toFixed(1) + '%'
                    }
                }, null, 2)
            );

            console.log('✅ 测试结果已保存到 test-results-web.json');

            // 更新主测试结果文档
            this.updateMainTestResults();

        } catch (error) {
            console.error('❌ 测试执行失败:', error.message);
        }
    }

    updateMainTestResults() {
        const fs = require('fs');
        try {
            const mainResultsPath = '/Users/pkh/Desktop/project/ROI_web/TEST_RESULTS.md';
            let content = fs.readFileSync(mainResultsPath, 'utf8');

            // 更新测试结果汇总
            const newResults = this.testResults.map(result => {
                const status = result.status === 'PASS' ? '✅ 通过' : '❌ 失败';
                return `| ${result.testCase} | ${status} | ${new Date().toLocaleString()} | ${result.details} |`;
            }).join('\n');

            // 添加新的测试结果到文档末尾
            const newSection = `
## Web应用简化测试结果

${newResults}

**Web应用测试完成时间**: ${new Date().toLocaleString()}

`;

            content += newSection;
            fs.writeFileSync(mainResultsPath, content);
            console.log('✅ 已更新主测试结果文档');

        } catch (error) {
            console.error('❌ 更新测试结果文档失败:', error.message);
        }
    }
}

// 运行测试
if (require.main === module) {
    const tester = new SimpleWebAppTester();
    tester.runAllTests().catch(console.error);
}

module.exports = SimpleWebAppTester;
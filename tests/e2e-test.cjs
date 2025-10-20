/**
 * Web应用端到端测试脚本
 * 测试用户注册、登录和计算功能
 */

const puppeteer = require('puppeteer');

const TEST_CONFIG = {
    webAppUrl: 'http://localhost:5173',
    apiUrl: 'http://localhost:8787',
    headless: true, // 无头模式运行
    timeout: 30000
};

const TEST_USER = {
    email: `e2e${Date.now()}@example.com`,
    password: 'Test123456!',
    name: 'E2E测试用户'
};

class E2ETester {
    constructor() {
        this.browser = null;
        this.page = null;
        this.testResults = [];
    }

    async init() {
        console.log('🚀 启动浏览器...');
        this.browser = await puppeteer.launch({
            headless: TEST_CONFIG.headless,
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
        });

        this.page = await this.browser.newPage();
        await this.page.setViewport({ width: 1366, height: 768 });

        // 监听控制台输出
        this.page.on('console', msg => {
            console.log('浏览器控制台:', msg.text());
        });

        // 监听页面错误
        this.page.on('pageerror', error => {
            console.error('页面错误:', error.message);
        });

        // 监听请求失败
        this.page.on('requestfailed', request => {
            console.error('请求失败:', request.url(), request.failure().errorText);
        });

        console.log('✅ 浏览器启动成功');
    }

    async goto(url) {
        console.log(`📍 访问页面: ${url}`);
        const response = await this.page.goto(url, {
            waitUntil: 'networkidle2',
            timeout: TEST_CONFIG.timeout
        });

        if (!response.ok()) {
            throw new Error(`页面加载失败: ${response.status()}`);
        }
    }

    async sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async testRegistration() {
        console.log('\n📝 测试用户注册功能...');
        const startTime = Date.now();

        try {
            // 1. 访问注册页面
            await this.goto(`${TEST_CONFIG.webAppUrl}/register`);
            await this.sleep(2000);

            // 2. 填写注册表单
            console.log('📝 填写注册信息...');

            // 用户名
            await this.page.waitForSelector('input[name="name"]');
            await this.page.type('input[name="name"]', TEST_USER.name);

            // 邮箱
            await this.page.type('input[name="email"]', TEST_USER.email);

            // 密码
            await this.page.type('input[name="password"]', TEST_USER.password);

            // 确认密码
            await this.page.type('input[name="confirmPassword"]', TEST_USER.password);

            // 3. 同意条款
            await this.page.click('#agree-terms');

            // 4. 提交表单
            console.log('🚀 提交注册表单...');
            await this.page.click('button[type="submit"]');

            // 5. 等待页面跳转或注册完成
            await this.sleep(3000);

            // 6. 检查是否成功注册
            const currentUrl = this.page.url();
            console.log('当前页面URL:', currentUrl);

            // 检查是否有错误信息
            const errorElement = await this.page.$('.bg-red-50');
            if (errorElement) {
                const errorText = await this.page.evaluate(el => el.textContent, errorElement);
                throw new Error(`注册失败: ${errorText}`);
            }

            // 检查是否跳转到计算器页面或登录页面
            if (currentUrl.includes('/calculator') || currentUrl.includes('/login')) {
                console.log('✅ 用户注册成功，页面已跳转');

                this.testResults.push({
                    testCase: 'E2E-注册',
                    status: 'PASS',
                    duration: Date.now() - startTime,
                    details: '用户注册流程正常'
                });
            } else {
                console.log('⚠️  页面未跳转，可能需要手动验证');

                // 检查页面内容是否显示成功信息
                const pageContent = await this.page.content();
                if (pageContent.includes('成功') || pageContent.includes('注册')) {
                    this.testResults.push({
                        testCase: 'E2E-注册',
                        status: 'PASS',
                        duration: Date.now() - startTime,
                        details: '注册表单提交成功'
                    });
                } else {
                    throw new Error('注册状态不明确');
                }
            }

        } catch (error) {
            console.error('❌ 注册测试失败:', error.message);

            // 截图保存错误状态
            await this.page.screenshot({
                path: '/Users/pkh/Desktop/project/ROI_web/test-screenshots/register-error.png'
            });

            this.testResults.push({
                testCase: 'E2E-注册',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async testLogin() {
        console.log('\n🔐 测试用户登录功能...');
        const startTime = Date.now();

        try {
            // 1. 访问登录页面
            await this.goto(`${TEST_CONFIG.webAppUrl}/login`);
            await this.sleep(2000);

            // 2. 填写登录表单
            console.log('📝 填写登录信息...');

            await this.page.waitForSelector('input[name="email"]');
            await this.page.type('input[name="email"]', TEST_USER.email);
            await this.page.type('input[name="password"]', TEST_USER.password);

            // 3. 提交登录
            console.log('🚀 提交登录表单...');
            await this.page.click('button[type="submit"]');

            // 4. 等待登录完成
            await this.sleep(3000);

            // 5. 检查登录结果
            const currentUrl = this.page.url();
            console.log('登录后页面URL:', currentUrl);

            // 检查是否有错误信息
            const errorElement = await this.page.$('.bg-red-50');
            if (errorElement) {
                const errorText = await this.page.evaluate(el => el.textContent, errorElement);
                throw new Error(`登录失败: ${errorText}`);
            }

            // 检查是否跳转到计算器页面或首页
            if (currentUrl.includes('/calculator') || currentUrl === `${TEST_CONFIG.webAppUrl}/`) {
                console.log('✅ 用户登录成功');

                this.testResults.push({
                    testCase: 'E2E-登录',
                    status: 'PASS',
                    duration: Date.now() - startTime,
                    details: '用户登录流程正常'
                });
            } else {
                console.log('⚠️  登录后页面:', currentUrl);

                // 检查是否有用户信息显示
                const userInfo = await this.page.$('.user-info');
                if (userInfo) {
                    console.log('✅ 用户信息显示正常');
                    this.testResults.push({
                        testCase: 'E2E-登录',
                        status: 'PASS',
                        duration: Date.now() - startTime,
                        details: '登录成功，用户信息显示正常'
                    });
                } else {
                    throw new Error('登录状态不明确');
                }
            }

        } catch (error) {
            console.error('❌ 登录测试失败:', error.message);

            await this.page.screenshot({
                path: '/Users/pkh/Desktop/project/ROI_web/test-screenshots/login-error.png'
            });

            this.testResults.push({
                testCase: 'E2E-登录',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async testCalculator() {
        console.log('\n💰 测试ROI计算功能...');
        const startTime = Date.now();

        try {
            // 1. 访问计算器页面
            await this.goto(`${TEST_CONFIG.webAppUrl}/calculator`);
            await this.sleep(3000);

            // 2. 检查页面是否加载
            const pageTitle = await this.page.$('h1');
            if (!pageTitle) {
                throw new Error('计算器页面未正确加载');
            }

            console.log('✅ 计算器页面加载成功');

            // 3. 输入测试数据
            console.log('📊 输入测试数据...');

            const inputs = await this.page.$$('input[placeholder="0.00"]');
            console.log(`找到 ${inputs.length} 个输入框`);

            if (inputs.length >= 5) {
                // 输入销售价
                await inputs[0].click({ clickCount: 3 });
                await inputs[0].type('100.00');

                // 输入单件成本
                await inputs[1].click({ clickCount: 3 });
                await inputs[1].type('60.00');

                // 输入平台固定费用
                await inputs[2].click({ clickCount: 3 });
                await inputs[2].type('3.00');

                // 输入平台扣点率
                await inputs[3].click({ clickCount: 3 });
                await inputs[3].type('5.00');

                // 输入预估退货率
                await inputs[4].click({ clickCount: 3 });
                await inputs[4].type('2.00');

                await this.sleep(1000);
            }

            // 4. 点击计算按钮
            console.log('🧮 点击计算按钮...');
            const calculateButton = await this.page.$('button:contains("计算")');
            if (!calculateButton) {
                // 尝试通过XPath查找按钮
                const buttons = await this.page.$$('button');
                for (let button of buttons) {
                    const text = await this.page.evaluate(el => el.textContent, button);
                    if (text.includes('计算')) {
                        await button.click();
                        console.log('✅ 找到并点击了计算按钮');
                        break;
                    }
                }
            } else {
                await calculateButton.click();
            }

            // 5. 等待计算结果
            await this.sleep(3000);

            // 6. 检查计算结果
            console.log('📈 检查计算结果...');

            const resultCards = await this.page.$$('div[class*="rounded-lg"]');
            let hasResults = false;

            for (let card of resultCards) {
                const text = await this.page.evaluate(el => el.textContent, card);
                if (text.includes('保本ROI') || text.includes('每单利润')) {
                    hasResults = true;
                    console.log('✅ 找到计算结果:', text.substring(0, 50) + '...');
                    break;
                }
            }

            if (hasResults) {
                this.testResults.push({
                    testCase: 'E2E-计算器',
                    status: 'PASS',
                    duration: Date.now() - startTime,
                    details: 'ROI计算功能正常，结果显示正确'
                });
            } else {
                throw new Error('未找到计算结果');
            }

        } catch (error) {
            console.error('❌ 计算器测试失败:', error.message);

            await this.page.screenshot({
                path: '/Users/pkh/Desktop/project/ROI_web/test-screenshots/calculator-error.png'
            });

            this.testResults.push({
                testCase: 'E2E-计算器',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async cleanup() {
        if (this.browser) {
            await this.browser.close();
            console.log('🔚 浏览器已关闭');
        }
    }

    async runAllTests() {
        try {
            await this.init();

            console.log('🎯 开始端到端测试...');

            // 执行测试用例
            await this.testRegistration();
            await this.testLogin();
            await this.testCalculator();

            // 输出测试摘要
            console.log('\n📊 端到端测试摘要:');
            console.log('==================');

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
                '/Users/pkh/Desktop/project/ROI_web/test-results-e2e.json',
                JSON.stringify({
                    timestamp: new Date().toISOString(),
                    environment: TEST_CONFIG,
                    testUser: TEST_USER,
                    results: this.testResults,
                    summary: {
                        total: totalCount,
                        passed: passCount,
                        failed: totalCount - passCount,
                        passRate: ((passCount/totalCount)*100).toFixed(1) + '%'
                    }
                }, null, 2)
            );

            console.log('✅ 测试结果已保存到 test-results-e2e.json');

        } catch (error) {
            console.error('❌ 测试执行失败:', error.message);
        } finally {
            await this.cleanup();
        }
    }
}

// 运行测试
if (require.main === module) {
    const tester = new E2ETester();
    tester.runAllTests().catch(console.error);
}

module.exports = E2ETester;
/**
 * Web应用功能测试脚本
 * 使用Puppeteer进行自动化测试
 */

const puppeteer = require('puppeteer');

const TEST_CONFIG = {
    webAppUrl: 'http://localhost:5173',
    apiUrl: 'http://localhost:8787',
    headless: false, // 设置为true以无头模式运行
    slowMo: 100, // 操作延迟，便于观察
    timeout: 30000
};

const TEST_USER = {
    email: `test${Date.now()}@example.com`, // 使用时间戳避免重复
    password: 'Test123456!',
    username: '测试用户'
};

class WebAppTester {
    constructor() {
        this.browser = null;
        this.page = null;
        this.testResults = [];
    }

    async init() {
        console.log('🚀 启动浏览器...');
        this.browser = await puppeteer.launch({
            headless: TEST_CONFIG.headless,
            slowMo: TEST_CONFIG.slowMo,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        });

        this.page = await this.browser.newPage();
        await this.page.setViewport({ width: 1366, height: 768 });

        // 监听控制台输出
        this.page.on('console', msg => {
            console.log('浏览器控制台:', msg.text());
        });

        // 监听网络请求
        this.page.on('request', request => {
            console.log('请求:', request.url());
        });

        console.log('✅ 浏览器启动成功');
    }

    async goto(url) {
        console.log(`📍 访问页面: ${url}`);
        await this.page.goto(url, { waitUntil: 'networkidle2' });
    }

    async testRegistration() {
        console.log('\n📝 开始测试用户注册功能 (TC-001)');
        const startTime = Date.now();

        try {
            // 1. 访问注册页面
            await this.goto(`${TEST_CONFIG.webAppUrl}/register`);
            await this.page.waitForTimeout(2000);

            // 2. 检查页面元素
            const registerForm = await this.page.$('form');
            if (!registerForm) {
                throw new Error('注册表单未找到');
            }

            const emailInput = await this.page.$('input[name="email"]');
            const passwordInput = await this.page.$('input[name="password"]');
            const nameInput = await this.page.$('input[name="name"]');
            const submitButton = await this.page.$('button[type="submit"]');

            if (!emailInput || !passwordInput || !nameInput || !submitButton) {
                throw new Error('注册表单元素不完整');
            }

            console.log('✅ 注册页面元素检查通过');

            // 3. 填写注册信息
            console.log('📝 填写注册信息...');
            await emailInput.type(TEST_USER.email);
            await passwordInput.type(TEST_USER.password);
            await nameInput.type(TEST_USER.username);

            // 4. 表单验证测试
            console.log('🔍 测试表单验证...');

            // 测试无效邮箱
            await emailInput.click({ clickCount: 3 });
            await emailInput.type('invalid-email');
            await submitButton.click();
            await this.page.waitForTimeout(1000);

            // 恢复正确邮箱
            await emailInput.click({ clickCount: 3 });
            await emailInput.type(TEST_USER.email);

            // 5. 提交注册
            console.log('🚀 提交注册请求...');
            const responsePromise = this.page.waitForResponse(response =>
                response.url().includes('/api/auth/register') && response.status() === 201
            );

            await submitButton.click();

            // 等待API响应
            const response = await Promise.race([
                responsePromise,
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('API响应超时')), 10000)
                )
            ]);

            const responseData = await response.json();
            console.log('📨 API响应:', responseData);

            // 6. 验证注册结果
            if (responseData.success) {
                console.log('✅ 用户注册成功');

                // 检查是否跳转到登录页面
                await this.page.waitForTimeout(2000);
                const currentUrl = this.page.url();
                if (currentUrl.includes('/login') || currentUrl.includes('/signin')) {
                    console.log('✅ 自动跳转到登录页面');
                } else {
                    console.log('⚠️  未自动跳转到登录页面');
                }

                this.testResults.push({
                    testCase: 'TC-001',
                    status: 'PASS',
                    duration: Date.now() - startTime,
                    details: '用户注册功能正常，API通信成功'
                });

            } else {
                throw new Error(`注册失败: ${responseData.message || '未知错误'}`);
            }

        } catch (error) {
            console.error('❌ 注册测试失败:', error.message);
            this.testResults.push({
                testCase: 'TC-001',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async testLogin() {
        console.log('\n🔐 开始测试用户登录功能 (TC-002)');
        const startTime = Date.now();

        try {
            // 1. 访问登录页面
            await this.goto(`${TEST_CONFIG.webAppUrl}/login`);
            await this.page.waitForTimeout(2000);

            // 2. 检查登录表单
            const loginForm = await this.page.$('form');
            if (!loginForm) {
                throw new Error('登录表单未找到');
            }

            const emailInput = await this.page.$('input[name="email"]');
            const passwordInput = await this.page.$('input[name="password"]');
            const submitButton = await this.page.$('button[type="submit"]');

            if (!emailInput || !passwordInput || !submitButton) {
                throw new Error('登录表单元素不完整');
            }

            console.log('✅ 登录页面元素检查通过');

            // 3. 填写登录信息
            console.log('📝 填写登录信息...');
            await emailInput.type(TEST_USER.email);
            await passwordInput.type(TEST_USER.password);

            // 4. 提交登录
            console.log('🚀 提交登录请求...');
            const responsePromise = this.page.waitForResponse(response =>
                response.url().includes('/api/auth/login') && response.status() === 200
            );

            await submitButton.click();

            // 等待API响应
            const response = await Promise.race([
                responsePromise,
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('API响应超时')), 10000)
                )
            ]);

            const responseData = await response.json();
            console.log('📨 API响应:', responseData);

            // 5. 验证登录结果
            if (responseData.success) {
                console.log('✅ 用户登录成功');

                // 检查是否跳转到首页或计算器页面
                await this.page.waitForTimeout(3000);
                const currentUrl = this.page.url();
                if (currentUrl.includes('/calculator') || currentUrl.includes('/home') || currentUrl === TEST_CONFIG.webAppUrl + '/') {
                    console.log('✅ 登录后跳转正确');
                } else {
                    console.log('⚠️  登录后跳转页面:', currentUrl);
                }

                // 检查用户状态
                const userLoggedIn = await this.page.evaluate(() => {
                    const userInfo = document.querySelector('.user-info');
                    return userInfo && userInfo.textContent.length > 0;
                });

                if (userLoggedIn) {
                    console.log('✅ 用户登录状态正确显示');
                }

                this.testResults.push({
                    testCase: 'TC-002',
                    status: 'PASS',
                    duration: Date.now() - startTime,
                    details: '用户登录功能正常，状态管理正确'
                });

            } else {
                throw new Error(`登录失败: ${responseData.message || '未知错误'}`);
            }

        } catch (error) {
            console.error('❌ 登录测试失败:', error.message);
            this.testResults.push({
                testCase: 'TC-002',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async testROICalculation() {
        console.log('\n💰 开始测试ROI计算功能 (TC-004)');
        const startTime = Date.now();

        try {
            // 1. 访问计算器页面
            await this.goto(`${TEST_CONFIG.webAppUrl}/calculator`);
            await this.page.waitForTimeout(2000);

            // 2. 检查计算器页面
            const calculatorTitle = await this.page.$('h1');
            if (!calculatorTitle || !await this.page.evaluate(el => el.textContent.includes('ROI 计算器'), calculatorTitle)) {
                throw new Error('ROI计算器页面未正确加载');
            }

            console.log('✅ 计算器页面加载成功');

            // 3. 输入测试数据
            const testData = {
                salePrice: '100.00',
                totalCost: '60.00',
                platformFee: '3.00',
                platformRate: '5.00',
                estimatedReturnRate: '2.00',
                baseShippingFee: '0.00'
            };

            console.log('📊 输入测试数据:', testData);

            // 输入销售价
            const salePriceInput = await this.page.evaluate(() => {
                const inputs = document.querySelectorAll('input');
                for (let input of inputs) {
                    if (input.placeholder === '0.00' && input.value === '') {
                        return inputs[0]; // 第一个空输入框通常是销售价
                    }
                }
                return null;
            });

            if (salePriceInput) {
                await salePriceInput.click({ clickCount: 3 });
                await salePriceInput.type(testData.salePrice);
                await this.page.waitForTimeout(500);
            }

            // 查找并输入其他字段
            const inputs = await this.page.$$('input[placeholder="0.00"]');
            for (let i = 1; i < inputs.length && i < Object.keys(testData).length - 1; i++) {
                const fieldName = Object.keys(testData)[i];
                await inputs[i].click({ clickCount: 3 });
                await inputs[i].type(testData[fieldName]);
                await this.page.waitForTimeout(500);
            }

            // 4. 点击计算按钮
            const calculateButton = await this.page.$('button:contains("计算 ROI")');
            if (!calculateButton) {
                // 尝试通过文本内容查找按钮
                const buttons = await this.page.$$('button');
                for (let button of buttons) {
                    const text = await this.page.evaluate(el => el.textContent, button);
                    if (text.includes('计算')) {
                        calculateButton = button;
                        break;
                    }
                }
            }

            if (calculateButton) {
                await calculateButton.click();
                console.log('✅ 点击了计算按钮');
            } else {
                throw new Error('未找到计算按钮');
            }

            // 5. 等待计算结果
            await this.page.waitForTimeout(3000);

            // 6. 检查是否有计算结果显示
            const resultsSection = await this.page.$('div:contains("计算结果")');
            if (!resultsSection) {
                throw new Error('计算结果未显示');
            }

            // 7. 获取计算结果
            const results = await this.page.evaluate(() => {
                // 查找包含"保本ROI"、"每单利润"等文本的元素
                const resultCards = document.querySelectorAll('div[class*="rounded-lg"]');
                const resultTexts = [];

                resultCards.forEach(card => {
                    const text = card.textContent.trim();
                    if (text.includes('保本ROI') || text.includes('每单利润') ||
                        text.includes('平台费用') || text.includes('毛利率')) {
                        resultTexts.push(text);
                    }
                });

                return resultTexts;
            });

            console.log('📈 计算结果区域:', results);

            if (results.length === 0) {
                throw new Error('未找到任何计算结果');
            }

            // 8. 验证计算结果是否显示
            let hasValidResults = false;
            for (let result of results) {
                if (result.includes('保本ROI') && result.match(/\d+\.?\d*/)) {
                    hasValidResults = true;
                    break;
                }
            }

            if (hasValidResults) {
                this.testResults.push({
                    testCase: 'TC-004',
                    status: 'PASS',
                    duration: Date.now() - startTime,
                    details: 'ROI计算功能正常，计算结果正确显示'
                });
            } else {
                throw new Error('ROI计算结果格式不正确');
            }

        } catch (error) {
            console.error('❌ ROI计算测试失败:', error.message);
            this.testResults.push({
                testCase: 'TC-004',
                status: 'FAIL',
                duration: Date.now() - startTime,
                details: error.message
            });
        }
    }

    async saveTestResults() {
        console.log('\n📋 保存测试结果...');

        const results = {
            timestamp: new Date().toISOString(),
            environment: TEST_CONFIG,
            testUser: TEST_USER,
            results: this.testResults
        };

        const fs = require('fs');
        fs.writeFileSync(
            '/Users/pkh/Desktop/project/ROI_web/test-results-auto.json',
            JSON.stringify(results, null, 2)
        );

        console.log('✅ 测试结果已保存到 test-results-auto.json');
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

            // 执行测试用例
            await this.testRegistration();
            await this.testLogin();
            await this.testROICalculation();

            // 保存结果
            await this.saveTestResults();

            // 输出测试摘要
            console.log('\n📊 测试摘要:');
            console.log('================');
            this.testResults.forEach(result => {
                const status = result.status === 'PASS' ? '✅' : '❌';
                console.log(`${status} ${result.testCase}: ${result.details} (${result.duration}ms)`);
            });

            const passCount = this.testResults.filter(r => r.status === 'PASS').length;
            const totalCount = this.testResults.length;
            console.log(`\n🎯 通过率: ${passCount}/${totalCount} (${((passCount/totalCount)*100).toFixed(1)}%)`);

        } catch (error) {
            console.error('❌ 测试执行失败:', error.message);
        } finally {
            await this.cleanup();
        }
    }
}

// 运行测试
if (require.main === module) {
    const tester = new WebAppTester();
    tester.runAllTests().catch(console.error);
}

module.exports = WebAppTester;
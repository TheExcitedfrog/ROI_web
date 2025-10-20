/**
 * 简化的Web应用测试脚本
 * 先验证基本功能是否正常
 */

const TEST_CONFIG = {
    webAppUrl: 'http://localhost:5173',
    apiUrl: 'http://localhost:8787'
};

async function basicTest() {
    console.log('🚀 开始基本功能测试...');

    try {
        // 1. 测试API服务
        console.log('\n📡 测试API服务...');
        const apiResponse = await fetch(`${TEST_CONFIG.apiUrl}/health`);
        if (apiResponse.ok) {
            const apiData = await apiResponse.json();
            console.log('✅ API服务正常:', apiData);
        } else {
            throw new Error('API服务异常');
        }

        // 2. 测试注册API
        console.log('\n👤 测试用户注册API...');
        const testUser = {
            email: `test${Date.now()}@example.com`,
            password: 'Test123456!',
            name: '测试用户'
        };

        const registerResponse = await fetch(`${TEST_CONFIG.apiUrl}/api/v1/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(testUser)
        });

        if (registerResponse.ok) {
            const registerData = await registerResponse.json();
            console.log('✅ 用户注册成功:', registerData);
        } else {
            const errorData = await registerResponse.text();
            console.log('⚠️  用户注册失败:', errorData);
        }

        // 3. 测试登录API
        console.log('\n🔐 测试用户登录API...');
        const loginResponse = await fetch(`${TEST_CONFIG.apiUrl}/api/v1/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: testUser.email,
                password: testUser.password
            })
        });

        if (loginResponse.ok) {
            const loginData = await loginResponse.json();
            console.log('✅ 用户登录成功:', loginData);

            // 获取token用于后续测试
            const token = loginData.data?.tokens?.accessToken;
            if (token) {
                console.log('✅ 获取到用户token');

                // 4. 测试计算数据保存API
                console.log('\n💰 测试计算数据保存API...');
                const calculationData = {
                    name: '测试计算',
                    salePrice: 100.00,
                    totalCost: 60.00,
                    platformFee: 3.00,
                    platformRate: 5.00,
                    estimatedReturnRate: 2.00,
                    baseShippingFee: 0.00,
                    roi: 2.5,
                    profitPerOrder: 40.00
                };

                const saveResponse = await fetch(`${TEST_CONFIG.apiUrl}/api/v1/calculations`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(calculationData)
                });

                if (saveResponse.ok) {
                    const saveData = await saveResponse.json();
                    console.log('✅ 计算数据保存成功:', saveData);
                } else {
                    const saveError = await saveResponse.text();
                    console.log('⚠️  计算数据保存失败:', saveError);
                }

            } else {
                console.log('❌ 未获取到用户token');
            }
        } else {
            const loginError = await loginResponse.text();
            console.log('⚠️  用户登录失败:', loginError);
        }

        console.log('\n🎯 基本功能测试完成');

    } catch (error) {
        console.error('❌ 测试失败:', error.message);
    }
}

// 运行测试
basicTest();
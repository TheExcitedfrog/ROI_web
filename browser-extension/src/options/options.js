/**
 * Options Page Script
 * 处理扩展设置页面的逻辑和用户交互
 */

// 全局状态
let currentSettings = {
    autoInject: true,
    showNotifications: true,
    language: 'zh-CN',
    apiUrl: 'http://localhost:8787',
    autoCalculate: true,
    autoSave: true,
    defaultPlatformRate: 0.03,
    autoSync: false
};

let currentTab = 'general';
let isDataLoaded = false;

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    await initializeOptions();
    setupEventListeners();
    loadDataStats();
});

async function initializeOptions() {
    // 获取URL参数中的特定页面
    const urlParams = new URLSearchParams(window.location.search);
    const page = urlParams.get('page');

    if (page === 'welcome') {
        showWelcomeScreen();
        return;
    }

    // 加载当前设置
    await loadSettings();

    // 应用设置到界面
    applySettingsToUI();

    // 设置版本信息
    setVersionInfo();

    isDataLoaded = true;
}

function showWelcomeScreen() {
    // 显示欢迎界面逻辑
    const container = document.querySelector('.container');
    container.innerHTML = `
        <div class="header">
            <h1>欢迎使用ROI计算器</h1>
            <p>感谢您安装ROI计算器Chrome扩展！</p>
        </div>

        <div class="section">
            <h2>🚀 快速开始</h2>
            <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
                <h3 style="margin-bottom: 8px; color: #1e40af;">主要功能</h3>
                <ul style="margin-left: 20px; color: #1f2937;">
                    <li>在支持的电商网站自动显示ROI计算器</li>
                    <li>快速计算广告投放的投资回报率</li>
                    <li>同步计算记录到云端</li>
                    <li>支持巨量千川、抖音、淘宝等平台</li>
                </ul>
            </div>

            <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
                <h3 style="margin-bottom: 8px; color: #166534;">使用方法</h3>
                <ol style="margin-left: 20px; color: #1f2937;">
                    <li>访问支持的电商网站（如巨量千川）</li>
                    <li>页面右上角会自动出现ROI计算器</li>
                    <li>输入成本和广告费用，即可获得ROI分析</li>
                    <li>点击插件图标查看历史记录和设置</li>
                </ol>
            </div>
        </div>

        <div class="section">
            <h2>⚙️ 初始设置</h2>
            <div class="form-group">
                <label class="form-label">API服务器地址</label>
                <input type="text" class="form-control" id="welcome-api-url" value="${currentSettings.apiUrl}" placeholder="http://localhost:8787">
                <p class="form-description">用于数据同步的API服务器地址</p>
            </div>

            <div class="form-group">
                <label class="form-label">
                    <div class="checkbox-group">
                        <input type="checkbox" id="welcome-auto-inject" checked>
                        <span>自动在支持的页面注入计算器</span>
                    </div>
                </label>
            </div>
        </div>

        <div class="action-buttons">
            <button class="btn btn-secondary" onclick="skipSetup()">跳过设置</button>
            <button class="btn btn-primary" onclick="completeSetup()">完成设置</button>
        </div>
    `;
}

async function skipSetup() {
    // 保存默认设置并跳转到主设置页面
    await saveSettings();
    window.location.href = 'options.html';
}

async function completeSetup() {
    // 保存用户输入的设置
    currentSettings.apiUrl = document.getElementById('welcome-api-url').value;
    currentSettings.autoInject = document.getElementById('welcome-auto-inject').checked;

    await saveSettings();

    // 显示成功提示
    showToast('设置已完成！开始使用ROI计算器吧', 'success');

    setTimeout(() => {
        window.location.href = 'options.html';
    }, 1500);
}

function setupEventListeners() {
    // 标签页切换
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => {
            switchTab(tab.dataset.tab);
        });
    });

    // 设置变更监听
    const settingInputs = document.querySelectorAll('input[type="checkbox"], input[type="text"], input[type="number"], select');
    settingInputs.forEach(input => {
        input.addEventListener('change', () => {
            if (isDataLoaded) {
                markAsChanged();
            }
        });
    });
}

function switchTab(tabName) {
    // 更新标签按钮状态
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // 更新内容显示
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');

    currentTab = tabName;

    // 根据标签页加载特定内容
    if (tabName === 'data') {
        loadDataStats();
    }
}

async function loadSettings() {
    try {
        const result = await chrome.storage.sync.get('settings');
        if (result.settings) {
            currentSettings = { ...currentSettings, ...result.settings };
        }
    } catch (error) {
        console.error('Failed to load settings:', error);
    }
}

function applySettingsToUI() {
    // 通用设置
    document.getElementById('auto-inject').checked = currentSettings.autoInject !== false;
    document.getElementById('show-notifications').checked = currentSettings.showNotifications !== false;
    document.getElementById('language').value = currentSettings.language || 'zh-CN';
    document.getElementById('api-url').value = currentSettings.apiUrl || 'http://localhost:8787';

    // 计算设置
    document.getElementById('default-platform-rate').value = currentSettings.defaultPlatformRate || 0.03;
    document.getElementById('auto-calculate').checked = currentSettings.autoCalculate !== false;
    document.getElementById('auto-save').checked = currentSettings.autoSave !== false;

    // 数据设置
    document.getElementById('auto-sync').checked = currentSettings.autoSync || false;
}

function setVersionInfo() {
    const manifest = chrome.runtime.getManifest();
    document.getElementById('extension-version').textContent = manifest.version;
}

async function saveSettings() {
    try {
        const newSettings = {
            autoInject: document.getElementById('auto-inject').checked,
            showNotifications: document.getElementById('show-notifications').checked,
            language: document.getElementById('language').value,
            apiUrl: document.getElementById('api-url').value,
            defaultPlatformRate: parseFloat(document.getElementById('default-platform-rate').value) || 0.03,
            autoCalculate: document.getElementById('auto-calculate').checked,
            autoSave: document.getElementById('auto-save').checked,
            autoSync: document.getElementById('auto-sync').checked
        };

        await chrome.storage.sync.set({ settings: newSettings });
        currentSettings = newSettings;

        showToast('设置已保存', 'success');
        return true;
    } catch (error) {
        console.error('Failed to save settings:', error);
        showToast('保存设置失败', 'error');
        return false;
    }
}

async function resetSettings() {
    if (confirm('确定要重置所有设置吗？此操作不可恢复。')) {
        try {
            await chrome.storage.sync.remove('settings');
            currentSettings = {
                autoInject: true,
                showNotifications: true,
                language: 'zh-CN',
                apiUrl: 'http://localhost:8787',
                autoCalculate: true,
                autoSave: true,
                defaultPlatformRate: 0.03,
                autoSync: false
            };

            applySettingsToUI();
            showToast('设置已重置', 'success');
        } catch (error) {
            console.error('Failed to reset settings:', error);
            showToast('重置设置失败', 'error');
        }
    }
}

// 连接测试
async function testConnection() {
    const apiUrl = document.getElementById('api-url').value;
    const statusDiv = document.getElementById('connection-status');

    statusDiv.innerHTML = '<div class="status-indicator offline"><span class="status-dot offline"></span>测试中...</div>';

    try {
        const response = await fetch(`${apiUrl}/health`);

        if (response.ok) {
            statusDiv.innerHTML = '<div class="status-indicator online"><span class="status-dot online"></span>连接成功</div>';
            showToast('服务器连接正常', 'success');
        } else {
            throw new Error('Server returned error');
        }
    } catch (error) {
        statusDiv.innerHTML = '<div class="status-indicator offline"><span class="status-dot offline"></span>连接失败</div>';
        showToast('无法连接到服务器', 'error');
    }
}

// 数据统计
async function loadDataStats() {
    const statsBody = document.getElementById('data-stats');

    try {
        const data = await chrome.storage.local.get(null);

        let stats = {
            calculations: 0,
            history: 0,
            settings: 0,
            totalSize: 0
        };

        // 计算各类数据的统计
        if (data.calculationHistory) {
            stats.history = data.calculationHistory.length;
            stats.totalSize += JSON.stringify(data.calculationHistory).length;
        }

        if (data.calculations) {
            stats.calculations = data.calculations.length;
            stats.totalSize += JSON.stringify(data.calculations).length;
        }

        if (data.settings) {
            stats.settings = 1;
            stats.totalSize += JSON.stringify(data.settings).length;
        }

        // 更新表格
        statsBody.innerHTML = `
            <tr>
                <td>计算历史</td>
                <td>${stats.history}</td>
                <td>${formatBytes(JSON.stringify(data.calculationHistory || []).length)}</td>
                <td>
                    <button class="btn btn-secondary" onclick="viewData('calculationHistory')" style="padding: 4px 8px; font-size: 12px;">
                        查看
                    </button>
                </td>
            </tr>
            <tr>
                <td>计算记录</td>
                <td>${stats.calculations}</td>
                <td>${formatBytes(JSON.stringify(data.calculations || []).length)}</td>
                <td>
                    <button class="btn btn-secondary" onclick="viewData('calculations')" style="padding: 4px 8px; font-size: 12px;">
                        查看
                    </button>
                </td>
            </tr>
            <tr>
                <td>设置数据</td>
                <td>${stats.settings}</td>
                <td>${formatBytes(JSON.stringify(data.settings || {}).length)}</td>
                <td>
                    <button class="btn btn-secondary" onclick="viewData('settings')" style="padding: 4px 8px; font-size: 12px;">
                        查看
                    </button>
                </td>
            </tr>
            <tr style="font-weight: bold;">
                <td>总计</td>
                <td>${stats.history + stats.calculations + stats.settings}</td>
                <td>${formatBytes(stats.totalSize)}</td>
                <td>-</td>
            </tr>
        `;

    } catch (error) {
        console.error('Failed to load data stats:', error);
        statsBody.innerHTML = '<tr><td colspan="4">加载统计数据失败</td></tr>';
    }
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 数据操作
async function syncNow() {
    const statusDiv = document.getElementById('sync-status');
    statusDiv.innerHTML = '<div style="color: #3b82f6;">同步中...</div>';

    try {
        // 调用background script进行同步
        const response = await chrome.runtime.sendMessage({
            type: 'SYNC_DATA'
        });

        if (response && response.success) {
            statusDiv.innerHTML = '<div style="color: #22c55e;">同步成功</div>';
            showToast('数据同步完成', 'success');
        } else {
            throw new Error('Sync failed');
        }
    } catch (error) {
        statusDiv.innerHTML = '<div style="color: #ef4444;">同步失败: ' + error.message + '</div>';
        showToast('数据同步失败', 'error');
    }
}

async function exportData() {
    try {
        const data = await chrome.storage.local.get(null);

        const exportData = {
            exportTime: new Date().toISOString(),
            extensionVersion: chrome.runtime.getManifest().version,
            data: data
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `roi-calculator-data-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showToast('数据导出成功', 'success');
    } catch (error) {
        console.error('Export failed:', error);
        showToast('数据导出失败', 'error');
    }
}

async function clearData() {
    if (confirm('确定要清空所有本地数据吗？此操作不可恢复！')) {
        if (confirm('请再次确认：您确定要清空所有数据吗？')) {
            try {
                await chrome.storage.local.clear();
                showToast('数据已清空', 'success');

                // 重新加载统计
                loadDataStats();
            } catch (error) {
                console.error('Clear data failed:', error);
                showToast('清空数据失败', 'error');
            }
        }
    }
}

async function viewData(key) {
    try {
        const data = await chrome.storage.local.get(key);

        if (data[key]) {
            const jsonStr = JSON.stringify(data[key], null, 2);

            // 创建新窗口显示数据
            const newWindow = window.open('', '_blank', 'width=800,height=600,scrollbars=yes');
            newWindow.document.write(`
                <html>
                    <head>
                        <title>数据查看 - ${key}</title>
                        <style>
                            body { font-family: monospace; padding: 20px; }
                            pre { background: #f5f5f5; padding: 15px; border-radius: 5px; overflow: auto; }
                        </style>
                    </head>
                    <body>
                        <h2>${key}</h2>
                        <pre>${jsonStr}</pre>
                    </body>
                </html>
            `);
        } else {
            showToast('没有找到相关数据', 'info');
        }
    } catch (error) {
        console.error('View data failed:', error);
        showToast('查看数据失败', 'error');
    }
}

// 帮助功能
function openHelp() {
    chrome.tabs.create({
        url: 'https://github.com/your-repo/roi-calculator-extension#readme'
    });
}

function reportBug() {
    chrome.tabs.create({
        url: 'https://github.com/your-repo/roi-calculator-extension/issues'
    });
}

function contactSupport() {
    chrome.tabs.create({
        url: 'mailto:support@roi-calculator.com?subject=ROI计算器支持'
    });
}

// 工具函数
function showToast(message, type = 'info') {
    // 移除现有的toast
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }

    // 创建新的toast
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icon = type === 'success' ? '✓' : type === 'error' ? '✗' : 'ℹ';

    toast.innerHTML = `
        <span style="font-size: 18px;">${icon}</span>
        <span>${message}</span>
    `;

    document.body.appendChild(toast);

    // 3秒后自动移除
    setTimeout(() => {
        if (toast.parentNode) {
            toast.parentNode.removeChild(toast);
        }
    }, 3000);
}

function markAsChanged() {
    // 标记设置已更改（可以在界面上显示未保存提示）
    const saveButton = document.querySelector('.btn-primary');
    if (saveButton && saveButton.textContent !== '保存设置*') {
        saveButton.textContent = '保存设置*';
    }
}

// 全局函数供HTML调用
window.testConnection = testConnection;
window.saveSettings = saveSettings;
window.resetSettings = resetSettings;
window.syncNow = syncNow;
window.exportData = exportData;
window.clearData = clearData;
window.viewData = viewData;
window.openHelp = openHelp;
window.reportBug = reportBug;
window.contactSupport = contactSupport;
window.skipSetup = skipSetup;
window.completeSetup = completeSetup;
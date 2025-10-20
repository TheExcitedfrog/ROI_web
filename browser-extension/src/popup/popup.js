/**
 * Popup Script
 * 处理弹出窗口的逻辑和用户交互
 */

// 全局状态
let currentTab = 'calculate';
let isConnected = false;
let currentSettings = {};

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
  await initializePopup();
  setupEventListeners();
  checkConnection();
  loadHistory();
});

async function initializePopup() {
  // 加载设置
  currentSettings = await getStorageData('settings') || {
    autoCalculate: true,
    showNotifications: true,
    apiUrl: 'http://localhost:8787'
  };

  // 应用设置
  applySettings();
}

function setupEventListeners() {
  // 标签页切换
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      switchTab(tab.dataset.tab);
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

  // 根据标签页加载内容
  if (tabName === 'history') {
    loadHistory();
  }
}

async function checkConnection() {
  try {
    const response = await sendToBackground('API_REQUEST', {
      method: 'GET',
      endpoint: '/health'
    });

    if (response.success) {
      setConnectionStatus(true);
    } else {
      setConnectionStatus(false);
    }
  } catch (error) {
    setConnectionStatus(false);
  }
}

function setConnectionStatus(connected) {
  isConnected = connected;
  const statusElement = document.getElementById('connection-status');
  const indicator = statusElement.querySelector('.status-indicator');
  const text = statusElement.querySelector('span:last-child');

  if (connected) {
    indicator.classList.remove('offline');
    indicator.classList.add('online');
    text.textContent = '在线';
  } else {
    indicator.classList.remove('online');
    indicator.classList.add('offline');
    text.textContent = '离线';
  }
}

// ROI计算功能
async function calculateROI() {
  const salePrice = parseFloat(document.getElementById('sale-price').value) || 0;
  const costPrice = parseFloat(document.getElementById('cost-price').value) || 0;
  const adCost = parseFloat(document.getElementById('ad-cost').value) || 0;

  if (salePrice <= 0 || costPrice <= 0) {
    showMessage('请输入有效的销售价和成本价', 'error');
    return;
  }

  // 基础ROI计算
  const profitPerOrder = salePrice - costPrice;
  const roi = profitPerOrder / costPrice;
  const profitWithAd = profitPerOrder - adCost;
  const actualROI = profitWithAd > 0 ? profitPerOrder / adCost : 0;

  // 显示结果
  displayCalculationResult({
    salePrice,
    costPrice,
    adCost,
    profitPerOrder,
    roi,
    actualROI,
    platformFee: 0,
    totalCost: costPrice + adCost
  });

  // 保存到历史记录
  if (currentSettings.autoSave !== false) {
    await saveToHistory({
      name: `快速计算 - ${new Date().toLocaleString()}`,
      salePrice,
      costPrice,
      adCost,
      roi,
      actualROI,
      profitPerOrder,
      createdAt: new Date().toISOString()
    });
  }
}

function displayCalculationResult(result) {
  const resultDiv = document.getElementById('calculation-result');

  resultDiv.innerHTML = `
    <div class="result-card">
      <div class="result-item">
        <span class="result-label">保本ROI</span>
        <span class="result-value primary">${formatNumber(result.roi)}</span>
      </div>
      <div class="result-item">
        <span class="result-label">每单利润</span>
        <span class="result-value success">${formatCurrency(result.profitPerOrder)}</span>
      </div>
      ${result.adCost > 0 ? `
        <div class="result-item">
          <span class="result-label">实际ROI (含广告)</span>
          <span class="result-value ${result.actualROI >= 1 ? 'success' : 'danger'}">${formatNumber(result.actualROI)}</span>
        </div>
        <div class="result-item">
          <span class="result-label">净利润 (含广告)</span>
          <span class="result-value ${result.profitWithAd > 0 ? 'success' : 'danger'}">${formatCurrency(result.profitPerOrder - result.adCost)}</span>
        </div>
      ` : ''}
    </div>
    <button class="btn btn-secondary" onclick="saveCalculation()" style="margin-top: 12px;">
      保存计算结果
    </button>
  `;

  resultDiv.style.display = 'block';
}

async function saveToHistory(calculation) {
  try {
    const history = await getStorageData('calculationHistory') || [];
    history.unshift(calculation);

    // 只保留最近50条记录
    if (history.length > 50) {
      history.length = 50;
    }

    await setStorageData('calculationHistory', history);

    if (currentSettings.showNotifications) {
      showNotification('计算结果已保存');
    }
  } catch (error) {
    console.error('保存历史记录失败:', error);
  }
}

// 历史记录功能
async function loadHistory() {
  const loadingDiv = document.getElementById('history-loading');
  const emptyDiv = document.getElementById('history-empty');
  const listDiv = document.getElementById('history-list');

  loadingDiv.style.display = 'flex';
  emptyDiv.style.display = 'none';
  listDiv.style.display = 'none';

  try {
    const history = await getStorageData('calculationHistory') || [];

    loadingDiv.style.display = 'none';

    if (history.length === 0) {
      emptyDiv.style.display = 'block';
    } else {
      listDiv.style.display = 'block';
      displayHistory(history);
    }
  } catch (error) {
    console.error('加载历史记录失败:', error);
    loadingDiv.style.display = 'none';
    emptyDiv.style.display = 'block';
  }
}

function displayHistory(history) {
  const listDiv = document.getElementById('history-list');

  listDiv.innerHTML = history.map((item, index) => `
    <div class="history-item" onclick="loadCalculation(${index})">
      <div class="history-name">${item.name}</div>
      <div class="history-meta">
        <span>ROI: ${formatNumber(item.roi)}</span>
        <span>${formatDate(item.createdAt)}</span>
      </div>
    </div>
  `).join('');
}

function loadCalculation(index) {
  getStorageData('calculationHistory').then(history => {
    if (history && history[index]) {
      const calculation = history[index];
      document.getElementById('sale-price').value = calculation.salePrice || '';
      document.getElementById('cost-price').value = calculation.costPrice || '';
      document.getElementById('ad-cost').value = calculation.adCost || '';

      switchTab('calculate');
      calculateROI();
    }
  });
}

// 设置功能
function applySettings() {
  document.getElementById('auto-calculate').checked = currentSettings.autoCalculate !== false;
  document.getElementById('show-notifications').checked = currentSettings.showNotifications !== false;
  document.getElementById('api-url').value = currentSettings.apiUrl || 'http://localhost:8787';
}

async function saveSettings() {
  currentSettings = {
    autoCalculate: document.getElementById('auto-calculate').checked,
    showNotifications: document.getElementById('show-notifications').checked,
    apiUrl: document.getElementById('api-url').value
  };

  await setStorageData('settings', currentSettings);
  showMessage('设置已保存', 'success');
}

// 保存计算到服务器
async function saveCalculation() {
  if (!isConnected) {
    showMessage('请先连接到服务器', 'error');
    return;
  }

  const calculation = {
    name: `插件计算 - ${new Date().toLocaleString()}`,
    salePrice: parseFloat(document.getElementById('sale-price').value) || 0,
    totalCost: parseFloat(document.getElementById('cost-price').value) || 0,
    adCost: parseFloat(document.getElementById('ad-cost').value) || 0
  };

  try {
    const response = await sendToBackground('API_REQUEST', {
      method: 'POST',
      endpoint: '/api/v1/calculations',
      payload: calculation
    });

    if (response.success) {
      showMessage('计算结果已保存到服务器', 'success');
    } else {
      showMessage('保存失败: ' + response.error, 'error');
    }
  } catch (error) {
    showMessage('保存失败: ' + error.message, 'error');
  }
}

// 工具函数
function formatCurrency(value) {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY'
  }).format(value);
}

function formatNumber(value) {
  return new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-CN');
}

function showMessage(message, type = 'info') {
  // 这里可以实现一个简单的提示组件
  console.log(`[${type}] ${message}`);
}

function showNotification(message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: chrome.runtime.getURL('assets/icons/icon48.png'),
    title: 'ROI计算器',
    message
  });
}

// Chrome Storage API 包装器
async function getStorageData(key) {
  return new Promise((resolve) => {
    chrome.storage.local.get([key], (result) => {
      resolve(result[key]);
    });
  });
}

async function setStorageData(data) {
  return new Promise((resolve) => {
    chrome.storage.local.set(data, () => {
      resolve();
    });
  });
}

// 发送消息到background script
async function sendToBackground(type, data) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type, data }, (response) => {
      resolve(response);
    });
  });
}

// 全局函数供HTML调用
window.calculateROI = calculateROI;
window.saveCalculation = saveCalculation;
window.loadCalculation = loadCalculation;
window.saveSettings = saveSettings;
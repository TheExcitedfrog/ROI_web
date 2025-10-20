/**
 * Content Script
 * 在网页中注入，负责页面识别、数据提取和UI注入
 */

class ContentScript {
  constructor() {
    this.pageType = null;
    this.extractedData = null;
    this.floatingWidget = null;
    this.isWidgetVisible = false;

    this.init();
  }

  async init() {
    console.log('ROI Calculator Content Script Initialized');

    // 检测页面类型
    this.detectPageType();

    // 设置消息监听器
    this.setupMessageListener();

    // 根据页面类型决定是否注入功能
    if (this.shouldInjectFeatures()) {
      await this.injectFeatures();
    }

    // 监听页面变化
    this.observePageChanges();
  }

  detectPageType() {
    const url = window.location.href;
    const hostname = window.location.hostname;

    // 巨量千川相关页面
    if (hostname.includes('qianchuan.com') || hostname.includes('oceanengine.com')) {
      if (url.includes('/ad/')) {
        this.pageType = 'qianchuan_ad';
      } else if (url.includes('/report/')) {
        this.pageType = 'qianchuan_report';
      } else {
        this.pageType = 'qianchuan_general';
      }
    }
    // 抖音相关页面
    else if (hostname.includes('douyin.com')) {
      this.pageType = 'douyin';
    }
    // 淘宝相关页面
    else if (hostname.includes('taobao.com') || hostname.includes('tmall.com')) {
      this.pageType = 'taobao';
    }
    // 京东相关页面
    else if (hostname.includes('jd.com')) {
      this.pageType = 'jd';
    }
    // 拼多多相关页面
    else if (hostname.includes('pinduoduo.com')) {
      this.pageType = 'pinduoduo';
    }
    else {
      this.pageType = 'unknown';
    }

    console.log(`Detected page type: ${this.pageType}`);
  }

  shouldInjectFeatures() {
    // 只在支持的页面类型注入功能
    const supportedTypes = [
      'qianchuan_ad',
      'qianchuan_report',
      'douyin',
      'taobao',
      'jd',
      'pinduoduo'
    ];

    return supportedTypes.includes(this.pageType);
  }

  async injectFeatures() {
    try {
      // 注入样式
      this.injectStyles();

      // 提取页面数据
      await this.extractPageData();

      // 创建浮动组件
      this.createFloatingWidget();

      // 监听用户操作
      this.setupUserInteractionListeners();

      console.log('Features injected successfully');
    } catch (error) {
      console.error('Failed to inject features:', error);
    }
  }

  injectStyles() {
    const styleId = 'roi-calculator-styles';

    if (document.getElementById(styleId)) {
      return; // 已注入过样式
    }

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      .roi-calculator-widget {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 999999;
        background: white;
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
        width: 320px;
        max-height: 480px;
        overflow: hidden;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        transition: all 0.3s ease;
        border: 1px solid #e5e7eb;
      }

      .roi-calculator-widget.collapsed {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        cursor: pointer;
      }

      .roi-widget-header {
        background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
        color: white;
        padding: 12px 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        cursor: move;
      }

      .roi-widget-title {
        font-size: 14px;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .roi-widget-controls {
        display: flex;
        gap: 8px;
      }

      .roi-widget-btn {
        width: 24px;
        height: 24px;
        border: none;
        background: rgba(255, 255, 255, 0.2);
        color: white;
        border-radius: 4px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.2s;
      }

      .roi-widget-btn:hover {
        background: rgba(255, 255, 255, 0.3);
      }

      .roi-widget-content {
        padding: 16px;
        max-height: 380px;
        overflow-y: auto;
      }

      .roi-extracted-data {
        background: #f8fafc;
        border-radius: 8px;
        padding: 12px;
        margin-bottom: 16px;
      }

      .roi-data-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
        font-size: 12px;
      }

      .roi-data-item:last-child {
        margin-bottom: 0;
      }

      .roi-data-label {
        color: #6b7280;
      }

      .roi-data-value {
        font-weight: 600;
        color: #1f2937;
      }

      .roi-calculator-form {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      .roi-input-group {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .roi-input-label {
        font-size: 12px;
        color: #6b7280;
        font-weight: 500;
      }

      .roi-input {
        padding: 8px 12px;
        border: 1px solid #e5e7eb;
        border-radius: 6px;
        font-size: 14px;
        transition: all 0.2s;
      }

      .roi-input:focus {
        outline: none;
        border-color: #3b82f6;
        box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
      }

      .roi-calculate-btn {
        background: #3b82f6;
        color: white;
        border: none;
        padding: 10px;
        border-radius: 6px;
        font-size: 14px;
        font-weight: 500;
        cursor: pointer;
        transition: background 0.2s;
      }

      .roi-calculate-btn:hover {
        background: #2563eb;
      }

      .roi-result {
        background: #f0f9ff;
        border: 1px solid #bae6fd;
        border-radius: 8px;
        padding: 12px;
        margin-top: 12px;
      }

      .roi-result-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
        font-size: 12px;
      }

      .roi-result-item:last-child {
        margin-bottom: 0;
      }

      .roi-result-value.primary {
        color: #3b82f6;
        font-weight: 600;
      }

      .roi-result-value.success {
        color: #22c55e;
        font-weight: 600;
      }

      .roi-status-indicator {
        position: absolute;
        top: -2px;
        right: -2px;
        width: 12px;
        height: 12px;
        background: #22c55e;
        border: 2px solid white;
        border-radius: 50%;
      }

      .roi-loading {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
      }

      .roi-spinner {
        width: 20px;
        height: 20px;
        border: 2px solid #e5e7eb;
        border-top: 2px solid #3b82f6;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }

      /* 隐藏滚动条但保持滚动功能 */
      .roi-widget-content::-webkit-scrollbar {
        width: 4px;
      }

      .roi-widget-content::-webkit-scrollbar-track {
        background: #f1f1f1;
      }

      .roi-widget-content::-webkit-scrollbar-thumb {
        background: #c1c1c1;
        border-radius: 2px;
      }

      .roi-widget-content::-webkit-scrollbar-thumb:hover {
        background: #a8a8a8;
      }
    `;

    document.head.appendChild(style);
  }

  async extractPageData() {
    try {
      switch (this.pageType) {
        case 'qianchuan_ad':
          this.extractedData = await this.extractQianchuanAdData();
          break;
        case 'qianchuan_report':
          this.extractedData = await this.extractQianchuanReportData();
          break;
        case 'taobao':
          this.extractedData = await this.extractTaobaoData();
          break;
        case 'jd':
          this.extractedData = await this.extractJDData();
          break;
        default:
          this.extractedData = await this.extractGenericData();
      }

      console.log('Extracted page data:', this.extractedData);

      // 通知background script
      chrome.runtime.sendMessage({
        type: 'PAGE_DATA_EXTRACTED',
        pageType: this.pageType,
        data: this.extractedData
      });

    } catch (error) {
      console.error('Failed to extract page data:', error);
      this.extractedData = null;
    }
  }

  async extractQianchuanAdData() {
    // 模拟巨量千川广告页面数据提取
    return {
      platform: 'qianchuan',
      pageType: 'ad',
      productName: this.querySelectorText('[data-product-name]') || '示例产品',
      salePrice: this.extractPrice('[data-sale-price]') || 99.99,
      cost: this.extractPrice('[data-cost]') || 50.00,
      adCost: this.extractPrice('[data-ad-cost]') || 20.00,
      conversionRate: 0.02,
      clickRate: 0.05
    };
  }

  async extractQianchuanReportData() {
    // 模拟巨量千川报表页面数据提取
    return {
      platform: 'qianchuan',
      pageType: 'report',
      totalRevenue: 15000,
      totalAdCost: 3000,
      totalOrders: 150,
      averageROI: 5.0
    };
  }

  async extractTaobaoData() {
    // 模拟淘宝页面数据提取
    return {
      platform: 'taobao',
      productName: document.querySelector('.tb-main-title')?.textContent || '淘宝商品',
      salePrice: this.extractPrice('.tb-rmb-num') || 0
    };
  }

  async extractJDData() {
    // 模拟京东页面数据提取
    return {
      platform: 'jd',
      productName: document.querySelector('.sku-name')?.textContent || '京东商品',
      salePrice: this.extractPrice('.price .p-price .price') || 0
    };
  }

  async extractGenericData() {
    // 通用数据提取
    return {
      platform: 'unknown',
      pageUrl: window.location.href,
      pageTitle: document.title
    };
  }

  createFloatingWidget() {
    if (this.floatingWidget) {
      return; // 已创建过组件
    }

    const widget = document.createElement('div');
    widget.className = 'roi-calculator-widget';
    widget.innerHTML = `
      <div class="roi-widget-header">
        <div class="roi-widget-title">
          <span>ROI</span>
          <span>计算器</span>
        </div>
        <div class="roi-widget-controls">
          <button class="roi-widget-btn" onclick="roiCalculator.toggleWidget()" title="收起/展开">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="roi-widget-content">
        ${this.renderWidgetContent()}
      </div>
      ${this.extractedData ? '<div class="roi-status-indicator"></div>' : ''}
    `;

    // 添加拖拽功能
    this.makeDraggable(widget);

    // 添加到页面
    document.body.appendChild(widget);
    this.floatingWidget = widget;

    // 暴露到全局作用域供HTML使用
    window.roiCalculator = this;
  }

  renderWidgetContent() {
    if (!this.extractedData) {
      return `
        <div class="roi-loading">
          <div class="roi-spinner"></div>
        </div>
      `;
    }

    return `
      <div class="roi-extracted-data">
        <div class="roi-data-item">
          <span class="roi-data-label">平台:</span>
          <span class="roi-data-value">${this.extractedData.platform}</span>
        </div>
        ${this.extractedData.productName ? `
          <div class="roi-data-item">
            <span class="roi-data-label">产品:</span>
            <span class="roi-data-value">${this.extractedData.productName}</span>
          </div>
        ` : ''}
        ${this.extractedData.salePrice ? `
          <div class="roi-data-item">
            <span class="roi-data-label">销售价:</span>
            <span class="roi-data-value">¥${this.extractedData.salePrice.toFixed(2)}</span>
          </div>
        ` : ''}
        ${this.extractedData.adCost ? `
          <div class="roi-data-item">
            <span class="roi-data-label">广告费:</span>
            <span class="roi-data-value">¥${this.extractedData.adCost.toFixed(2)}</span>
          </div>
        ` : ''}
      </div>
      <form class="roi-calculator-form" onsubmit="roiCalculator.handleCalculate(event)">
        ${!this.extractedData.salePrice ? `
          <div class="roi-input-group">
            <label class="roi-input-label">销售价 (元)</label>
            <input type="number" class="roi-input" id="roi-sale-price" step="0.01" required>
          </div>
        ` : ''}
        <div class="roi-input-group">
          <label class="roi-input-label">成本价 (元)</label>
          <input type="number" class="roi-input" id="roi-cost-price" step="0.01" required>
        </div>
        ${!this.extractedData.adCost ? `
          <div class="roi-input-group">
            <label class="roi-input-label">广告费 (元)</label>
            <input type="number" class="roi-input" id="roi-ad-cost" step="0.01">
          </div>
        ` : ''}
        <button type="submit" class="roi-calculate-btn">计算ROI</button>
      </form>
      <div id="roi-result" style="display: none;"></div>
    `;
  }

  makeDraggable(element) {
    let isDragging = false;
    let currentX;
    let currentY;
    let initialX;
    let initialY;
    let xOffset = 0;
    let yOffset = 0;

    const header = element.querySelector('.roi-widget-header');

    header.addEventListener('mousedown', dragStart);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', dragEnd);

    function dragStart(e) {
      initialX = e.clientX - xOffset;
      initialY = e.clientY - yOffset;

      if (e.target.closest('.roi-widget-header')) {
        isDragging = true;
      }
    }

    function drag(e) {
      if (isDragging) {
        e.preventDefault();
        currentX = e.clientX - initialX;
        currentY = e.clientY - initialY;

        xOffset = currentX;
        yOffset = currentY;

        element.style.transform = `translate(${currentX}px, ${currentY}px)`;
      }
    }

    function dragEnd() {
      initialX = currentX;
      initialY = currentY;
      isDragging = false;
    }
  }

  handleCalculate(event) {
    event.preventDefault();

    const salePrice = parseFloat(document.getElementById('roi-sale-price')?.value) || this.extractedData?.salePrice || 0;
    const costPrice = parseFloat(document.getElementById('roi-cost-price').value) || 0;
    const adCost = parseFloat(document.getElementById('roi-ad-cost')?.value) || this.extractedData?.adCost || 0;

    if (salePrice <= 0 || costPrice <= 0) {
      alert('请输入有效的销售价和成本价');
      return;
    }

    // 计算ROI
    const profitPerOrder = salePrice - costPrice;
    const roi = profitPerOrder / costPrice;
    const profitWithAd = profitPerOrder - adCost;
    const actualROI = adCost > 0 ? profitPerOrder / adCost : 0;

    // 显示结果
    this.displayCalculationResult({
      roi,
      profitPerOrder,
      actualROI,
      profitWithAd
    });

    // 保存到历史记录
    this.saveToHistory({
      name: `页面计算 - ${this.extractedData.productName || '未知产品'}`,
      platform: this.extractedData.platform,
      salePrice,
      costPrice,
      adCost,
      roi,
      actualROI,
      url: window.location.href,
      timestamp: new Date().toISOString()
    });
  }

  displayCalculationResult(result) {
    const resultDiv = document.getElementById('roi-result');

    resultDiv.innerHTML = `
      <div class="roi-result">
        <div class="roi-result-item">
          <span>保本ROI:</span>
          <span class="roi-result-value primary">${result.roi.toFixed(2)}</span>
        </div>
        <div class="roi-result-item">
          <span>每单利润:</span>
          <span class="roi-result-value success">¥${result.profitPerOrder.toFixed(2)}</span>
        </div>
        ${result.actualROI > 0 ? `
          <div class="roi-result-item">
            <span>实际ROI:</span>
            <span class="roi-result-value ${result.actualROI >= 1 ? 'success' : 'danger'}">${result.actualROI.toFixed(2)}</span>
          </div>
          <div class="roi-result-item">
            <span>净利润:</span>
            <span class="roi-result-value ${result.profitWithAd > 0 ? 'success' : 'danger'}">¥${result.profitWithAd.toFixed(2)}</span>
          </div>
        ` : ''}
      </div>
    `;

    resultDiv.style.display = 'block';
  }

  toggleWidget() {
    if (this.isWidgetVisible) {
      this.floatingWidget.classList.add('collapsed');
      this.isWidgetVisible = false;
    } else {
      this.floatingWidget.classList.remove('collapsed');
      this.isWidgetVisible = true;
    }
  }

  async saveToHistory(calculation) {
    try {
      chrome.runtime.sendMessage({
        type: 'SAVE_TO_HISTORY',
        data: calculation
      });
    } catch (error) {
      console.error('Failed to save to history:', error);
    }
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.type) {
        case 'TOGGLE_WIDGET':
          this.toggleWidget();
          sendResponse({ success: true });
          break;
        case 'UPDATE_SETTINGS':
          this.applySettings(message.settings);
          sendResponse({ success: true });
          break;
        default:
          break;
      }
    });
  }

  observePageChanges() {
    // 监听页面URL变化
    let currentUrl = window.location.href;
    const observer = new MutationObserver(() => {
      if (window.location.href !== currentUrl) {
        currentUrl = window.location.href;
        this.detectPageType();
        this.extractPageData();
        this.updateWidgetContent();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  setupUserInteractionListeners() {
    // 监听用户交互，比如点击购买按钮等
    document.addEventListener('click', (event) => {
      // 可以在这里添加交互逻辑
    });
  }

  updateWidgetContent() {
    if (this.floatingWidget) {
      const contentDiv = this.floatingWidget.querySelector('.roi-widget-content');
      if (contentDiv) {
        contentDiv.innerHTML = this.renderWidgetContent();
      }
    }
  }

  // 工具方法
  querySelectorText(selector) {
    const element = document.querySelector(selector);
    return element ? element.textContent.trim() : null;
  }

  extractPrice(selector) {
    const element = document.querySelector(selector);
    if (!element) return null;

    const text = element.textContent || element.value || '';
    const priceMatch = text.match(/[\d,]+\.?\d*/);
    return priceMatch ? parseFloat(priceMatch[0].replace(/,/g, '')) : null;
  }
}

// 初始化content script
new ContentScript();
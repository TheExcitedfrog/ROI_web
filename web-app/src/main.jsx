import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
// import { ErrorBoundary } from 'react-error-boundary';

import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import ErrorFallback from './components/common/ErrorFallback.jsx';
import LoadingSpinner from './components/common/LoadingSpinner.jsx';
import './styles/globals.css';

// 创建React Query客户端
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      staleTime: 5 * 60 * 1000, // 5分钟
      cacheTime: 10 * 60 * 1000, // 10分钟
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    }
  }
});

// 获取根元素
const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element not found');
}

// 创建React根
const root = ReactDOM.createRoot(rootElement);

// 渲染应用
root.render(
  <React.StrictMode>
    {/* <ErrorBoundary FallbackComponent={ErrorFallback}> */}
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    {/* </ErrorBoundary> */}
  </React.StrictMode>
);

// 性能监控（开发环境）
if (import.meta.env.DEV) {
  // 监控组件渲染性能
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.entryType === 'measure' && entry.name.includes('render')) {
        console.log(`Performance: ${entry.name} took ${entry.duration.toFixed(2)}ms`);
      }
    }
  });

  observer.observe({ entryTypes: ['measure'] });

  // 开发环境工具
  window.__ROI_CALCULATOR_DEV__ = {
    queryClient,
    forceReload: () => window.location.reload(),
    clearCache: () => {
      localStorage.clear();
      sessionStorage.clear();
      window.location.reload();
    }
  };
}

// 热模块替换支持
if (import.meta.hot) {
  import.meta.hot.accept();
}
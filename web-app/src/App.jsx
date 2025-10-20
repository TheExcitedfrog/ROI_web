import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
// import { ErrorBoundary } from 'react-error-boundary';

// 页面组件
import Home from './pages/Home';
import Calculator from './pages/Calculator';
import History from './pages/History';
import Projects from './pages/Projects';
import Profile from './pages/Profile';
import Login from './pages/Login';
import Register from './pages/Register';

// 组件
import Header from './components/common/Header';
import Footer from './components/common/Footer';
import LoadingSpinner from './components/common/LoadingSpinner';
import ErrorFallback from './components/common/ErrorFallback';

// Context
import { AuthProvider } from './context/AuthContext';

// 样式
import './styles/globals.css';

// 创建React Query客户端
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      staleTime: 5 * 60 * 1000, // 5分钟
      cacheTime: 10 * 60 * 1000, // 10分钟
    },
    mutations: {
      retry: 1,
    }
  }
});

// 受保护的路由组件
const ProtectedRoute = ({ children }) => {
  // TODO: 实现认证检查逻辑
  const isAuthenticated = false; // 临时值，需要实现

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// 动画页面切换组件
const PageTransition = ({ children }) => (
  <AnimatePresence mode="wait">
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{
        duration: 0.3,
        ease: "easeInOut"
      }}
    >
      {children}
    </motion.div>
  </AnimatePresence>
);

function App() {
  return (
    // <ErrorBoundary FallbackComponent={ErrorFallback}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Router>
            <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
              <div className="flex flex-col min-h-screen">
                <Header />

                <main className="flex-1">
                  <PageTransition>
                    <Routes>
                      {/* 公开路由 */}
                      <Route path="/" element={<Home />} />
                      <Route path="/calculator" element={<Calculator />} />
                      <Route path="/login" element={<Login />} />
                      <Route path="/register" element={<Register />} />

                      {/* 需要认证的路由 */}
                      <Route
                        path="/history"
                        element={
                          <ProtectedRoute>
                            <History />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/projects"
                        element={
                          <ProtectedRoute>
                            <Projects />
                          </ProtectedRoute>
                        }
                      />
                      <Route
                        path="/profile"
                        element={
                          <ProtectedRoute>
                            <Profile />
                          </ProtectedRoute>
                        }
                      />

                      {/* 404页面 */}
                      <Route
                        path="*"
                        element={
                          <div className="flex flex-col items-center justify-center min-h-screen text-center">
                            <h1 className="text-4xl font-bold text-gray-900 mb-4">404</h1>
                            <p className="text-lg text-gray-600 mb-8">页面未找到</p>
                            <a
                              href="/"
                              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-blue-600 bg-blue-100 hover:bg-blue-200"
                            >
                              返回首页
                            </a>
                          </div>
                        }
                      />
                    </Routes>
                  </PageTransition>
                </main>

                <Footer />
              </div>
            </div>
          </Router>
        </AuthProvider>
      </QueryClientProvider>
    // </ErrorBoundary>
  );
}

export default App;
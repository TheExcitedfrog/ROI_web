/**
 * Mock API Server - 模拟后端API服务器
 * 用于在开发环境下模拟Cloudflare Workers API
 */

const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
const port = 8787;
const JWT_SECRET = 'mock-jwt-secret-for-development';

// 中间件
app.use(cors());
app.use(express.json());

// 模拟数据库
const mockDB = {
  users: [],
  calculations: [],
  projects: []
};

// 生成ID
const generateId = () => Math.random().toString(36).substring(7);

// JWT工具函数
const generateTokens = (user) => {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const refreshToken = jwt.sign(
    { id: user.id },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  return { accessToken, refreshToken };
};

// 认证中间件
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      error: { message: '需要认证令牌' }
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({
        success: false,
        error: { message: '认证令牌无效' }
      });
    }
    req.user = user;
    next();
  });
};

// API路由

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    success: true,
    data: { status: 'ok', timestamp: new Date().toISOString() }
  });
});

// 用户注册
app.post('/api/v1/auth/register', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    // 检查用户是否已存在
    const existingUser = mockDB.users.find(u => u.email === email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: { message: '用户已存在' }
      });
    }

    // 创建新用户
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: generateId(),
      email,
      name: name || email.split('@')[0],
      passwordHash: hashedPassword,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    mockDB.users.push(user);

    const tokens = generateTokens(user);

    res.json({
      success: true,
      data: {
        user: { id: user.id, email: user.email, name: user.name },
        tokens
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message }
    });
  }
});

// 用户登录
app.post('/api/v1/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = mockDB.users.find(u => u.email === email);
    if (!user) {
      return res.status(400).json({
        success: false,
        error: { message: '用户不存在' }
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(400).json({
        success: false,
        error: { message: '密码错误' }
      });
    }

    const tokens = generateTokens(user);

    res.json({
      success: true,
      data: {
        user: { id: user.id, email: user.email, name: user.name },
        tokens
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { message: error.message }
    });
  }
});

// 获取用户信息
app.get('/api/v1/users/me', authenticateToken, (req, res) => {
  const user = mockDB.users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({
      success: false,
      error: { message: '用户不存在' }
    });
  }

  res.json({
    success: true,
    data: {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt
    }
  });
});

// 获取计算列表
app.get('/api/v1/calculations', authenticateToken, (req, res) => {
  const userCalculations = mockDB.calculations.filter(
    calc => calc.userId === req.user.id
  );

  res.json({
    success: true,
    data: userCalculations
  });
});

// 创建计算
app.post('/api/v1/calculations', authenticateToken, (req, res) => {
  const calculation = {
    id: generateId(),
    userId: req.user.id,
    ...req.body,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: 'active'
  };

  mockDB.calculations.push(calculation);

  res.json({
    success: true,
    data: calculation
  });
});

// 删除计算
app.delete('/api/v1/calculations/:id', authenticateToken, (req, res) => {
  const index = mockDB.calculations.findIndex(
    calc => calc.id === req.params.id && calc.userId === req.user.id
  );

  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { message: '计算记录不存在' }
    });
  }

  mockDB.calculations.splice(index, 1);

  res.json({
    success: true,
    data: { message: '删除成功' }
  });
});

// 复制计算
app.post('/api/v1/calculations/:id/duplicate', authenticateToken, (req, res) => {
  const original = mockDB.calculations.find(
    calc => calc.id === req.params.id && calc.userId === req.user.id
  );

  if (!original) {
    return res.status(404).json({
      success: false,
      error: { message: '计算记录不存在' }
    });
  }

  const duplicate = {
    ...original,
    id: generateId(),
    name: req.body.name || `${original.name} (副本)`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  mockDB.calculations.push(duplicate);

  res.json({
    success: true,
    data: duplicate
  });
});

// 获取项目列表
app.get('/api/v1/projects', authenticateToken, (req, res) => {
  const userProjects = mockDB.projects.filter(
    project => project.userId === req.user.id
  );

  res.json({
    success: true,
    data: userProjects
  });
});

// 创建项目
app.post('/api/v1/projects', authenticateToken, (req, res) => {
  const project = {
    id: generateId(),
    userId: req.user.id,
    ...req.body,
    totalCalculations: 0,
    averageROI: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: 'active'
  };

  mockDB.projects.push(project);

  res.json({
    success: true,
    data: project
  });
});

// 更新项目
app.put('/api/v1/projects/:id', authenticateToken, (req, res) => {
  const index = mockDB.projects.findIndex(
    project => project.id === req.params.id && project.userId === req.user.id
  );

  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { message: '项目不存在' }
    });
  }

  mockDB.projects[index] = {
    ...mockDB.projects[index],
    ...req.body,
    updatedAt: new Date().toISOString()
  };

  res.json({
    success: true,
    data: mockDB.projects[index]
  });
});

// 删除项目
app.delete('/api/v1/projects/:id', authenticateToken, (req, res) => {
  const index = mockDB.projects.findIndex(
    project => project.id === req.params.id && project.userId === req.user.id
  );

  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { message: '项目不存在' }
    });
  }

  mockDB.projects.splice(index, 1);

  res.json({
    success: true,
    data: { message: '删除成功' }
  });
});

// 启动服务器
app.listen(port, () => {
  console.log(`Mock API server running on http://localhost:${port}`);
  console.log('Health check: http://localhost:8787/health');
});
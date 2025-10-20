import { Hono } from 'hono';
// import { cors } from 'hono/cors';
// import { logger } from 'hono/logger';
// import { secureHeaders } from 'hono/secure-headers';
// import { trimTrailingSlash } from 'hono/trailing-slash';

// Import routes
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import calculationRoutes from './routes/calculations.js';
import projectRoutes from './routes/projects.js';
import apiRoutes from './routes/api.js';

// Import middleware
import { errorHandler } from './middleware/errorHandler.js';
import { rateLimit } from './middleware/rateLimit.js';
import { authMiddleware } from './middleware/auth.js';

const app = new Hono();

// Global middleware
// app.use('*', logger());
// app.use('*', secureHeaders());
// app.use('*', trimTrailingSlash());

// CORS configuration
// app.use('*', cors({
//   origin: (origin, c) => {
//     const allowedOrigins = [
//       'http://localhost:5173',
//       'http://localhost:3000',
//       'https://roi-calculator.vercel.app',
//       'https://your-production-domain.com'
//     ];

//     // Allow requests with no origin (mobile apps, curl, etc.)
//     if (!origin) return null;

//     return allowedOrigins.includes(origin) ? origin : null;
//   },
//   allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
//   allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
//   exposeHeaders: ['Content-Length', 'X-Total-Count'],
//   credentials: true,
//   maxAge: 86400,
// }));

// Health check endpoint
app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: c.env.ENVIRONMENT || 'development'
  });
});

// API versioning
app.route('/api/v1/auth', authRoutes);
app.route('/api/v1/users', userRoutes);
app.route('/api/v1/calculations', calculationRoutes);
app.route('/api/v1/projects', projectRoutes);
app.route('/api/v1', apiRoutes);

// Protected routes (require authentication)
app.use('/api/v1/*', authMiddleware);

// Error handling middleware (should be last)
app.onError(errorHandler);
app.notFound((c) => {
  return c.json({
    error: 'Not Found',
    message: 'The requested resource was not found',
    path: c.req.path
  }, 404);
});

export default {
  fetch: app.fetch,
  scheduled: async (event, env, ctx) => {
    // Handle scheduled events (cleanup tasks, etc.)
    console.log('Scheduled event triggered');
  },
  queue: async (event, env, ctx) => {
    // Handle queue events
    console.log('Queue event triggered');
  }
};
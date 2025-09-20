import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createProxyMiddleware } from 'http-proxy-middleware';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3100'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'api-gateway',
    timestamp: new Date().toISOString()
  });
});

// Service endpoints
const services = {
  auth: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
  crm: process.env.CRM_SERVICE_URL || 'http://localhost:3002', 
  risk: process.env.RISK_SERVICE_URL || 'http://localhost:3003',
  bi: process.env.BI_SERVICE_URL || 'http://localhost:3004',
  whitelabel: process.env.WHITELABEL_SERVICE_URL || 'http://localhost:3005'
};

// Proxy configuration
const proxyOptions = {
  changeOrigin: true,
  logLevel: 'debug' as const,
  onError: (err: any, req: any, res: any) => {
    console.error('Proxy error:', err);
    res.status(502).json({ 
      error: 'Bad Gateway', 
      message: 'Service temporarily unavailable' 
    });
  },
  onProxyReq: (proxyReq: any, req: any, res: any) => {
    console.log(`Proxying ${req.method} ${req.url} to ${proxyReq.path}`);
  }
};

// Route proxying
app.use('/api/auth', createProxyMiddleware('/api/auth', {
  target: services.auth,
  pathRewrite: { '^/api/auth': '/api' },
  ...proxyOptions
}));

app.use('/api/crm', createProxyMiddleware('/api/crm', {
  target: services.crm,
  pathRewrite: { '^/api/crm': '/api' },
  ...proxyOptions
}));

app.use('/api/risk', createProxyMiddleware('/api/risk', {
  target: services.risk,
  pathRewrite: { '^/api/risk': '/api' },
  ...proxyOptions
}));

app.use('/api/bi', createProxyMiddleware('/api/bi', {
  target: services.bi,
  pathRewrite: { '^/api/bi': '/api' },
  ...proxyOptions
}));

// Fallback route
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Not Found',
    message: 'Route not found'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 API Gateway running on port ${PORT}`);
  console.log('📡 Service endpoints:');
  Object.entries(services).forEach(([name, url]) => {
    console.log(`  ${name}: ${url}`);
  });
});
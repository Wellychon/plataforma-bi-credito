import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import swaggerJSDoc from 'swagger-jsdoc';
import cron from 'node-cron';

import scoringRoutes from './routes/scoring';
import bureauRoutes from './routes/bureau';
import inadimplenciaRoutes from './routes/inadimplencia';
import alertasRoutes from './routes/alertas';
import { errorHandler } from './middleware/errorHandler';
import { setupDatabase } from './config/database';
import { scheduleRiskAnalysis } from './services/riskScheduler';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3003;

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Risk Service API',
      version: '1.0.0',
      description: 'Risk analysis and credit scoring microservice'
    },
    servers: [
      {
        url: `http://localhost:${PORT}`,
        description: 'Development server'
      }
    ]
  },
  apis: ['./src/routes/*.ts']
};

const swaggerSpec = swaggerJSDoc(swaggerOptions);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3100'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// API Documentation
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'risk-service',
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api/scoring', scoringRoutes);
app.use('/api/bureau', bureauRoutes);
app.use('/api/inadimplencia', inadimplenciaRoutes);
app.use('/api/alertas', alertasRoutes);

// Error handling
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Schedule automated risk analysis
cron.schedule('0 2 * * *', () => {
  console.log('Running daily risk analysis...');
  scheduleRiskAnalysis();
});

async function startServer() {
  try {
    await setupDatabase();
    
    app.listen(PORT, () => {
      console.log(`Risk Service running on port ${PORT}`);
      console.log(`Swagger docs available at http://localhost:${PORT}/api/docs`);
    });
  } catch (error) {
    console.error('Failed to start Risk service:', error);
    process.exit(1);
  }
}

startServer();
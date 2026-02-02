import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import dotenv from 'dotenv';
import path from 'path';
import pool from './config/database';
import logger from './config/logger';
import routes from './routes';
import { generalLimiter } from './middleware/rateLimiter';
import { initializeAdmin } from './utils/initAdmin';
import { cleanupExpiredTokens } from './utils/jwt';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false,
}));

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', {
    stream: {
      write: (message: string) => logger.info(message.trim()),
    },
  }));
}

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use(generalLimiter);

app.post('/api/visit', async (req: Request, res: Response) => {
  try {
    const userId = req.body.userId || null;
    const ipAddress = req.ip || req.connection.remoteAddress;
    
    await pool.query(
      'INSERT INTO site_visits (user_id, ip_address, visited_at) VALUES ($1, $2, NOW())',
      [userId, ipAddress]
    );
    
    res.json({ message: 'Visit recorded' });
  } catch (error) {
    logger.error('Visit tracking error:', error);
    res.status(500).json({ error: 'Failed to record visit' });
  }
});

app.use('/api', routes);

app.get('/health', async (req: Request, res: Response) => {
  try {
    await pool.query('SELECT 1');
    res.json({ 
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: 'connected',
    });
  } catch (error) {
    res.status(503).json({ 
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      database: 'disconnected',
    });
  }
});

app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error('Unhandled error:', err);
  
  if (err.message.includes('File too large')) {
    res.status(413).json({ error: 'File size exceeds limit' });
    return;
  }
  
  if (err.message.includes('Invalid file type')) {
    res.status(400).json({ error: err.message });
    return;
  }
  
  res.status(500).json({ 
    error: process.env.NODE_ENV === 'production' 
      ? 'Internal server error' 
      : err.message 
  });
});

async function startServer() {
  try {
    await pool.query('SELECT NOW()');
    logger.info('Database connection established');

    await initializeAdmin();

    setInterval(() => {
      cleanupExpiredTokens().catch(err => 
        logger.error('Token cleanup error:', err)
      );
    }, 3600000);

    setInterval(async () => {
      try {
        await pool.query(
          'UPDATE user_sessions SET is_active = false WHERE last_activity < NOW() - INTERVAL \'15 minutes\''
        );
      } catch (error) {
        logger.error('Session cleanup error:', error);
      }
    }, 300000);

    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down gracefully');
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, shutting down gracefully');
  await pool.end();
  process.exit(0);
});

startServer();

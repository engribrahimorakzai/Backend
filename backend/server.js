import express from 'express';
import dotenv from 'dotenv';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';

import pool from './database/db.js';
import authRoutes from './routes/auth.js';
import protectedRoutes from './routes/protected.js';
import { cleanupExpiredRefreshTokens } from './utils/jwt.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Routes
app.get('/', (req, res) => {
    res.json({
        name: 'Welcome to Authentication API',
        version: '1.0.0',
        description: 'JWT Authentication & Authorization',
        endpoints: {
            auth: {
                register: 'POST /api/auth/register',
                login: 'POST /api/auth/login',
                refresh: 'POST /api/auth/refresh',
                logout: 'POST /api/auth/logout',
                logoutAll: 'POST /api/auth/logout-all',
                me: 'GET /api/auth/me',
                changePassword: 'POST /api/auth/change-password',
            },
            protected: {
                dashboard: 'GET /api/protected/dashboard',
                admin: 'GET /api/protected/admin',
                moderator: 'GET /api/protected/moderator',
            }
        }
    });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/protected', protectedRoutes);

// Global error handler
app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const status = err.status || 'error';

    console.error('Error:', err);

    res.status(statusCode).json({
        success: false,
        status,
        message: err.message || 'Internal Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
});

// Start server
const server = app.listen(PORT, () => {
    console.log(`
        Authentication API Server
        URL: http://localhost:${PORT}
        Environment: ${process.env.NODE_ENV || 'development'}
        Database: ${process.env.DB_DATABASE || 'training'}

        Features:
        User Registration & Login
        JWT Access & Refresh Tokens
        Password Hashing (bcrypt)
        Role-based Authorization
        Token Refresh & Revocation
    `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...');
    server.close(() => {
        pool.end(() => {
            process.exit(0);
        });
    });
});

export default app;
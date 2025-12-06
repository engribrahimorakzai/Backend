import express from 'express';
import bcrypt from 'bcrypt';
import { query } from '../database/db.js';
import {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
    storeRefreshToken,
    revokeRefreshToken,
    revokeAllUserTokens,
    isRefreshTokenValid
} from '../utils/jwt.js';
import { authenticate } from '../middleware/auth.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = express.Router();

// POST /api/auth/register - User registration
router.post('/register', asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    // Check if email already exists
    const existingUser = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
        throw new AppError('Email already registered', 409);
    }

    // Hash password
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const result = await query(
        `INSERT INTO users (name, email, password)
        VALUES ($1, $2, $3)
        RETURNING id, name, email, role, created_at`,
        [name, email, hashedPassword]
    );

    const user = result.rows[0];

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Store refresh token
    await storeRefreshToken(user.id, refreshToken);

    res.status(201).json({
        success: true,
        message: 'Registration successful',
        data: {
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            },
            tokens: {
                accessToken,
                refreshToken,
                expiresIn: process.env.JWT_EXPIRES_IN
            }
        }
    });
}));

// POST /api/auth/login - User login
router.post('/login', asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    // Find user
    const result = await query(
        'SELECT * FROM users WHERE email = $1',
        [email]
    );

    if (result.rows.length === 0) {
        throw new AppError('Invalid email or password', 401);
    }

    const user = result.rows[0];

    // Check if account is active
    if (!user.is_active) {
        throw new AppError('Account is deactivated. Contact support.', 401);
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        throw new AppError('Invalid email or password', 401);
    }

    // Update last login
    await query(
        'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
        [user.id]
    );

    // Generate tokens
    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    // Store refresh token
    await storeRefreshToken(user.id, refreshToken);

    res.json({
        success: true,
        message: 'Login successful',
        data: {
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                lastLogin: user.last_login
            },
            tokens: {
                accessToken,
                refreshToken,
                expiresIn: process.env.JWT_EXPIRES_IN
            }
        }
    });
}));

// POST /api/auth/refresh - Refresh access token
router.post('/refresh', asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        throw new AppError('Refresh token is required', 400);
    }

    // Check if token is valid in database
    const isValid = await isRefreshTokenValid(refreshToken);
    if (!isValid) {
        throw new AppError('Invalid or expired refresh token', 401);
    }

    // Verify token
    const decoded = verifyRefreshToken(refreshToken);

    // Get user
    const result = await query(
        'SELECT id, name, email, role FROM users WHERE id = $1 AND is_active = true',
        [decoded.id]
    );

    if (result.rows.length === 0) {
        throw new AppError('User not found', 404);
    }

    const user = result.rows[0];

    // Revoke old refresh token
    await revokeRefreshToken(refreshToken);

    // Generate new tokens
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    // Store new refresh token
    await storeRefreshToken(user.id, newRefreshToken);

    res.json({
        success: true,
        message: 'Token refreshed successfully',
        data: {
            tokens: {
                accessToken: newAccessToken,
                refreshToken: newRefreshToken,
                expiresIn: process.env.JWT_EXPIRES_IN
            }
        }
    });
    
}));

// POST /api/auth/logout - Logout user
router.post('/logout', authenticate, asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;

    if (refreshToken) {
        // Revoke specific refresh token
        await revokeRefreshToken(refreshToken);
    }

    res.json({
        success: true,
        message: 'Logged out successfully'
    });
}));

// POST /api/auth/logout-all - Logout from all devices
router.post('/logout-all', authenticate, asyncHandler(async (req, res) => {
    await revokeAllUserTokens(req.user.id);

    res.json({
        success: true,
        message: 'Logged out from all devices'
    });
}));

// GET /api/auth/me - Get current user profile
router.get('/me', authenticate, asyncHandler(async (req, res) => {
    const result = await query(
        `SELECT id, name, email, role, is_active, email_verified, last_login, created_at
        FROM users WHERE id = $1`,
        [req.user.id]
    );

    res.json({
        success: true,
        data: result.rows[0]
    });
}));

// PUT /api/auth/change-password - Change password
router.put('/change-password', authenticate, asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    // Get current user with password
    const result = await query('SELECT password FROM users WHERE id = $1', [req.user.id]);
    const user = result.rows[0];

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
        throw new AppError('Current password is incorrect', 401);
    }
    // Hash new password
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    // Update password
    await query(
        'UPDATE users SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [hashedPassword, req.user.id]
    );

    // Revoke all refresh tokens (security measure)
    await revokeAllUserTokens(req.user.id);

    res.json({
        success: true,
        message: 'Password changed successfully. Please login again.'
    });
}));

export default router;
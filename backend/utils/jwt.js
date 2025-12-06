import jwt from 'jsonwebtoken';
import { query } from '../database/db.js';

// Generate access token
export const generateAccessToken = (user) => {
    const payload = {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name
    };

    return jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '24h',
        issuer: 'webcube-auth-api',
        audience: 'webcube-client'
    });
};

// Generate refresh token
export const generateRefreshToken = (user) => {
    const payload = {
        id: user.id,
        tokenVersion: Date.now() // Unique identifier for this refresh token
    };

    return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
        expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
        issuer: 'webcube-auth-api',
    });
};

// Verify access token
export const verifyAccessToken = (token) => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET, {
            issuer: 'webcube-auth-api',
            audience: 'webcube-client'
        });
    } catch (error) {
        console.error('Access token verification error:', error);
        throw new Error('Invalid or expired token');
    }
};

// Verify refresh token
export const verifyRefreshToken = (token) => {
    try {
        return jwt.verify(token, process.env.JWT_REFRESH_SECRET, {
            issuer: 'webcube-auth-api',
        });
    } catch (error) {
        console.error('Refresh token verification error:', error);
        throw new Error('Invalid or expired token');
    }
};

// Store refresh token in database
export const storeRefreshToken = async (userId, token) => {
    const decoded = jwt.decode(token);
    const expiresAt = new Date(decoded.exp * 1000);

    await query(`
    INSERT INTO refresh_tokens (user_id, token, expires_at) VALUES ($1, $2, $3)`,
    [userId, token, expiresAt]
    );
};

// Revoke refresh token
export const  revokeRefreshToken = async (token) => {
    await query(`
    UPDATE refresh_tokens SET revoked = true WHERE token = $1`,
    [token]
    );
};

// Revoke all user's refresh tokens (for logout from all devices)
export const revokeAllUserTokens = async (userId) => {
    await query(`
    UPDATE refresh_tokens SET revoked = true WHERE user_id = $1`,
    [userId]
    );
};

// Check if refresh token is valid (not revoked and not expired)
export const isRefreshTokenValid = async (token) => {
    const result = await query(
        `SELECT * FROM refresh_tokens
        WHERE token = $1 AND revoked = false AND expires_at > NOW()`,
        [token]
    );
    return result.rows.length > 0;
};

// Clean up expired refresh tokens (run periodically)
export const cleanupExpiredRefreshTokens = async () => {
    const result = await query(
        `DELETE FROM refresh_tokens WHERE expires_at < NOW() OR revoked = true`
    );
    return result.rowCount;
};
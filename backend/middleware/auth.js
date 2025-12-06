import { verifyAccessToken } from '../utils/jwt.js';
import { query } from '../database/db.js';
import AppError from '../utils/AppError.js';

// Authenticate user via JWT
export const authenticate = async (req, res, next) => {
    try {
        // Get token from header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new AppError('No token provided, Please login.', 401);
        }

        const token = authHeader.split(' ')[1];

        // Verify token
        const decoded = verifyAccessToken(token);

        // Check if user still exists and is active
        const result = await query(
            'SELECT id, name, email, role, is_active FROM users WHERE id = $1',
            [decoded.id]
        );

        if (result.rows.length === 0) {
            throw new AppError('User no longer exists', 401);
        }

        const user = result.rows[0];

        if (!user.is_active) {
            throw new AppError('User account is deactivated', 401);
        }

        // Attach user to request object
        req.user = user;
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return next(new AppError('Invalid token', 401));
        }
        if (error.name === 'TokenExpiredError') {
            return next(new AppError('Token expired, Please login again', 401));
        }
        next(error);
    }
};

// Check if user has required role(s)
export const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError('Authentication required', 401));
        }

        if (!roles.includes(req.user.role)) {
            return next(
                new AppError(`Access denied. Required role: ${roles.join(' or ')}`, 403)
            );
        }

        next();
    };
};

// Check if user owns the resource or is admin
export const authorizeOwnerOrAdmin = (userIdField = 'id') => {
    return (req, res, next) => {
        const resourceUserId = req.params[userIdField];

        // Admin can access any resource
        if (req.user.role === 'admin') {
            return next();
        }

        // User can only access their own resource
        if (req.user.id.toString() !== resourceUserId) {
            return next(new AppError('You can only access your own resource', 403));
        }

        next();
    };
};

// Optional authenticate (doesn't fail if no token)
export const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.split(' ')[1];
            const decoded = verifyAccessToken(token);

            const result = await query(
                'SELECT id, name, email, role FROM users WHERE id = $1 AND is_active = true',
                [decoded.id]
            );

            if (result.rows.length > 0) {
                req.user = result.rows[0];
            }
        
        }

        next();
    } catch (error) {
        // Silently fail for optional auth
        next();
    }
};

// "Bearer ey124125hasdjfhaksd"
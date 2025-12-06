import express from 'express';
import { authenticate, authorize, authorizeOwnerOrAdmin } from '../middleware/auth.js';
import { query } from '../database/db.js';
import asyncHandler from '../utils/asyncHandler.js';
import AppError from '../utils/AppError.js';

const router = express.Router();

// All routes in this file require authentication
router.use(authenticate);

// GET /api/protected/dashboard - Any authenticated user
router.get('/dashboard', asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: `Welcome to your dashboard, ${req.user.name}!`,
        data: {
            user: req.user,
            features: ['view_profile', 'edit_profile', 'view_tasks']
        }
    });
}));

// GET /api/protected/admin - Admin only
router.get('/admin', authorize('admin'), asyncHandler(async (req, res) => {
    // Only admins can access this
    const userStats = await query(`
        SELECT
            COUNT(*) as total_users,
            COUNT(CASE WHEN role = 'admin' THEN 1 END) as admins,
            COUNT(CASE WHEN role = 'user' THEN 1 END) as regular_users,
            COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_users
        FROM users
    `);

    res.json({
        success: true,
        message: 'Admin dashboard',
        data: {
            user: req.user,
            stats: userStats.rows[0]
        }
    });
}));

// GET /api/protected/moderator - Moderator or Admin
router.get('/moderator', authorize('moderator', 'admin'), asyncHandler(async (req, res) => {
    res.json({
        success: true,
        message: 'Moderator area',
        data: {
            user: req.user,
            permissions: ['view_reports', 'moderate_content']
        }
    });
}));

// PUT /api/protected/users/:id - User can update self, Admin can update anyone
router.put('/users/:id', authorizeOwnerOrAdmin('id'), asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, email } = req.body;

    const result = await query(
        `UPDATE users
        SET name = COALESCE($1, name), email = COALESCE($2, email), updated_at = CURRENT_TIMESTAMP
        WHERE id = $3
        RETURNING id, name, email, role`,
        [name, email, id]
    );

    if (result.rows.length === 0) {
        throw new AppError('User not found', 404);
    }

    res.json({
        success: true,
        message: 'User updated',
        data: result.rows[0]
    });
}));

// DELETE /api/protected/users/:id - Admin only
router.delete('/users/:id', authorize('admin'), asyncHandler(async (req, res) => {
    const { id } = req.params;

    // Prevent admin from deleting themselves
    if (req.user.id.toString() === id) {
        throw new AppError('You cannot delete your own account', 400);
    }

    const result = await query(
        'DELETE FROM users WHERE id = $1 RETURNING id, name, email',
        [id]
    );

    if (result.rows.length === 0) {
        throw new AppError('User not found', 404);
    }

    res.json({
        success: true,
        message: 'User deleted successfully',
        data: result.rows[0]
    });
}));

// PUT /api/protected/users/:id/role - Admin only - Change user role
router.put('/users/:id/role', authorize('admin'), asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { role } = req.body;

    const validRoles = ['user', 'admin', 'moderator'];
    if (!role || !validRoles.includes(role)) {
        throw new AppError(`Role must be one of: ${validRoles.join(', ')}`);
    }

    // Prevent admin changing their own role
    if (req.user.id.toString() === id) {
        throw new AppError('You cannot change your own role', 400);
    }

    const result = await query(
        `UPDATE users SET role = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2
        RETURNING id, name, email, role`,
        [role, id]
    );

    if (result.rows.length === 0) {
        throw new AppError('User not found', 404);
    }

    res.json({
        success: true,
        message: `User role updated to ${role}`,
        data: result.rows[0]
    });
}));

// PUT /api/protected/users/:id/status - Admin only - Activate/Deactivate user
router.put('/users/:id/status', authorize('admin'), asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { is_active } = req.body;

    if (typeof is_active !== 'boolean') {
        throw new AppError('is_active must be a boolean', 400);
    }

    // Prevent admin from deactivating themselves
    if (req.user.id.toString() === id && !is_active) {
        throw new AppError('You cannot deactivate your own account', 400);
    }

    const result = await query(
        `UPDATE users SET is_active = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2
        RETURNING id, name, email, is_active`,
        [is_active, id]
    );
    
    if (result.rows.length === 0) {
        throw new AppError('User not found', 404);
    }

    // If deactivating user, revoke all their tokens
    if (!is_active) {
        const { revokeAllUserTokens } = await import('../utils/jwt.js');
        await revokeAllUserTokens(id);
    }

    res.json({
        success: true,
        message: `User ${is_active ? 'activated' : 'deactivated'} successfully`,
        data: result.rows[0]
    });
}));

export default router;
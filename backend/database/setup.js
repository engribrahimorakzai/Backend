import { query } from './db.js';

const setupDatabase = async () => {
    try {
        console.log('Setting up database with extended data...');


        // Drop existing tables (for fresh start)
        await query('DROP TABLE IF EXISTS refresh_tokens CASCADE');
        await query('DROP TABLE IF EXISTS users CASCADE');
        console.log('Dropped existing tables');

        // Create users table
        await query(`
            CREATE TABLE users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                role VARCHAR(50) DEFAULT 'user' CHECK (role IN ('user', 'admin', 'moderator')),
                is_active BOOLEAN DEFAULT TRUE,
                email_verified BOOLEAN DEFAULT false,
                last_login TIMESTAMPTZ,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        console.log('Users table created successfully');

        // Create refresh tokens table
        await query(`
            CREATE TABLE refresh_tokens (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                token text NOT NULL,
                expires_at TIMESTAMPTZ NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                revoked BOOLEAN DEFAULT false
            );
        `);
        console.log('Refresh tokens table created successfully');

        // Create index for faster token lookups
        await query('CREATE INDEX idx_refresh_tokens_token ON refresh_tokens(token)');
        await query('CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens(user_id)');
        console.log('Indexes created');

        console.log('Database setup completed successfully');
        process.exit(0);
    } catch (err) {
        console.error('Database setup failed:', err);
        process.exit(1);
    }
};

setupDatabase();
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

// Create connection pool
const pool = new Pool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_DATABASE,
    max: parseInt(process.env.DB_MAX_CONNECTIONS) || 20,
    idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT_MILLIS) || 10000,
    connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT_MILLIS) || 10000,
});

// Test connection once at startup
pool.connect()
    .then((client) => {
        console.log('Connected to the database successfully');
        client.release();
    })
    .catch((err) => {
        console.error('Database connection error:', err);
    });

pool.on('error', (err) => {
    console.error('Database error:', err);
});

// Helper function to execute queries
export const query = async (text, params) => {
    const start = Date.now();
    try {
        const result = await pool.query(text, params);
        const duration = Date.now() - start;
        
        // Log query in development environment
        if (process.env.NODE_ENV === 'development') {
            console.log(`Query executed in ${duration}ms`);
            console.log('Query:', text);
            console.log('Params:', params);
            console.log('Result:', result.rows);
        }

        return result;
    } catch (err) {
        console.error('Query execution error:', err);
        throw err;
    }
}

// Get client for transactions
export const getClient = () => pool.connect();

export default pool;
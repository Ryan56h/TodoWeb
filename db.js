const { Pool } = require('pg');

// PostgreSQL Connection String từ Neon
const connectionString = process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_9H5YgVOcauet@ep-floral-bush-a16ay0bm-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';

const pool = new Pool({
    connectionString: connectionString,
    ssl: {
        rejectUnauthorized: false
    }
});

// Test connection
pool.connect()
    .then(client => {
        console.log('✔ Connected to PostgreSQL (Neon)');
        client.release();
    })
    .catch(err => {
        console.log('❌ Database Connection Failed: ', err.message);
    });

// Helper function để thực thi query (tương thích với code cũ)
const query = async (text, params) => {
    const result = await pool.query(text, params);
    return result;
};

module.exports = {
    pool,
    query,
    // Tương thích với code cũ dùng poolPromise
    poolPromise: Promise.resolve({
        request: () => ({
            input: function () { return this; },
            query: async (sql) => await pool.query(sql),
            execute: async (procName) => {
                console.warn(`Stored procedure ${procName} không được hỗ trợ trong PostgreSQL`);
                return { recordset: [] };
            }
        })
    })
};

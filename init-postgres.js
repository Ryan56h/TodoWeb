// Script để tạo tables trong PostgreSQL (Neon)
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

const connectionString = 'postgresql://neondb_owner:npg_9H5YgVOcauet@ep-floral-bush-a16ay0bm-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';

const pool = new Pool({
    connectionString: connectionString,
    ssl: { rejectUnauthorized: false }
});

async function initDatabase() {
    console.log('🚀 Initializing PostgreSQL database...\n');

    try {
        // Đọc file schema
        const schemaPath = path.join(__dirname, 'schema-postgresql.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');

        // Thực thi schema
        await pool.query(schema);
        console.log('✅ Tables created successfully!\n');

        // Kiểm tra tables đã tạo
        const result = await pool.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            ORDER BY table_name
        `);

        console.log('📋 Tables created:');
        result.rows.forEach(row => {
            console.log(`   - ${row.table_name}`);
        });

        console.log('\n✅ Database initialization complete!');

    } catch (err) {
        console.error('❌ Error:', err.message);
    } finally {
        await pool.end();
    }
}

initDatabase();

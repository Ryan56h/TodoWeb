// Check database tables
const sql = require('mssql');

const config = {
    server: 'localhost',
    database: 'TodoManager',
    user: 'sa',
    password: 'Quockhanh3110',
    options: {
        trustServerCertificate: true
    }
};

async function checkDatabase() {
    try {
        console.log('🔍 Checking database...\n');

        const pool = await sql.connect(config);

        // Check tables
        console.log('📋 Checking tables...');
        const tables = await pool.request().query(`
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_TYPE = 'BASE TABLE' 
            ORDER BY TABLE_NAME
        `);

        console.log('Tables found:', tables.recordset.length);
        tables.recordset.forEach(t => console.log('  -', t.TABLE_NAME));

        // Check if Teams table exists
        const hasTeams = tables.recordset.some(t => t.TABLE_NAME === 'Teams');
        const hasTeamMembers = tables.recordset.some(t => t.TABLE_NAME === 'TeamMembers');

        if (!hasTeams) {
            console.log('\n❌ Teams table NOT found!');
            console.log('👉 You need to run TodoManager_Unified.sql');
            await pool.close();
            return;
        }

        if (!hasTeamMembers) {
            console.log('\n❌ TeamMembers table NOT found!');
            console.log('👉 You need to run TodoManager_Unified.sql');
            await pool.close();
            return;
        }

        console.log('\n✅ Teams and TeamMembers tables exist');

        // Check users
        console.log('\n👥 Checking users...');
        const users = await pool.request().query('SELECT UserId, FullName, Email FROM Users');
        console.log('Users found:', users.recordset.length);
        users.recordset.forEach(u => console.log(`  - ${u.FullName} (${u.Email})`));

        // Check teams
        console.log('\n🏢 Checking teams...');
        const teams = await pool.request().query('SELECT TeamId, TeamName, CreatedBy FROM Teams');
        console.log('Teams found:', teams.recordset.length);
        teams.recordset.forEach(t => console.log(`  - ${t.TeamName} (ID: ${t.TeamId})`));

        // Check team members
        console.log('\n👤 Checking team members...');
        const members = await pool.request().query(`
            SELECT tm.TeamId, t.TeamName, u.FullName, tm.Role
            FROM TeamMembers tm
            INNER JOIN Teams t ON tm.TeamId = t.TeamId
            INNER JOIN Users u ON tm.UserId = u.UserId
        `);
        console.log('Team members found:', members.recordset.length);
        members.recordset.forEach(m => console.log(`  - ${m.FullName} in ${m.TeamName} as ${m.Role}`));

        console.log('\n✅ Database check completed!');

        await pool.close();

    } catch (err) {
        console.error('❌ Error:', err.message);
    }
}

checkDatabase();

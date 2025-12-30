// Reset để test invitation lại
const sql = require('mssql');
const { poolPromise } = require('./db');

async function main() {
    try {
        const pool = await poolPromise;

        // Xóa member quockhanhknai2k5@gmail.com khỏi team 5
        console.log('🗑️ Xóa member quockhanhknai2k5@gmail.com khỏi team 5...');
        await pool.request().query(`
            DELETE FROM TeamMembers 
            WHERE TeamId = 5 
            AND UserId = (SELECT UserId FROM Users WHERE Email = 'quockhanhknai2k5@gmail.com')
        `);
        console.log('✅ Đã xóa!');

        // Reset invitation về Pending
        console.log('🔄 Reset invitations về Pending...');
        await pool.request().query(`
            UPDATE TeamInvitations 
            SET Status = 'Pending', AcceptedAt = NULL 
            WHERE InvitedEmail = 'khanhkhanhryan2005@gmail.com'
        `);
        console.log('✅ Đã reset!');

        console.log('\n🎉 Xong! Bây giờ hãy:');
        console.log('1. Đăng nhập với quockhanhknai2k5@gmail.com');
        console.log('2. Thử accept invitation');

        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
}

main();

// Script to check and optionally remove member from team
const sql = require('mssql');
const { poolPromise } = require('./db');

async function main() {
    try {
        const pool = await poolPromise;

        // Get all team members
        console.log('\n📋 TẤT CẢ TEAM MEMBERS:');
        const members = await pool.request().query(`
            SELECT tm.*, t.TeamName, u.FullName, u.Email 
            FROM TeamMembers tm
            JOIN Teams t ON tm.TeamId = t.TeamId
            JOIN Users u ON tm.UserId = u.UserId
            ORDER BY tm.TeamId, tm.JoinedAt DESC
        `);

        members.recordset.forEach(m => {
            console.log(`  Team: ${m.TeamName} (ID:${m.TeamId}) | User: ${m.FullName} (${m.Email}) | Role: ${m.Role}`);
        });

        // Get pending invitations
        console.log('\n📧 PENDING INVITATIONS:');
        const invites = await pool.request().query(`
            SELECT i.*, t.TeamName 
            FROM TeamInvitations i
            JOIN Teams t ON i.TeamId = t.TeamId
            WHERE i.Status = 'Pending'
        `);

        if (invites.recordset.length === 0) {
            console.log('  Không có pending invitations');
        } else {
            invites.recordset.forEach(i => {
                console.log(`  Team: ${i.TeamName} (ID:${i.TeamId}) | Email: ${i.InvitedEmail} | Token: ${i.Token.substring(0, 10)}...`);
            });
        }

        console.log('\n✅ Done!');
        console.log('\n💡 Để xóa member, chạy SQL:');
        console.log('   DELETE FROM TeamMembers WHERE MemberId = <ID>;');

        process.exit(0);
    } catch (err) {
        console.error('Error:', err.message);
        process.exit(1);
    }
}

main();

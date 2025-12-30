// Test script để kiểm tra Team API
require('dotenv').config();

const API_BASE = 'http://localhost:3000';

// Test data
const testEmail = 'admin@todoweb.vn';
const testPassword = 'password123';

async function test() {
    console.log('🧪 Testing Team Management API...\n');

    try {
        // 1. Login
        console.log('1️⃣ Testing login...');
        const loginRes = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: testEmail, password: testPassword })
        });

        if (!loginRes.ok) {
            console.log('❌ Login failed:', loginRes.status);
            const error = await loginRes.text();
            console.log('Error:', error);
            return;
        }

        const loginData = await loginRes.json();
        console.log('✅ Login successful');
        console.log('Token:', loginData.token.substring(0, 20) + '...');
        console.log('User:', loginData.user.FullName);

        const token = loginData.token;

        // 2. Get teams
        console.log('\n2️⃣ Testing get teams...');
        const teamsRes = await fetch(`${API_BASE}/api/teams`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!teamsRes.ok) {
            console.log('❌ Get teams failed:', teamsRes.status);
            const error = await teamsRes.text();
            console.log('Error:', error);
            return;
        }

        const teamsData = await teamsRes.json();
        console.log('✅ Get teams successful');
        console.log('Teams count:', teamsData.teams.length);

        if (teamsData.teams.length > 0) {
            console.log('First team:', teamsData.teams[0].TeamName);
            console.log('Your role:', teamsData.teams[0].Role);

            const teamId = teamsData.teams[0].TeamId;

            // 3. Get team details
            console.log('\n3️⃣ Testing get team details...');
            const teamDetailsRes = await fetch(`${API_BASE}/api/teams/${teamId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!teamDetailsRes.ok) {
                console.log('❌ Get team details failed:', teamDetailsRes.status);
                return;
            }

            const teamDetails = await teamDetailsRes.json();
            console.log('✅ Get team details successful');
            console.log('Team:', teamDetails.team.TeamName);
            console.log('Members:', teamDetails.members.length);
            console.log('Your role:', teamDetails.userRole);

            // 4. Test add member (only if Leader)
            if (teamDetails.userRole === 'Leader') {
                console.log('\n4️⃣ Testing add member...');
                console.log('⚠️  Note: This will try to add user1@todoweb.vn');
                console.log('Make sure this user exists in database!');

                const addMemberRes = await fetch(`${API_BASE}/api/teams/${teamId}/members`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        email: 'user1@todoweb.vn',
                        role: 'Member'
                    })
                });

                const addMemberData = await addMemberRes.json();

                if (!addMemberRes.ok) {
                    console.log('❌ Add member failed:', addMemberRes.status);
                    console.log('Error:', addMemberData.message);
                } else {
                    console.log('✅ Add member successful');
                    console.log('Message:', addMemberData.message);
                }
            } else {
                console.log('\n4️⃣ Skipping add member test (not a Leader)');
            }
        } else {
            console.log('⚠️  No teams found. Create a team first!');
        }

        console.log('\n✅ All tests completed!');

    } catch (error) {
        console.error('❌ Test error:', error.message);
        console.error('Stack:', error.stack);
    }
}

test();

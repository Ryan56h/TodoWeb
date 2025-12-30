// Quick test for teams API
const API_BASE = 'http://localhost:3000';

async function testTeamsAPI() {
    try {
        console.log('🧪 Testing Teams API...\n');

        // 1. Login
        console.log('1️⃣ Login...');
        const loginRes = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'admin@todoweb.vn',
                password: 'password123'
            })
        });

        if (!loginRes.ok) {
            console.log('❌ Login failed:', loginRes.status);
            return;
        }

        const loginData = await loginRes.json();
        const token = loginData.token;
        console.log('✅ Login OK\n');

        // 2. Get teams
        console.log('2️⃣ Get teams...');
        const teamsRes = await fetch(`${API_BASE}/api/teams`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        console.log('Status:', teamsRes.status);

        if (!teamsRes.ok) {
            const error = await teamsRes.text();
            console.log('❌ Get teams failed');
            console.log('Error:', error);
            return;
        }

        const teamsData = await teamsRes.json();
        console.log('✅ Get teams OK');
        console.log('Teams:', teamsData.teams.length);

        if (teamsData.teams.length > 0) {
            const team = teamsData.teams[0];
            console.log(`\nTeam: ${team.TeamName} (ID: ${team.TeamId})`);
            console.log(`Role: ${team.Role}\n`);

            // 3. Test add member endpoint
            console.log('3️⃣ Test add member endpoint...');
            console.log(`URL: POST ${API_BASE}/api/teams/${team.TeamId}/members`);

            const addRes = await fetch(`${API_BASE}/api/teams/${team.TeamId}/members`, {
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

            console.log('Status:', addRes.status);
            const addData = await addRes.json();
            console.log('Response:', addData);

            if (addRes.ok) {
                console.log('\n✅ SUCCESS! Add member works!');
            } else {
                console.log('\n❌ FAILED:', addData.message);
            }
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

testTeamsAPI();

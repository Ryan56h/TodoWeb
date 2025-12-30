// Quick test for add member endpoint
const API_BASE = 'http://localhost:3000';

async function quickTest() {
    try {
        // Login first
        console.log('1. Logging in...');
        const loginRes = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'admin@todoweb.vn',
                password: 'password123'
            })
        });

        const loginData = await loginRes.json();
        const token = loginData.token;
        console.log('✅ Login OK\n');

        // Get teams
        console.log('2. Getting teams...');
        const teamsRes = await fetch(`${API_BASE}/api/teams`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const teamsData = await teamsRes.json();
        console.log(`✅ Found ${teamsData.teams.length} teams\n`);

        if (teamsData.teams.length > 0) {
            const team = teamsData.teams[0];
            console.log(`Team: ${team.TeamName} (ID: ${team.TeamId})`);
            console.log(`Your role: ${team.Role}\n`);

            // Try to add member
            console.log('3. Testing add member endpoint...');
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

            console.log(`Status: ${addRes.status} ${addRes.statusText}`);

            const addData = await addRes.json();
            console.log('Response:', JSON.stringify(addData, null, 2));

            if (addRes.ok) {
                console.log('\n✅ SUCCESS! Member added!');
            } else {
                console.log('\n❌ FAILED!');
                console.log('Error:', addData.message);
            }
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

quickTest();

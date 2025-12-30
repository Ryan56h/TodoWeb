// Debug test
const API_BASE = 'http://localhost:3000';

async function debugTest() {
    try {
        // Login
        const loginRes = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'admin@todoweb.vn',
                password: 'password123'
            })
        });

        if (!loginRes.ok) {
            console.log('Login failed:', loginRes.status);
            const text = await loginRes.text();
            console.log('Response:', text);
            return;
        }

        const loginData = await loginRes.json();
        console.log('✅ Login successful');
        const token = loginData.token;

        // Test teams endpoint
        console.log('\nTesting GET /api/teams...');
        const teamsRes = await fetch(`${API_BASE}/api/teams`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        console.log('Status:', teamsRes.status, teamsRes.statusText);

        const teamsText = await teamsRes.text();
        console.log('Raw response:', teamsText);

        try {
            const teamsData = JSON.parse(teamsText);
            console.log('Parsed data:', JSON.stringify(teamsData, null, 2));
        } catch (e) {
            console.log('Failed to parse JSON:', e.message);
        }

    } catch (error) {
        console.error('Error:', error.message);
        console.error('Stack:', error.stack);
    }
}

debugTest();

// Simple route test
const express = require('express');
const app = express();

// Test if teams route can be loaded
try {
    const teamRoutes = require('./routes/teams');
    console.log('✅ teams.js loaded successfully');

    app.use('/api/teams', teamRoutes);
    console.log('✅ Route registered: /api/teams');

    // List all routes
    console.log('\n📋 Registered routes:');
    app._router.stack.forEach(function (r) {
        if (r.route && r.route.path) {
            console.log('  -', r.route.path);
        } else if (r.name === 'router') {
            r.handle.stack.forEach(function (route) {
                if (route.route) {
                    console.log('  -', route.route.path);
                }
            });
        }
    });

} catch (error) {
    console.error('❌ Error loading teams.js:', error.message);
    console.error('Stack:', error.stack);
}

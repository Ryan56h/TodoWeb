// Load environment variables from .env file
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const passport = require('passport');
const session = require('express-session');

// API Routes
const authRoutes = require('./auth');
const teamRoutes = require('./routes/teams');
const taskRoutes = require('./routes/tasks');
const invitationRoutes = require('./routes/invitations');

const app = express();

app.use(cors());
app.use(express.json());

// Session configuration (required for Passport)
app.use(session({
    secret: process.env.JWT_SECRET || 'your-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // Set to true in production with HTTPS
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

// API Routes
app.use('/auth', authRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/invitations', invitationRoutes);

// Debug endpoint
app.get('/api/test', (req, res) => {
    res.json({ message: 'API is working!', routes: ['teams', 'tasks'] });
});

app.use(express.static(path.join(__dirname)));
// Default route - Landing page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'landing.html'));
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
});

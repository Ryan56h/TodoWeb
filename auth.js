const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('./db');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-here';

// ---------------------- GOOGLE OAUTH STRATEGY ----------------------
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3000/auth/google/callback'
},
    async (accessToken, refreshToken, profile, done) => {
        try {
            const email = profile.emails[0].value;
            const fullName = profile.displayName;

            // Check if user exists
            const result = await pool.query('SELECT * FROM Users WHERE Email = $1', [email]);

            if (result.rows.length > 0) {
                return done(null, result.rows[0]);
            } else {
                // Create new user
                await pool.query(
                    'INSERT INTO Users (FullName, Email, PasswordHash) VALUES ($1, $2, $3)',
                    [fullName, email, '']
                );
                const newUser = await pool.query('SELECT * FROM Users WHERE Email = $1', [email]);
                return done(null, newUser.rows[0]);
            }
        } catch (err) {
            console.error('Google OAuth error:', err);
            return done(err, null);
        }
    }
));

// Serialize user for session
passport.serializeUser((user, done) => {
    done(null, user.userid);
});

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
    try {
        const result = await pool.query('SELECT * FROM Users WHERE UserId = $1', [id]);
        if (result.rows.length === 0) {
            return done(null, false);
        }
        done(null, result.rows[0]);
    } catch (err) {
        done(err, null);
    }
});

// ---------------------- REGISTER ----------------------
router.post('/register', async (req, res) => {
    try {
        const { fullName, email, password } = req.body;

        const check = await pool.query('SELECT * FROM Users WHERE Email = $1', [email]);

        if (check.rows.length > 0)
            return res.status(400).json({ message: 'Email đã tồn tại' });

        const hash = await bcrypt.hash(password, 10);

        await pool.query(
            'INSERT INTO Users (FullName, Email, PasswordHash) VALUES ($1, $2, $3)',
            [fullName, email, hash]
        );

        return res.json({ message: 'Đăng ký thành công' });

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// ---------------------- LOGIN ----------------------
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        const result = await pool.query('SELECT * FROM Users WHERE Email = $1', [email]);

        if (result.rows.length === 0)
            return res.status(400).json({ message: 'Email không tồn tại' });

        const data = result.rows[0];

        const isMatch = await bcrypt.compare(password, data.passwordhash);
        if (!isMatch) return res.status(400).json({ message: 'Sai mật khẩu' });

        const token = jwt.sign({ id: data.userid }, JWT_SECRET, { expiresIn: '7d' });

        res.json({
            message: 'Đăng nhập thành công',
            token,
            user: {
                UserId: data.userid,
                FullName: data.fullname,
                Email: data.email,
                Role: data.role
            }
        });

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// ---------------------- GET CURRENT USER ----------------------
router.get('/me', async (req, res) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({ message: 'Token không tồn tại' });
        }

        const decoded = jwt.verify(token, JWT_SECRET);

        const result = await pool.query(
            'SELECT UserId, FullName, Email, Role FROM Users WHERE UserId = $1',
            [decoded.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'User không tồn tại' });
        }

        const user = result.rows[0];
        res.json({
            user: {
                id: user.userid,
                fullName: user.fullname,
                email: user.email,
                role: user.role
            }
        });

    } catch (err) {
        console.error('Get me error:', err);
        res.status(401).json({ message: 'Token không hợp lệ' });
    }
});

// ---------------------- FORGOT PASSWORD ----------------------
router.post('/forgot-password', async (req, res) => {
    try {
        const { email } = req.body;

        const result = await pool.query('SELECT * FROM Users WHERE Email = $1', [email]);

        if (result.rows.length === 0)
            return res.status(400).json({ message: 'Email không tồn tại trong hệ thống' });

        res.json({
            message: 'Liên kết đặt lại mật khẩu đã được gửi đến email của bạn',
            note: 'Chức năng này đang phát triển'
        });

    } catch (err) {
        console.log(err);
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// ---------------------- GOOGLE OAUTH ROUTES ----------------------
router.get('/google',
    passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get('/google/callback',
    passport.authenticate('google', { failureRedirect: '/auth.html?error=google_failed' }),
    (req, res) => {
        const token = jwt.sign({ id: req.user.userid }, JWT_SECRET, { expiresIn: '7d' });
        res.redirect(`/auth.html?token=${token}&user=${encodeURIComponent(JSON.stringify({
            UserId: req.user.userid,
            FullName: req.user.fullname,
            Email: req.user.email,
            Role: req.user.role
        }))}`);
    }
);

module.exports = router;

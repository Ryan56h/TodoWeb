const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { authenticateToken } = require('../middleware/auth');
const { sendTeamInvitation, sendWelcomeEmail } = require('../services/emailService');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-here';

// ==================== SEND INVITATION (Leader only) ====================
router.post('/send', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { teamId, email, role } = req.body;

        // Check if requester is Leader
        const roleCheck = await pool.query(
            'SELECT Role FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
            [teamId, userId]
        );

        if (roleCheck.rows.length === 0 || roleCheck.rows[0].role !== 'Leader') {
            return res.status(403).json({ message: 'Chỉ Leader mới có thể gửi invitation' });
        }

        // Check if user exists
        const userCheck = await pool.query('SELECT UserId FROM Users WHERE Email = $1', [email]);

        // If user exists, check if already member
        if (userCheck.rows.length > 0) {
            const memberCheck = await pool.query(
                'SELECT * FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
                [teamId, userCheck.rows[0].userid]
            );

            if (memberCheck.rows.length > 0) {
                return res.status(400).json({ message: 'User đã là thành viên của team' });
            }
        }

        // Check if pending invitation exists
        const inviteCheck = await pool.query(
            `SELECT * FROM TeamInvitations 
             WHERE TeamId = $1 AND InvitedEmail = $2 
             AND Status = 'Pending' AND ExpiresAt > CURRENT_TIMESTAMP`,
            [teamId, email]
        );

        if (inviteCheck.rows.length > 0) {
            return res.status(400).json({ message: 'Đã có invitation pending cho email này' });
        }

        // Generate unique token
        const token = crypto.randomBytes(32).toString('hex');

        // Get team and inviter info
        const teamInfo = await pool.query('SELECT TeamName FROM Teams WHERE TeamId = $1', [teamId]);
        const inviterInfo = await pool.query('SELECT FullName FROM Users WHERE UserId = $1', [userId]);

        // Create invitation (expires in 7 days)
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);

        await pool.query(
            `INSERT INTO TeamInvitations (TeamId, InvitedEmail, InvitedBy, Role, Token, ExpiresAt)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [teamId, email, userId, role || 'Member', token, expiresAt]
        );

        // Send email
        try {
            await sendTeamInvitation({
                to: email,
                teamName: teamInfo.rows[0].teamname,
                inviterName: inviterInfo.rows[0].fullname,
                teamId: teamId,
                role: role || 'Member',
                token: token
            });
            console.log(`✅ Invitation email sent to ${email}`);
        } catch (emailError) {
            console.error('❌ Failed to send email:', emailError);
        }

        res.json({
            success: true,
            message: 'Invitation đã được gửi',
            token: token
        });

    } catch (err) {
        console.error('Send invitation error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== GET INVITATION INFO (Public) ====================
router.get('/info/:token', async (req, res) => {
    try {
        const { token } = req.params;

        const result = await pool.query(`
            SELECT 
                i.*,
                t.TeamName,
                u.FullName as InviterName
            FROM TeamInvitations i
            INNER JOIN Teams t ON i.TeamId = t.TeamId
            INNER JOIN Users u ON i.InvitedBy = u.UserId
            WHERE i.Token = $1
        `, [token]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Invitation không tồn tại' });
        }

        const invitation = result.rows[0];

        // Check if expired
        if (new Date(invitation.expiresat) < new Date()) {
            return res.status(400).json({ message: 'Invitation đã hết hạn' });
        }

        // Check if already used
        if (invitation.status !== 'Pending') {
            return res.status(400).json({ message: `Invitation đã được ${invitation.status.toLowerCase()}` });
        }

        // Check if user exists
        const userCheck = await pool.query('SELECT UserId FROM Users WHERE Email = $1', [invitation.invitedemail]);
        const userExists = userCheck.rows.length > 0;

        res.json({
            success: true,
            invitation: {
                teamId: invitation.teamid,
                teamName: invitation.teamname,
                inviterName: invitation.invitername,
                role: invitation.role,
                expiresAt: invitation.expiresat,
                invitedEmail: invitation.invitedemail,
                userExists: userExists
            }
        });

    } catch (err) {
        console.error('Get invitation info error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== ACCEPT INVITATION (Authenticated) ====================
router.post('/accept/:token', authenticateToken, async (req, res) => {
    try {
        const { token } = req.params;
        const userId = req.user.id;

        // Get invitation
        const result = await pool.query(`
            SELECT i.*, t.TeamName
            FROM TeamInvitations i
            INNER JOIN Teams t ON i.TeamId = t.TeamId
            WHERE i.Token = $1 AND i.Status = 'Pending' AND i.ExpiresAt > CURRENT_TIMESTAMP
        `, [token]);

        if (result.rows.length === 0) {
            return res.status(400).json({ message: 'Invitation không hợp lệ hoặc đã hết hạn' });
        }

        const invitation = result.rows[0];

        // Check email match
        const userResult = await pool.query('SELECT Email FROM Users WHERE UserId = $1', [userId]);
        const userEmail = userResult.rows[0]?.email;

        if (!userEmail || userEmail.toLowerCase() !== invitation.invitedemail.toLowerCase()) {
            return res.status(403).json({
                message: 'Email của bạn không khớp với email được mời',
                invitedEmail: invitation.invitedemail,
                yourEmail: userEmail
            });
        }

        // Check if already member
        const memberCheck = await pool.query(
            'SELECT * FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
            [invitation.teamid, userId]
        );

        if (memberCheck.rows.length > 0) {
            await pool.query(
                "UPDATE TeamInvitations SET Status = 'Accepted', AcceptedAt = CURRENT_TIMESTAMP WHERE Token = $1",
                [token]
            );
            return res.status(400).json({ message: 'Bạn đã là thành viên của team này' });
        }

        // Add to team
        await pool.query(
            'INSERT INTO TeamMembers (TeamId, UserId, Role) VALUES ($1, $2, $3)',
            [invitation.teamid, userId, invitation.role]
        );

        // Update invitation status
        await pool.query(
            "UPDATE TeamInvitations SET Status = 'Accepted', AcceptedAt = CURRENT_TIMESTAMP WHERE Token = $1",
            [token]
        );

        // Generate new token
        const newToken = jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: '7d' });

        res.json({
            success: true,
            message: `Bạn đã tham gia team "${invitation.teamname}" thành công!`,
            teamId: invitation.teamid,
            role: invitation.role,
            token: newToken
        });

    } catch (err) {
        console.error('Accept invitation error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== ACCEPT INVITATION (Public - Auto create account) ====================
router.post('/accept-public/:token', async (req, res) => {
    try {
        const { token } = req.params;

        // Get invitation
        const result = await pool.query(`
            SELECT i.*, t.TeamName
            FROM TeamInvitations i
            INNER JOIN Teams t ON i.TeamId = t.TeamId
            WHERE i.Token = $1 AND i.Status = 'Pending' AND i.ExpiresAt > CURRENT_TIMESTAMP
        `, [token]);

        if (result.rows.length === 0) {
            return res.status(400).json({ message: 'Invitation không hợp lệ hoặc đã hết hạn' });
        }

        const invitation = result.rows[0];

        // Check if user exists
        const userCheck = await pool.query('SELECT * FROM Users WHERE Email = $1', [invitation.invitedemail]);

        let userId;
        let isNewUser = false;
        let generatedPassword = null;

        if (userCheck.rows.length === 0) {
            // Create new user
            isNewUser = true;
            generatedPassword = crypto.randomBytes(8).toString('hex');
            const hashedPassword = await bcrypt.hash(generatedPassword, 10);

            const userResult = await pool.query(
                'INSERT INTO Users (FullName, Email, PasswordHash) VALUES ($1, $2, $3) RETURNING UserId',
                [invitation.invitedemail.split('@')[0], invitation.invitedemail, hashedPassword]
            );
            userId = userResult.rows[0].userid;

            // Send welcome email
            try {
                await sendWelcomeEmail({
                    to: invitation.invitedemail,
                    fullName: invitation.invitedemail.split('@')[0],
                    password: generatedPassword,
                    teamName: invitation.teamname
                });
            } catch (emailErr) {
                console.error('Failed to send welcome email:', emailErr);
            }
        } else {
            userId = userCheck.rows[0].userid;
        }

        // Check if already member
        const memberCheck = await pool.query(
            'SELECT * FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
            [invitation.teamid, userId]
        );

        if (memberCheck.rows.length > 0) {
            await pool.query(
                "UPDATE TeamInvitations SET Status = 'Accepted', AcceptedAt = CURRENT_TIMESTAMP WHERE Token = $1",
                [token]
            );
            return res.status(400).json({ message: 'Bạn đã là thành viên của team này' });
        }

        // Add to team
        await pool.query(
            'INSERT INTO TeamMembers (TeamId, UserId, Role) VALUES ($1, $2, $3)',
            [invitation.teamid, userId, invitation.role]
        );

        // Update invitation
        await pool.query(
            "UPDATE TeamInvitations SET Status = 'Accepted', AcceptedAt = CURRENT_TIMESTAMP WHERE Token = $1",
            [token]
        );

        // Generate JWT
        const jwtToken = jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: '7d' });

        res.json({
            success: true,
            message: `Bạn đã tham gia team "${invitation.teamname}" thành công!`,
            isNewUser,
            token: jwtToken,
            user: {
                UserId: userId,
                Email: invitation.invitedemail
            }
        });

    } catch (err) {
        console.error('Accept public invitation error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== REJECT INVITATION ====================
router.post('/reject/:token', async (req, res) => {
    try {
        const { token } = req.params;

        const result = await pool.query(
            "UPDATE TeamInvitations SET Status = 'Rejected' WHERE Token = $1 AND Status = 'Pending' RETURNING *",
            [token]
        );

        if (result.rows.length === 0) {
            return res.status(400).json({ message: 'Invitation không tìm thấy hoặc đã được xử lý' });
        }

        res.json({
            success: true,
            message: 'Đã từ chối invitation'
        });

    } catch (err) {
        console.error('Reject invitation error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== GET TEAM INVITATIONS (Leader only) ====================
router.get('/team/:teamId', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const teamId = req.params.teamId;

        // Check if user is Leader
        const roleCheck = await pool.query(
            'SELECT Role FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
            [teamId, userId]
        );

        if (roleCheck.rows.length === 0 || roleCheck.rows[0].role !== 'Leader') {
            return res.status(403).json({ message: 'Chỉ Leader mới có thể xem invitations' });
        }

        const result = await pool.query(`
            SELECT i.*, u.FullName as InviterName
            FROM TeamInvitations i
            INNER JOIN Users u ON i.InvitedBy = u.UserId
            WHERE i.TeamId = $1
            ORDER BY i.CreatedAt DESC
        `, [teamId]);

        res.json({
            success: true,
            invitations: result.rows.map(i => ({
                InvitationId: i.invitationid,
                InvitedEmail: i.invitedemail,
                Role: i.role,
                Status: i.status,
                CreatedAt: i.createdat,
                ExpiresAt: i.expiresat,
                InviterName: i.invitername
            }))
        });

    } catch (err) {
        console.error('Get team invitations error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

module.exports = router;

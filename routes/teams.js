const express = require('express');
const { pool } = require('../db');
const { authenticateToken } = require('../middleware/auth');
const { sendTeamInvitation } = require('../services/emailService');

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);

// ==================== GET ALL TEAMS OF USER ====================
router.get('/', async (req, res) => {
    try {
        const userId = req.user.id;

        const result = await pool.query(`
            SELECT 
                t.TeamId,
                t.TeamName,
                t.Description,
                t.CreatedBy,
                tm.Role,
                tm.JoinedAt,
                (SELECT COUNT(*) FROM TeamMembers WHERE TeamId = t.TeamId) AS MemberCount,
                (SELECT COUNT(*) FROM Tasks WHERE TeamId = t.TeamId AND Status != 'Completed') AS ActiveTasks,
                (SELECT COUNT(*) FROM Tasks WHERE TeamId = t.TeamId AND Status = 'Completed') AS CompletedTasks
            FROM Teams t
            INNER JOIN TeamMembers tm ON t.TeamId = tm.TeamId
            WHERE tm.UserId = $1
            ORDER BY t.TeamName
        `, [userId]);

        res.json({
            success: true,
            teams: result.rows.map(r => ({
                TeamId: r.teamid,
                TeamName: r.teamname,
                Description: r.description,
                CreatedBy: r.createdby,
                Role: r.role,
                JoinedAt: r.joinedat,
                MemberCount: parseInt(r.membercount),
                ActiveTasks: parseInt(r.activetasks),
                CompletedTasks: parseInt(r.completedtasks)
            }))
        });
    } catch (err) {
        console.error('Get teams error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== GET TEAM DETAILS ====================
router.get('/:teamId', async (req, res) => {
    try {
        const userId = req.user.id;
        const teamId = req.params.teamId;

        // Check if user is member
        const memberCheck = await pool.query(
            'SELECT * FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
            [teamId, userId]
        );

        if (memberCheck.rows.length === 0) {
            return res.status(403).json({ message: 'Bạn không phải thành viên của team này' });
        }

        // Get team info
        const team = await pool.query('SELECT * FROM Teams WHERE TeamId = $1', [teamId]);

        // Get members
        const members = await pool.query(`
            SELECT 
                tm.MemberId,
                tm.TeamId,
                t.TeamName,
                tm.UserId,
                u.FullName,
                u.Email,
                tm.Role,
                tm.JoinedAt
            FROM TeamMembers tm
            INNER JOIN Teams t ON tm.TeamId = t.TeamId
            INNER JOIN Users u ON tm.UserId = u.UserId
            WHERE tm.TeamId = $1
        `, [teamId]);

        res.json({
            success: true,
            team: team.rows[0] ? {
                TeamId: team.rows[0].teamid,
                TeamName: team.rows[0].teamname,
                Description: team.rows[0].description,
                CreatedBy: team.rows[0].createdby,
                CreatedAt: team.rows[0].createdat
            } : null,
            members: members.rows.map(m => ({
                MemberId: m.memberid,
                TeamId: m.teamid,
                TeamName: m.teamname,
                UserId: m.userid,
                FullName: m.fullname,
                Email: m.email,
                Role: m.role,
                JoinedAt: m.joinedat
            })),
            userRole: memberCheck.rows[0].role
        });
    } catch (err) {
        console.error('Get team details error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== CREATE NEW TEAM ====================
router.post('/', async (req, res) => {
    try {
        const userId = req.user.id;
        const { teamName, description } = req.body;

        if (!teamName) {
            return res.status(400).json({ message: 'Tên team là bắt buộc' });
        }

        // Create team
        const teamResult = await pool.query(
            'INSERT INTO Teams (TeamName, Description, CreatedBy) VALUES ($1, $2, $3) RETURNING TeamId',
            [teamName, description || '', userId]
        );

        const teamId = teamResult.rows[0].teamid;

        // Add creator as Leader
        await pool.query(
            'INSERT INTO TeamMembers (TeamId, UserId, Role) VALUES ($1, $2, $3)',
            [teamId, userId, 'Leader']
        );

        res.json({
            success: true,
            message: 'Tạo team thành công',
            teamId: teamId
        });
    } catch (err) {
        console.error('Create team error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== UPDATE TEAM ====================
router.put('/:teamId', async (req, res) => {
    try {
        const userId = req.user.id;
        const teamId = req.params.teamId;
        const { teamName, description } = req.body;

        // Check if user is Leader
        const roleCheck = await pool.query(
            'SELECT Role FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
            [teamId, userId]
        );

        if (roleCheck.rows.length === 0 || roleCheck.rows[0].role !== 'Leader') {
            return res.status(403).json({ message: 'Chỉ Leader mới có thể sửa thông tin team' });
        }

        await pool.query(
            'UPDATE Teams SET TeamName = $1, Description = $2 WHERE TeamId = $3',
            [teamName, description, teamId]
        );

        res.json({
            success: true,
            message: 'Cập nhật team thành công'
        });
    } catch (err) {
        console.error('Update team error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== DELETE TEAM ====================
router.delete('/:teamId', async (req, res) => {
    try {
        const userId = req.user.id;
        const teamId = req.params.teamId;

        // Check if user is Leader
        const roleCheck = await pool.query(
            'SELECT Role FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
            [teamId, userId]
        );

        if (roleCheck.rows.length === 0 || roleCheck.rows[0].role !== 'Leader') {
            return res.status(403).json({ message: 'Chỉ Leader mới có thể xóa team' });
        }

        await pool.query('DELETE FROM Teams WHERE TeamId = $1', [teamId]);

        res.json({
            success: true,
            message: 'Xóa team thành công'
        });
    } catch (err) {
        console.error('Delete team error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== REMOVE MEMBER FROM TEAM ====================
router.delete('/:teamId/members/:memberId', async (req, res) => {
    try {
        const userId = req.user.id;
        const teamId = req.params.teamId;
        const memberId = req.params.memberId;

        // Check if requester is Leader
        const roleCheck = await pool.query(
            'SELECT Role FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
            [teamId, userId]
        );

        if (roleCheck.rows.length === 0 || roleCheck.rows[0].role !== 'Leader') {
            return res.status(403).json({ message: 'Chỉ Leader mới có thể xóa thành viên' });
        }

        // Cannot remove yourself if you're the only leader
        if (parseInt(memberId) === userId) {
            const leaderCount = await pool.query(
                "SELECT COUNT(*) as count FROM TeamMembers WHERE TeamId = $1 AND Role = 'Leader'",
                [teamId]
            );

            if (parseInt(leaderCount.rows[0].count) <= 1) {
                return res.status(400).json({ message: 'Không thể xóa Leader duy nhất của team' });
            }
        }

        // Remove member
        await pool.query(
            'DELETE FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
            [teamId, memberId]
        );

        res.json({
            success: true,
            message: 'Xóa thành viên thành công'
        });
    } catch (err) {
        console.error('Remove member error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== CHANGE MEMBER ROLE ====================
router.put('/:teamId/members/:memberId/role', async (req, res) => {
    try {
        const userId = req.user.id;
        const teamId = req.params.teamId;
        const memberId = req.params.memberId;
        const { role } = req.body;

        // Check if requester is Leader
        const roleCheck = await pool.query(
            'SELECT Role FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
            [teamId, userId]
        );

        if (roleCheck.rows.length === 0 || roleCheck.rows[0].role !== 'Leader') {
            return res.status(403).json({ message: 'Chỉ Leader mới có thể thay đổi role' });
        }

        await pool.query(
            'UPDATE TeamMembers SET Role = $1 WHERE TeamId = $2 AND UserId = $3',
            [role, teamId, memberId]
        );

        res.json({
            success: true,
            message: 'Cập nhật role thành công'
        });
    } catch (err) {
        console.error('Change role error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

module.exports = router;

const express = require('express');
const { pool } = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Apply authentication middleware
router.use(authenticateToken);

// ==================== GET MY TASKS ====================
router.get('/my', async (req, res) => {
    try {
        const userId = req.user.id;
        const includeCompleted = req.query.includeCompleted === 'true';

        let query = `
            SELECT 
                t.*,
                CASE WHEN t.TeamId IS NULL THEN 'Personal' ELSE tm.TeamName END AS TeamName,
                u1.FullName AS AssignedToName,
                u2.FullName AS AssignedByName
            FROM Tasks t
            LEFT JOIN Teams tm ON t.TeamId = tm.TeamId
            INNER JOIN Users u1 ON t.AssignedTo = u1.UserId
            LEFT JOIN Users u2 ON t.AssignedBy = u2.UserId
            WHERE t.AssignedTo = $1
        `;

        if (!includeCompleted) {
            query += " AND t.Status != 'Completed'";
        }

        query += ` ORDER BY 
            CASE t.Priority 
                WHEN 'Urgent' THEN 1
                WHEN 'High' THEN 2
                WHEN 'Medium' THEN 3
                WHEN 'Low' THEN 4
            END,
            t.DueDate ASC NULLS LAST,
            t.CreatedAt DESC
        `;

        const result = await pool.query(query, [userId]);

        res.json({
            success: true,
            tasks: result.rows.map(t => ({
                TaskId: t.taskid,
                TeamId: t.teamid,
                TeamName: t.teamname,
                Title: t.title,
                Description: t.description,
                Status: t.status,
                Priority: t.priority,
                DueDate: t.duedate,
                CreatedAt: t.createdat,
                UpdatedAt: t.updatedat,
                CompletedAt: t.completedat,
                AssignedTo: t.assignedto,
                AssignedToName: t.assignedtoname,
                AssignedBy: t.assignedby,
                AssignedByName: t.assignedbyname
            }))
        });
    } catch (err) {
        console.error('Get my tasks error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== GET TEAM TASKS ====================
router.get('/team/:teamId', async (req, res) => {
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

        const result = await pool.query(`
            SELECT 
                t.*,
                tm.TeamName,
                u1.FullName AS AssignedToName,
                u1.Email AS AssignedToEmail,
                u2.FullName AS AssignedByName,
                u2.Email AS AssignedByEmail
            FROM Tasks t
            LEFT JOIN Teams tm ON t.TeamId = tm.TeamId
            INNER JOIN Users u1 ON t.AssignedTo = u1.UserId
            LEFT JOIN Users u2 ON t.AssignedBy = u2.UserId
            WHERE t.TeamId = $1
            ORDER BY 
                CASE t.Priority 
                    WHEN 'Urgent' THEN 1
                    WHEN 'High' THEN 2
                    WHEN 'Medium' THEN 3
                    WHEN 'Low' THEN 4
                END,
                t.DueDate ASC NULLS LAST,
                t.CreatedAt DESC
        `, [teamId]);

        res.json({
            success: true,
            tasks: result.rows.map(t => ({
                TaskId: t.taskid,
                TeamId: t.teamid,
                TeamName: t.teamname,
                Title: t.title,
                Description: t.description,
                Status: t.status,
                Priority: t.priority,
                DueDate: t.duedate,
                CreatedAt: t.createdat,
                UpdatedAt: t.updatedat,
                CompletedAt: t.completedat,
                AssignedTo: t.assignedto,
                AssignedToName: t.assignedtoname,
                AssignedToEmail: t.assignedtoemail,
                AssignedBy: t.assignedby,
                AssignedByName: t.assignedbyname,
                AssignedByEmail: t.assignedbyemail
            }))
        });
    } catch (err) {
        console.error('Get team tasks error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== CREATE TASK ====================
router.post('/', async (req, res) => {
    try {
        const userId = req.user.id;
        const { teamId, title, description, assignedTo, priority, dueDate } = req.body;

        if (!title) {
            return res.status(400).json({ message: 'Tiêu đề task là bắt buộc' });
        }

        // If team task, check permissions
        if (teamId) {
            const roleCheck = await pool.query(
                'SELECT Role FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
                [teamId, userId]
            );

            if (roleCheck.rows.length === 0) {
                return res.status(403).json({ message: 'Bạn không phải thành viên của team này' });
            }

            // Only Leader can assign to others
            if (assignedTo && assignedTo !== userId && roleCheck.rows[0].role !== 'Leader') {
                return res.status(403).json({ message: 'Chỉ Leader mới có thể giao việc cho người khác' });
            }
        }

        // Create task
        const result = await pool.query(
            `INSERT INTO Tasks (TeamId, Title, Description, AssignedTo, AssignedBy, Priority, DueDate)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING TaskId`,
            [
                teamId || null,
                title,
                description || '',
                assignedTo || userId,
                assignedTo && assignedTo !== userId ? userId : null,
                priority || 'Medium',
                dueDate || null
            ]
        );

        res.json({
            success: true,
            message: 'Tạo task thành công',
            taskId: result.rows[0].taskid
        });
    } catch (err) {
        console.error('Create task error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== UPDATE TASK ====================
router.put('/:taskId', async (req, res) => {
    try {
        const userId = req.user.id;
        const taskId = req.params.taskId;
        const { title, description, priority, dueDate, status, assignedTo } = req.body;

        // Get task info
        const taskInfo = await pool.query('SELECT * FROM Tasks WHERE TaskId = $1', [taskId]);

        if (taskInfo.rows.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy task' });
        }

        const task = taskInfo.rows[0];

        // Check permissions
        if (task.teamid) {
            const roleCheck = await pool.query(
                'SELECT Role FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
                [task.teamid, userId]
            );

            if (roleCheck.rows.length === 0) {
                return res.status(403).json({ message: 'Bạn không có quyền sửa task này' });
            }

            if (task.assignedto !== userId && roleCheck.rows[0].role !== 'Leader') {
                return res.status(403).json({ message: 'Chỉ người được giao hoặc Leader mới có thể sửa task' });
            }
        } else {
            if (task.assignedto !== userId) {
                return res.status(403).json({ message: 'Bạn không có quyền sửa task này' });
            }
        }

        // Update task
        await pool.query(
            `UPDATE Tasks 
             SET Title = $1,
                 Description = $2,
                 Priority = $3,
                 DueDate = $4,
                 Status = $5,
                 AssignedTo = $6,
                 CompletedAt = CASE WHEN $5 = 'Completed' THEN CURRENT_TIMESTAMP ELSE NULL END,
                 UpdatedAt = CURRENT_TIMESTAMP
             WHERE TaskId = $7`,
            [
                title || task.title,
                description !== undefined ? description : task.description,
                priority || task.priority,
                dueDate !== undefined ? dueDate : task.duedate,
                status || task.status,
                assignedTo || task.assignedto,
                taskId
            ]
        );

        res.json({
            success: true,
            message: 'Cập nhật task thành công'
        });
    } catch (err) {
        console.error('Update task error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== UPDATE TASK STATUS ====================
router.put('/:taskId/status', async (req, res) => {
    try {
        const userId = req.user.id;
        const taskId = req.params.taskId;
        const { status } = req.body;

        // Get task
        const taskInfo = await pool.query('SELECT * FROM Tasks WHERE TaskId = $1', [taskId]);

        if (taskInfo.rows.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy task' });
        }

        const task = taskInfo.rows[0];

        // Only assigned person can update status
        if (task.assignedto !== userId) {
            return res.status(403).json({ message: 'Chỉ người được giao mới có thể cập nhật trạng thái' });
        }

        await pool.query(
            `UPDATE Tasks 
             SET Status = $1,
                 CompletedAt = CASE WHEN $1 = 'Completed' THEN CURRENT_TIMESTAMP ELSE NULL END,
                 UpdatedAt = CURRENT_TIMESTAMP
             WHERE TaskId = $2`,
            [status, taskId]
        );

        res.json({
            success: true,
            message: 'Cập nhật trạng thái thành công'
        });
    } catch (err) {
        console.error('Update status error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== DELETE TASK ====================
router.delete('/:taskId', async (req, res) => {
    try {
        const userId = req.user.id;
        const taskId = req.params.taskId;

        // Get task
        const taskInfo = await pool.query('SELECT * FROM Tasks WHERE TaskId = $1', [taskId]);

        if (taskInfo.rows.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy task' });
        }

        const task = taskInfo.rows[0];

        // Check permissions
        if (task.teamid) {
            const roleCheck = await pool.query(
                'SELECT Role FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
                [task.teamid, userId]
            );

            if (roleCheck.rows.length === 0) {
                return res.status(403).json({ message: 'Bạn không có quyền xóa task này' });
            }

            if (task.assignedby !== userId && roleCheck.rows[0].role !== 'Leader') {
                return res.status(403).json({ message: 'Chỉ người tạo hoặc Leader mới có thể xóa task' });
            }
        } else {
            if (task.assignedto !== userId) {
                return res.status(403).json({ message: 'Bạn không có quyền xóa task này' });
            }
        }

        await pool.query('DELETE FROM Tasks WHERE TaskId = $1', [taskId]);

        res.json({
            success: true,
            message: 'Xóa task thành công'
        });
    } catch (err) {
        console.error('Delete task error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== ADD COMMENT ====================
router.post('/:taskId/comments', async (req, res) => {
    try {
        const userId = req.user.id;
        const taskId = req.params.taskId;
        const { comment } = req.body;

        if (!comment) {
            return res.status(400).json({ message: 'Nội dung comment là bắt buộc' });
        }

        const taskInfo = await pool.query('SELECT TeamId FROM Tasks WHERE TaskId = $1', [taskId]);

        if (taskInfo.rows.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy task' });
        }

        const teamId = taskInfo.rows[0].teamid;

        if (teamId) {
            const memberCheck = await pool.query(
                'SELECT * FROM TeamMembers WHERE TeamId = $1 AND UserId = $2',
                [teamId, userId]
            );

            if (memberCheck.rows.length === 0) {
                return res.status(403).json({ message: 'Bạn không có quyền comment vào task này' });
            }
        }

        await pool.query(
            'INSERT INTO TaskComments (TaskId, UserId, CommentText) VALUES ($1, $2, $3)',
            [taskId, userId, comment]
        );

        res.json({
            success: true,
            message: 'Thêm comment thành công'
        });
    } catch (err) {
        console.error('Add comment error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

// ==================== GET COMMENTS ====================
router.get('/:taskId/comments', async (req, res) => {
    try {
        const taskId = req.params.taskId;

        const result = await pool.query(`
            SELECT 
                c.CommentId,
                c.CommentText,
                c.CreatedAt,
                u.FullName,
                u.Email
            FROM TaskComments c
            INNER JOIN Users u ON c.UserId = u.UserId
            WHERE c.TaskId = $1
            ORDER BY c.CreatedAt DESC
        `, [taskId]);

        res.json({
            success: true,
            comments: result.rows.map(c => ({
                CommentId: c.commentid,
                CommentText: c.commenttext,
                CreatedAt: c.createdat,
                FullName: c.fullname,
                Email: c.email
            }))
        });
    } catch (err) {
        console.error('Get comments error:', err);
        res.status(500).json({ message: 'Lỗi server', error: err.message });
    }
});

module.exports = router;

-- =============================================
-- TodoWeb - Unified Database Schema
-- Version: 2.0 - Team Management
-- =============================================

-- Xóa database cũ nếu tồn tại (CẨNTHẬN: Sẽ mất data!)
-- DROP DATABASE IF EXISTS TodoManager;
-- GO

CREATE DATABASE TodoManager;
GO

USE TodoManager;
GO

-- =============================================
-- 1. BẢNG USERS (Người dùng)
-- =============================================
CREATE TABLE Users (
    UserId INT IDENTITY(1,1) PRIMARY KEY,
    FullName NVARCHAR(100) NOT NULL,
    Email NVARCHAR(100) UNIQUE NOT NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    Role NVARCHAR(20) DEFAULT 'User' CHECK (Role IN ('Admin', 'User')),
    CreatedAt DATETIME DEFAULT GETDATE()
);

-- =============================================
-- 2. BẢNG TEAMS (Nhóm làm việc)
-- =============================================
CREATE TABLE Teams (
    TeamId INT PRIMARY KEY IDENTITY(1,1),
    TeamName NVARCHAR(100) NOT NULL,
    Description NVARCHAR(500),
    CreatedBy INT NOT NULL,
    CreatedAt DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (CreatedBy) REFERENCES Users(UserId)
);

-- =============================================
-- 3. BẢNG TEAM MEMBERS (Thành viên nhóm)
-- =============================================
CREATE TABLE TeamMembers (
    MemberId INT PRIMARY KEY IDENTITY(1,1),
    TeamId INT NOT NULL,
    UserId INT NOT NULL,
    Role NVARCHAR(20) NOT NULL DEFAULT 'Member' CHECK (Role IN ('Leader', 'Member')),
    JoinedAt DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (TeamId) REFERENCES Teams(TeamId) ON DELETE CASCADE,
    FOREIGN KEY (UserId) REFERENCES Users(UserId),
    UNIQUE(TeamId, UserId) -- Một user chỉ có 1 role trong 1 team
);

-- =============================================
-- 4. BẢNG TASKS (Công việc)
-- Hỗ trợ cả personal tasks và team tasks
-- =============================================
CREATE TABLE Tasks (
    TaskId INT PRIMARY KEY IDENTITY(1,1),
    TeamId INT NULL,                    -- NULL = personal task, NOT NULL = team task
    Title NVARCHAR(500) NOT NULL,
    Description NVARCHAR(2000),
    AssignedTo INT NOT NULL,            -- Người được giao việc
    AssignedBy INT NULL,                -- Người giao việc (NULL = tự tạo)
    Status NVARCHAR(20) DEFAULT 'Pending' CHECK (Status IN ('Pending', 'InProgress', 'Completed')),
    Priority NVARCHAR(20) DEFAULT 'Medium' CHECK (Priority IN ('Low', 'Medium', 'High', 'Urgent')),
    DueDate DATETIME NULL,
    CreatedAt DATETIME DEFAULT GETDATE(),
    UpdatedAt DATETIME DEFAULT GETDATE(),
    CompletedAt DATETIME NULL,
    FOREIGN KEY (TeamId) REFERENCES Teams(TeamId) ON DELETE CASCADE,
    FOREIGN KEY (AssignedTo) REFERENCES Users(UserId),
    FOREIGN KEY (AssignedBy) REFERENCES Users(UserId)
);

-- =============================================
-- 5. BẢNG TASK COMMENTS (Bình luận)
-- =============================================
CREATE TABLE TaskComments (
    CommentId INT PRIMARY KEY IDENTITY(1,1),
    TaskId INT NOT NULL,
    UserId INT NOT NULL,
    CommentText NVARCHAR(1000) NOT NULL,
    CreatedAt DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (TaskId) REFERENCES Tasks(TaskId) ON DELETE CASCADE,
    FOREIGN KEY (UserId) REFERENCES Users(UserId)
);

-- =============================================
-- 6. BẢNG ACTIVITY LOGS (Nhật ký hoạt động)
-- =============================================
CREATE TABLE ActivityLogs (
    LogId INT IDENTITY(1,1) PRIMARY KEY,
    UserId INT NOT NULL,
    Action NVARCHAR(255) NOT NULL,
    Details NVARCHAR(MAX),
    CreatedAt DATETIME DEFAULT GETDATE(),
    FOREIGN KEY (UserId) REFERENCES Users(UserId)
);

-- =============================================
-- 7. INDEXES (Tối ưu performance)
-- =============================================
CREATE INDEX IX_TeamMembers_TeamId ON TeamMembers(TeamId);
CREATE INDEX IX_TeamMembers_UserId ON TeamMembers(UserId);
CREATE INDEX IX_Tasks_TeamId ON Tasks(TeamId);
CREATE INDEX IX_Tasks_AssignedTo ON Tasks(AssignedTo);
CREATE INDEX IX_Tasks_AssignedBy ON Tasks(AssignedBy);
CREATE INDEX IX_Tasks_Status ON Tasks(Status);
CREATE INDEX IX_Tasks_DueDate ON Tasks(DueDate);
CREATE INDEX IX_TaskComments_TaskId ON TaskComments(TaskId);
CREATE INDEX IX_ActivityLogs_UserId ON ActivityLogs(UserId);

-- =============================================
-- 8. VIEWS (Truy vấn dễ dàng)
-- =============================================
GO
CREATE VIEW vw_TeamTasks AS
SELECT 
    t.TaskId,
    t.TeamId,
    tm.TeamName,
    t.Title,
    t.Description,
    t.Status,
    t.Priority,
    t.DueDate,
    t.CreatedAt,
    t.UpdatedAt,
    t.CompletedAt,
    u1.UserId AS AssignedToId,
    u1.FullName AS AssignedToName,
    u1.Email AS AssignedToEmail,
    u2.UserId AS AssignedById,
    u2.FullName AS AssignedByName,
    u2.Email AS AssignedByEmail
FROM Tasks t
LEFT JOIN Teams tm ON t.TeamId = tm.TeamId
INNER JOIN Users u1 ON t.AssignedTo = u1.UserId
LEFT JOIN Users u2 ON t.AssignedBy = u2.UserId;
GO

CREATE VIEW vw_TeamMembers AS
SELECT 
    tm.MemberId,
    tm.TeamId,
    t.TeamName,
    tm.UserId,
    u.FullName,
    u.Email,
    tm.Role,
    tm.JoinedAt,
    (SELECT COUNT(*) FROM Tasks WHERE TeamId = tm.TeamId AND AssignedTo = tm.UserId AND Status != 'Completed') AS ActiveTasks
FROM TeamMembers tm
INNER JOIN Teams t ON tm.TeamId = t.TeamId
INNER JOIN Users u ON tm.UserId = u.UserId;
GO

CREATE VIEW vw_UserTasks AS
SELECT 
    t.TaskId,
    t.TeamId,
    CASE 
        WHEN t.TeamId IS NULL THEN N'Personal'
        ELSE tm.TeamName
    END AS TeamName,
    t.Title,
    t.Description,
    t.Status,
    t.Priority,
    t.DueDate,
    t.CreatedAt,
    t.CompletedAt,
    t.AssignedTo,
    u1.FullName AS AssignedToName,
    t.AssignedBy,
    u2.FullName AS AssignedByName
FROM Tasks t
LEFT JOIN Teams tm ON t.TeamId = tm.TeamId
INNER JOIN Users u1 ON t.AssignedTo = u1.UserId
LEFT JOIN Users u2 ON t.AssignedBy = u2.UserId;
GO

-- =============================================
-- 9. STORED PROCEDURES
-- =============================================

-- Get all teams của một user
GO
CREATE PROCEDURE sp_GetUserTeams
    @UserId INT
AS
BEGIN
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
    WHERE tm.UserId = @UserId
    ORDER BY t.TeamName;
END;
GO

-- Get all tasks của một team
GO
CREATE PROCEDURE sp_GetTeamTasks
    @TeamId INT,
    @UserId INT
AS
BEGIN
    -- Check if user is member of this team
    IF NOT EXISTS (SELECT 1 FROM TeamMembers WHERE TeamId = @TeamId AND UserId = @UserId)
    BEGIN
        RAISERROR('User is not a member of this team', 16, 1);
        RETURN;
    END

    -- Get all tasks of the team
    SELECT * FROM vw_TeamTasks
    WHERE TeamId = @TeamId
    ORDER BY 
        CASE Priority 
            WHEN 'Urgent' THEN 1
            WHEN 'High' THEN 2
            WHEN 'Medium' THEN 3
            WHEN 'Low' THEN 4
        END,
        DueDate ASC,
        CreatedAt DESC;
END;
GO

-- Get all tasks của một user (cả personal và team)
GO
CREATE PROCEDURE sp_GetUserTasks
    @UserId INT,
    @IncludeCompleted BIT = 0
AS
BEGIN
    SELECT * FROM vw_UserTasks
    WHERE AssignedTo = @UserId
    AND (@IncludeCompleted = 1 OR Status != 'Completed')
    ORDER BY 
        CASE Priority 
            WHEN 'Urgent' THEN 1
            WHEN 'High' THEN 2
            WHEN 'Medium' THEN 3
            WHEN 'Low' THEN 4
        END,
        DueDate ASC,
        CreatedAt DESC;
END;
GO

-- Assign task to member (chỉ Leader mới được gọi)
GO
CREATE PROCEDURE sp_AssignTask
    @TaskId INT,
    @AssignedTo INT,
    @AssignedBy INT
AS
BEGIN
    DECLARE @TeamId INT;
    DECLARE @AssignerRole NVARCHAR(20);

    -- Get team of this task
    SELECT @TeamId = TeamId FROM Tasks WHERE TaskId = @TaskId;

    -- Check if assigner is Leader
    SELECT @AssignerRole = Role 
    FROM TeamMembers 
    WHERE TeamId = @TeamId AND UserId = @AssignedBy;

    IF @AssignerRole != 'Leader'
    BEGIN
        RAISERROR('Only team leader can assign tasks', 16, 1);
        RETURN;
    END

    -- Check if assignee is member of team
    IF NOT EXISTS (SELECT 1 FROM TeamMembers WHERE TeamId = @TeamId AND UserId = @AssignedTo)
    BEGIN
        RAISERROR('Assignee is not a member of this team', 16, 1);
        RETURN;
    END

    -- Update task
    UPDATE Tasks
    SET AssignedTo = @AssignedTo,
        AssignedBy = @AssignedBy,
        UpdatedAt = GETDATE()
    WHERE TaskId = @TaskId;

    -- Log activity
    INSERT INTO ActivityLogs (UserId, Action, Details)
    VALUES (@AssignedBy, 'Assign Task', 'TaskId: ' + CAST(@TaskId AS NVARCHAR) + ', AssignedTo: ' + CAST(@AssignedTo AS NVARCHAR));
END;
GO

-- =============================================
-- 10. SAMPLE DATA (Để test)
-- =============================================

-- Thêm user mẫu (password: "password123" đã hash)
INSERT INTO Users (FullName, Email, PasswordHash, Role) 
VALUES 
(N'Nguyễn Văn A', 'admin@todoweb.vn', '$2a$10$rQZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ', 'Admin'),
(N'Trần Thị B', 'user1@todoweb.vn', '$2a$10$rQZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ', 'User'),
(N'Lê Văn C', 'user2@todoweb.vn', '$2a$10$rQZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ9vXqZ', 'User');

-- Tạo team mẫu
INSERT INTO Teams (TeamName, Description, CreatedBy) 
VALUES 
(N'Development Team', N'Đội phát triển sản phẩm TodoWeb', 1),
(N'Marketing Team', N'Đội marketing và truyền thông', 1);

-- Thêm members vào team
INSERT INTO TeamMembers (TeamId, UserId, Role) 
VALUES 
(1, 1, 'Leader'),   -- User 1 là Leader của Development Team
(1, 2, 'Member'),   -- User 2 là Member
(1, 3, 'Member'),   -- User 3 là Member
(2, 1, 'Leader'),   -- User 1 cũng là Leader của Marketing Team
(2, 2, 'Member');   -- User 2 cũng ở Marketing Team

-- Tạo tasks mẫu
INSERT INTO Tasks (TeamId, Title, Description, AssignedTo, AssignedBy, Priority, DueDate, Status)
VALUES 
-- Team tasks
(1, N'Thiết kế database schema', N'Thiết kế schema cho hệ thống quản lý task theo team', 2, 1, 'High', DATEADD(day, 3, GETDATE()), 'InProgress'),
(1, N'Phát triển API backend', N'Tạo REST API cho team management', 3, 1, 'High', DATEADD(day, 5, GETDATE()), 'Pending'),
(1, N'Tạo giao diện team dashboard', N'Thiết kế và code UI cho team dashboard', 2, 1, 'Medium', DATEADD(day, 7, GETDATE()), 'Pending'),
(2, N'Viết content marketing', N'Tạo nội dung giới thiệu sản phẩm', 2, 1, 'Medium', DATEADD(day, 4, GETDATE()), 'Pending'),

-- Personal tasks (TeamId = NULL)
(NULL, N'Học Node.js', N'Hoàn thành khóa học Node.js trên Udemy', 1, NULL, 'Low', DATEADD(day, 10, GETDATE()), 'InProgress'),
(NULL, N'Review code', N'Review pull requests của team', 1, NULL, 'High', DATEADD(day, 1, GETDATE()), 'Pending');

-- Thêm comments mẫu
INSERT INTO TaskComments (TaskId, UserId, CommentText)
VALUES 
(1, 1, N'Đã tạo file TeamManagement.sql, cần review'),
(1, 2, N'Đang làm, dự kiến hoàn thành hôm nay'),
(2, 3, N'Cần clarify thêm về authentication middleware');

-- =============================================
-- 11. VERIFICATION QUERIES
-- =============================================

-- Kiểm tra tables đã tạo
SELECT 'Tables created successfully' AS Status;
SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME;

-- Kiểm tra views
SELECT 'Views created successfully' AS Status;
SELECT TABLE_NAME FROM INFORMATION_SCHEMA.VIEWS ORDER BY TABLE_NAME;

-- Kiểm tra stored procedures
SELECT 'Stored procedures created successfully' AS Status;
SELECT ROUTINE_NAME FROM INFORMATION_SCHEMA.ROUTINES WHERE ROUTINE_TYPE = 'PROCEDURE' ORDER BY ROUTINE_NAME;

-- Kiểm tra sample data
SELECT 'Sample data inserted' AS Status;
SELECT 'Users' AS TableName, COUNT(*) AS RecordCount FROM Users
UNION ALL
SELECT 'Teams', COUNT(*) FROM Teams
UNION ALL
SELECT 'TeamMembers', COUNT(*) FROM TeamMembers
UNION ALL
SELECT 'Tasks', COUNT(*) FROM Tasks
UNION ALL
SELECT 'TaskComments', COUNT(*) FROM TaskComments;

PRINT '✅ Database setup completed successfully!';
GO
CREATE TABLE TeamInvitations (
    InvitationId INT PRIMARY KEY IDENTITY(1,1),
    TeamId INT NOT NULL,
    InvitedEmail NVARCHAR(100) NOT NULL,
    InvitedBy INT NOT NULL,
    Role NVARCHAR(20) DEFAULT 'Member' CHECK (Role IN ('Leader', 'Member')),
    Token NVARCHAR(255) NOT NULL UNIQUE,
    Status NVARCHAR(20) DEFAULT 'Pending' CHECK (Status IN ('Pending', 'Accepted', 'Rejected', 'Expired')),
    CreatedAt DATETIME DEFAULT GETDATE(),
    ExpiresAt DATETIME NOT NULL,
    AcceptedAt DATETIME NULL,
    FOREIGN KEY (TeamId) REFERENCES Teams(TeamId) ON DELETE CASCADE,
    FOREIGN KEY (InvitedBy) REFERENCES Users(UserId)
);

-- Index để tìm kiếm nhanh
CREATE INDEX IX_TeamInvitations_Token ON TeamInvitations(Token);
CREATE INDEX IX_TeamInvitations_Email ON TeamInvitations(InvitedEmail);
CREATE INDEX IX_TeamInvitations_Status ON TeamInvitations(Status);

-- View để xem invitations
GO
CREATE VIEW vw_TeamInvitations AS
SELECT 
    i.InvitationId,
    i.TeamId,
    t.TeamName,
    i.InvitedEmail,
    i.Role,
    i.Token,
    i.Status,
    i.CreatedAt,
    i.ExpiresAt,
    i.AcceptedAt,
    u.FullName AS InvitedByName,
    u.Email AS InvitedByEmail,
    CASE 
        WHEN i.ExpiresAt < GETDATE() THEN 'Expired'
        ELSE i.Status
    END AS CurrentStatus
FROM TeamInvitations i
INNER JOIN Teams t ON i.TeamId = t.TeamId
INNER JOIN Users u ON i.InvitedBy = u.UserId;
GO

-- Stored procedure để accept invitation
GO
CREATE PROCEDURE sp_AcceptInvitation
    @Token NVARCHAR(255),
    @UserId INT
AS
BEGIN
    DECLARE @InvitationId INT;
    DECLARE @TeamId INT;
    DECLARE @Role NVARCHAR(20);
    DECLARE @InvitedEmail NVARCHAR(100);
    DECLARE @UserEmail NVARCHAR(100);

    -- Get invitation info
    SELECT 
        @InvitationId = InvitationId,
        @TeamId = TeamId,
        @Role = Role,
        @InvitedEmail = InvitedEmail
    FROM TeamInvitations
    WHERE Token = @Token
    AND Status = 'Pending'
    AND ExpiresAt > GETDATE();

    IF @InvitationId IS NULL
    BEGIN
        RAISERROR('Invitation not found, expired, or already used', 16, 1);
        RETURN;
    END

    -- Get user email
    SELECT @UserEmail = Email FROM Users WHERE UserId = @UserId;

    -- Check if email matches
    IF @UserEmail != @InvitedEmail
    BEGIN
        RAISERROR('This invitation was sent to a different email address', 16, 1);
        RETURN;
    END

    -- Check if already member
    IF EXISTS (SELECT 1 FROM TeamMembers WHERE TeamId = @TeamId AND UserId = @UserId)
    BEGIN
        RAISERROR('You are already a member of this team', 16, 1);
        RETURN;
    END

    -- Add to team
    INSERT INTO TeamMembers (TeamId, UserId, Role)
    VALUES (@TeamId, @UserId, @Role);

    -- Update invitation status
    UPDATE TeamInvitations
    SET Status = 'Accepted',
        AcceptedAt = GETDATE()
    WHERE InvitationId = @InvitationId;

    -- Return success
    SELECT 
        @TeamId AS TeamId,
        @Role AS Role,
        'Success' AS Message;
END;
GO

-- Stored procedure để reject invitation
GO
CREATE PROCEDURE sp_RejectInvitation
    @Token NVARCHAR(255)
AS
BEGIN
    UPDATE TeamInvitations
    SET Status = 'Rejected'
    WHERE Token = @Token
    AND Status = 'Pending';

    IF @@ROWCOUNT = 0
    BEGIN
        RAISERROR('Invitation not found or already processed', 16, 1);
        RETURN;
    END

    SELECT 'Invitation rejected' AS Message;
END;
GO

-- Stored procedure để cleanup expired invitations
GO
CREATE PROCEDURE sp_CleanupExpiredInvitations
AS
BEGIN
    UPDATE TeamInvitations
    SET Status = 'Expired'
    WHERE Status = 'Pending'
    AND ExpiresAt < GETDATE();

    SELECT @@ROWCOUNT AS ExpiredCount;
END;
GO

PRINT '✅ Team Invitation system created successfully!';
PRINT 'Tables: TeamInvitations';
PRINT 'Views: vw_TeamInvitations';
PRINT 'Procedures: sp_AcceptInvitation, sp_RejectInvitation, sp_CleanupExpiredInvitations';

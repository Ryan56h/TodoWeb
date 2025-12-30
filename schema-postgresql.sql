-- =============================================
-- TodoWeb - PostgreSQL Schema (Neon)
-- Converted from SQL Server
-- =============================================

-- Drop tables if exist (for clean setup)
DROP TABLE IF EXISTS TaskComments CASCADE;
DROP TABLE IF EXISTS ActivityLogs CASCADE;
DROP TABLE IF EXISTS Tasks CASCADE;
DROP TABLE IF EXISTS TeamInvitations CASCADE;
DROP TABLE IF EXISTS TeamMembers CASCADE;
DROP TABLE IF EXISTS Teams CASCADE;
DROP TABLE IF EXISTS Users CASCADE;

-- =============================================
-- 1. BẢNG USERS (Người dùng)
-- =============================================
CREATE TABLE Users (
    UserId SERIAL PRIMARY KEY,
    FullName VARCHAR(100) NOT NULL,
    Email VARCHAR(100) UNIQUE NOT NULL,
    PasswordHash VARCHAR(255) NOT NULL,
    Role VARCHAR(20) DEFAULT 'User' CHECK (Role IN ('Admin', 'User')),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- 2. BẢNG TEAMS (Nhóm làm việc)
-- =============================================
CREATE TABLE Teams (
    TeamId SERIAL PRIMARY KEY,
    TeamName VARCHAR(100) NOT NULL,
    Description VARCHAR(500),
    CreatedBy INT NOT NULL REFERENCES Users(UserId),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- 3. BẢNG TEAM MEMBERS (Thành viên nhóm)
-- =============================================
CREATE TABLE TeamMembers (
    MemberId SERIAL PRIMARY KEY,
    TeamId INT NOT NULL REFERENCES Teams(TeamId) ON DELETE CASCADE,
    UserId INT NOT NULL REFERENCES Users(UserId),
    Role VARCHAR(20) NOT NULL DEFAULT 'Member' CHECK (Role IN ('Leader', 'Member')),
    JoinedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(TeamId, UserId)
);

-- =============================================
-- 4. BẢNG TASKS (Công việc)
-- =============================================
CREATE TABLE Tasks (
    TaskId SERIAL PRIMARY KEY,
    TeamId INT REFERENCES Teams(TeamId) ON DELETE CASCADE,
    Title VARCHAR(500) NOT NULL,
    Description VARCHAR(2000),
    AssignedTo INT NOT NULL REFERENCES Users(UserId),
    AssignedBy INT REFERENCES Users(UserId),
    Status VARCHAR(20) DEFAULT 'Pending' CHECK (Status IN ('Pending', 'InProgress', 'Completed')),
    Priority VARCHAR(20) DEFAULT 'Medium' CHECK (Priority IN ('Low', 'Medium', 'High', 'Urgent')),
    DueDate TIMESTAMP NULL,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CompletedAt TIMESTAMP NULL
);

-- =============================================
-- 5. BẢNG TASK COMMENTS (Bình luận)
-- =============================================
CREATE TABLE TaskComments (
    CommentId SERIAL PRIMARY KEY,
    TaskId INT NOT NULL REFERENCES Tasks(TaskId) ON DELETE CASCADE,
    UserId INT NOT NULL REFERENCES Users(UserId),
    CommentText VARCHAR(1000) NOT NULL,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- 6. BẢNG ACTIVITY LOGS (Nhật ký hoạt động)
-- =============================================
CREATE TABLE ActivityLogs (
    LogId SERIAL PRIMARY KEY,
    UserId INT NOT NULL REFERENCES Users(UserId),
    Action VARCHAR(255) NOT NULL,
    Details TEXT,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- 7. BẢNG TEAM INVITATIONS (Lời mời tham gia team)
-- =============================================
CREATE TABLE TeamInvitations (
    InvitationId SERIAL PRIMARY KEY,
    TeamId INT NOT NULL REFERENCES Teams(TeamId) ON DELETE CASCADE,
    InvitedEmail VARCHAR(100) NOT NULL,
    InvitedBy INT NOT NULL REFERENCES Users(UserId),
    Role VARCHAR(20) DEFAULT 'Member' CHECK (Role IN ('Leader', 'Member')),
    Token VARCHAR(255) NOT NULL UNIQUE,
    Status VARCHAR(20) DEFAULT 'Pending' CHECK (Status IN ('Pending', 'Accepted', 'Rejected', 'Expired')),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ExpiresAt TIMESTAMP NOT NULL,
    AcceptedAt TIMESTAMP NULL
);

-- =============================================
-- 8. INDEXES
-- =============================================
CREATE INDEX IX_TeamMembers_TeamId ON TeamMembers(TeamId);
CREATE INDEX IX_TeamMembers_UserId ON TeamMembers(UserId);
CREATE INDEX IX_Tasks_TeamId ON Tasks(TeamId);
CREATE INDEX IX_Tasks_AssignedTo ON Tasks(AssignedTo);
CREATE INDEX IX_Tasks_Status ON Tasks(Status);
CREATE INDEX IX_Tasks_DueDate ON Tasks(DueDate);
CREATE INDEX IX_TaskComments_TaskId ON TaskComments(TaskId);
CREATE INDEX IX_ActivityLogs_UserId ON ActivityLogs(UserId);
CREATE INDEX IX_TeamInvitations_Token ON TeamInvitations(Token);
CREATE INDEX IX_TeamInvitations_Email ON TeamInvitations(InvitedEmail);

-- =============================================
-- DONE!
-- =============================================

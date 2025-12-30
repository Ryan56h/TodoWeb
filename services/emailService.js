const nodemailer = require('nodemailer');

// Email configuration
const EMAIL_CONFIG = {
    service: 'gmail', // Hoặc 'outlook', 'yahoo', etc.
    auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASSWORD || 'your-app-password'
    }
};

// Create transporter
const transporter = nodemailer.createTransport(EMAIL_CONFIG);

// Send team invitation email
async function sendTeamInvitation(options) {
    const { to, teamName, inviterName, teamId, role, token } = options;

    const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
    const acceptUrl = `${BASE_URL}/accept-invitation.html?token=${token}`;
    const rejectUrl = `${BASE_URL}/api/invitations/reject/${token}`;

    const mailOptions = {
        from: `"TodoWeb Team" <${EMAIL_CONFIG.auth.user}>`,
        to: to,
        subject: `🎉 Bạn được mời vào team "${teamName}"`,
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body {
                        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                        background-color: #f3f4f6;
                        margin: 0;
                        padding: 0;
                    }
                    .container {
                        max-width: 600px;
                        margin: 40px auto;
                        background: white;
                        border-radius: 16px;
                        overflow: hidden;
                        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
                    }
                    .header {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        padding: 40px 30px;
                        text-align: center;
                        color: white;
                    }
                    .header h1 {
                        margin: 0;
                        font-size: 28px;
                        font-weight: 800;
                    }
                    .header p {
                        margin: 10px 0 0;
                        font-size: 16px;
                        opacity: 0.9;
                    }
                    .content {
                        padding: 40px 30px;
                    }
                    .content h2 {
                        color: #1f2937;
                        font-size: 24px;
                        margin: 0 0 20px;
                    }
                    .content p {
                        color: #6b7280;
                        font-size: 16px;
                        line-height: 1.6;
                        margin: 0 0 20px;
                    }
                    .team-info {
                        background: #f9fafb;
                        border-left: 4px solid #667eea;
                        padding: 20px;
                        margin: 30px 0;
                        border-radius: 8px;
                    }
                    .team-info h3 {
                        margin: 0 0 10px;
                        color: #1f2937;
                        font-size: 18px;
                    }
                    .team-info p {
                        margin: 5px 0;
                        color: #6b7280;
                    }
                    .team-info strong {
                        color: #667eea;
                    }
                    .buttons {
                        display: flex;
                        gap: 15px;
                        margin: 30px 0;
                        justify-content: center;
                    }
                    .button {
                        display: inline-block;
                        padding: 16px 32px;
                        text-decoration: none;
                        border-radius: 10px;
                        font-weight: 600;
                        font-size: 16px;
                        text-align: center;
                    }
                    .button-accept {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                    }
                    .button-reject {
                        background: #f3f4f6;
                        color: #6b7280;
                        border: 1px solid #e5e7eb;
                    }
                    .warning {
                        background: #fef3c7;
                        border-left: 4px solid #f59e0b;
                        padding: 15px;
                        margin: 20px 0;
                        border-radius: 8px;
                    }
                    .warning p {
                        margin: 0;
                        color: #92400e;
                        font-size: 14px;
                    }
                    .footer {
                        background: #f9fafb;
                        padding: 30px;
                        text-align: center;
                        border-top: 1px solid #e5e7eb;
                    }
                    .footer p {
                        color: #9ca3af;
                        font-size: 14px;
                        margin: 5px 0;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>📝 TodoWeb</h1>
                        <p>Lời mời tham gia team</p>
                    </div>
                    
                    <div class="content">
                        <h2>Chào mừng bạn! 👋</h2>
                        
                        <p>
                            <strong>${inviterName}</strong> đã mời bạn tham gia team 
                            <strong>${teamName}</strong> trên TodoWeb.
                        </p>
                        
                        <div class="team-info">
                            <h3>📋 Thông tin lời mời</h3>
                            <p><strong>Team:</strong> ${teamName}</p>
                            <p><strong>Người mời:</strong> ${inviterName}</p>
                            <p><strong>Vai trò:</strong> ${role}</p>
                            <p><strong>Có hiệu lực:</strong> 7 ngày</p>
                        </div>
                        
                        <p>
                            Bạn có muốn tham gia team này không?
                        </p>
                        
                        <div class="buttons">
                            <a href="${acceptUrl}" class="button button-accept">
                                ✅ Chấp nhận
                            </a>
                            <a href="${rejectUrl}" class="button button-reject">
                                ❌ Từ chối
                            </a>
                        </div>
                        
                        <div class="warning">
                            <p>
                                <strong>⚠️ Lưu ý:</strong> Bạn cần đăng nhập với email <strong>${to}</strong> 
                                để chấp nhận lời mời này. Lời mời sẽ hết hạn sau 7 ngày.
                            </p>
                        </div>
                        
                        <p style="margin-top: 30px; font-size: 14px; color: #9ca3af;">
                            Nếu bạn không yêu cầu lời mời này, vui lòng bỏ qua email này.
                        </p>
                    </div>
                    
                    <div class="footer">
                        <p><strong>TodoWeb</strong> - Quản lý công việc hiệu quả</p>
                        <p>Email này được gửi tự động, vui lòng không reply.</p>
                        <p style="margin-top: 15px;">
                            © 2024 TodoWeb. All rights reserved.
                        </p>
                    </div>
                </div>
            </body>
            </html>
        `
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Invitation email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('❌ Email error:', error);
        return { success: false, error: error.message };
    }
}

// Send task assignment notification
async function sendTaskAssignmentEmail(options) {
    const { to, taskTitle, assignerName, teamName, priority, dueDate } = options;

    const priorityColors = {
        'Urgent': '#ef4444',
        'High': '#fb923c',
        'Medium': '#fbbf24',
        'Low': '#22c55e'
    };

    const mailOptions = {
        from: `"TodoWeb Team" <${EMAIL_CONFIG.auth.user}>`,
        to: to,
        subject: `📋 Bạn được giao task mới: "${taskTitle}"`,
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body {
                        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                        background-color: #f3f4f6;
                        margin: 0;
                        padding: 0;
                    }
                    .container {
                        max-width: 600px;
                        margin: 40px auto;
                        background: white;
                        border-radius: 16px;
                        overflow: hidden;
                        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
                    }
                    .header {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        padding: 40px 30px;
                        text-align: center;
                        color: white;
                    }
                    .content {
                        padding: 40px 30px;
                    }
                    .task-card {
                        background: #f9fafb;
                        border-left: 4px solid ${priorityColors[priority] || '#667eea'};
                        padding: 20px;
                        margin: 20px 0;
                        border-radius: 8px;
                    }
                    .priority-badge {
                        display: inline-block;
                        padding: 6px 12px;
                        background: ${priorityColors[priority] || '#667eea'};
                        color: white;
                        border-radius: 6px;
                        font-size: 12px;
                        font-weight: 700;
                        text-transform: uppercase;
                    }
                    .button {
                        display: inline-block;
                        padding: 16px 32px;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        text-decoration: none;
                        border-radius: 10px;
                        font-weight: 600;
                        font-size: 16px;
                        margin: 20px 0;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>📋 Task Mới</h1>
                    </div>
                    <div class="content">
                        <h2>Bạn được giao task mới!</h2>
                        <p><strong>${assignerName}</strong> đã giao cho bạn một task trong team <strong>${teamName}</strong>.</p>
                        
                        <div class="task-card">
                            <h3>${taskTitle}</h3>
                            <p><span class="priority-badge">${priority}</span></p>
                            <p><strong>Hạn:</strong> ${dueDate ? new Date(dueDate).toLocaleDateString('vi-VN') : 'Không có hạn'}</p>
                        </div>
                        
                        <center>
                            <a href="${process.env.BASE_URL || 'http://localhost:3000'}/team-dashboard.html" class="button">
                                Xem Task →
                            </a>
                        </center>
                    </div>
                </div>
            </body>
            </html>
        `
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('✅ Task email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('❌ Email error:', error);
        return { success: false, error: error.message };
    }
}

// Send welcome email with password for new users
async function sendWelcomeEmail(options) {
    const { to, fullName, password, teamName } = options;

    const loginUrl = `${process.env.BASE_URL || 'http://localhost:3000'}/auth.html`;

    const mailOptions = {
        from: `"TodoWeb Team" <${EMAIL_CONFIG.auth.user}>`,
        to: to,
        subject: `🎉 Chào mừng bạn đến với TodoWeb!`,
        html: `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body {
                        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
                        background-color: #f3f4f6;
                        margin: 0;
                        padding: 0;
                    }
                    .container {
                        max-width: 600px;
                        margin: 40px auto;
                        background: white;
                        border-radius: 16px;
                        overflow: hidden;
                        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
                    }
                    .header {
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        padding: 40px 30px;
                        text-align: center;
                        color: white;
                    }
                    .content {
                        padding: 40px 30px;
                    }
                    .credentials {
                        background: #f8fafc;
                        border-radius: 12px;
                        padding: 24px;
                        margin: 20px 0;
                    }
                    .credential-row {
                        display: flex;
                        justify-content: space-between;
                        padding: 12px 0;
                        border-bottom: 1px solid #e2e8f0;
                    }
                    .credential-row:last-child {
                        border-bottom: none;
                    }
                    .label {
                        color: #64748b;
                    }
                    .value {
                        font-weight: 600;
                        color: #1e293b;
                    }
                    .password {
                        font-family: monospace;
                        background: #667eea;
                        color: white;
                        padding: 4px 12px;
                        border-radius: 6px;
                    }
                    .btn {
                        display: inline-block;
                        padding: 14px 32px;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        text-decoration: none;
                        border-radius: 8px;
                        font-weight: 600;
                        margin-top: 20px;
                    }
                    .warning {
                        background: #fef3c7;
                        border-left: 4px solid #f59e0b;
                        padding: 12px 16px;
                        margin: 20px 0;
                        border-radius: 0 8px 8px 0;
                        color: #92400e;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🎉 Chào mừng đến với TodoWeb!</h1>
                    </div>
                    <div class="content">
                        <p>Xin chào <strong>${fullName}</strong>,</p>
                        <p>Tài khoản của bạn đã được tạo và bạn đã tham gia team <strong>${teamName}</strong>!</p>
                        
                        <div class="credentials">
                            <h3>Thông tin đăng nhập:</h3>
                            <div class="credential-row">
                                <span class="label">Email:</span>
                                <span class="value">${to}</span>
                            </div>
                            <div class="credential-row">
                                <span class="label">Mật khẩu:</span>
                                <span class="password">${password}</span>
                            </div>
                        </div>

                        <div class="warning">
                            ⚠️ Vui lòng đổi mật khẩu ngay sau khi đăng nhập lần đầu!
                        </div>

                        <center>
                            <a href="${loginUrl}" class="btn">Đăng nhập ngay</a>
                        </center>

                        <p style="margin-top: 30px; color: #64748b; font-size: 14px;">
                            Nếu bạn không yêu cầu tạo tài khoản này, vui lòng liên hệ quản trị viên.
                        </p>
                    </div>
                </div>
            </body>
            </html>
        `
    };

    try {
        const info = await transporter.sendMail(mailOptions);
        console.log('Welcome email sent:', info.messageId);
        return { success: true, messageId: info.messageId };
    } catch (error) {
        console.error('Error sending welcome email:', error);
        return { success: false, error: error.message };
    }
}

// Test email configuration
async function testEmailConfig() {
    try {
        await transporter.verify();
        console.log('✅ Email server is ready');
        return true;
    } catch (error) {
        console.error('❌ Email server error:', error);
        return false;
    }
}

module.exports = {
    sendTeamInvitation,
    sendTaskAssignmentEmail,
    sendWelcomeEmail,
    testEmailConfig
};

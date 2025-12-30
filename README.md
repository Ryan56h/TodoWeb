# 📝 TodoWeb - Hệ thống Quản lý Công việc Hoàn chỉnh

## ✨ Tính năng

### 🎨 Landing Page
- ✅ **Trang giới thiệu đẹp mắt** - Dark theme với gradient effects
- ✅ **Hiển thị tính năng** - 6 feature cards với animations
- ✅ **Thống kê ấn tượng** - 10K+ users, 500K+ tasks completed
- ✅ **Call-to-action** - Buttons dẫn đến trang đăng ký/đăng nhập
- ✅ **Responsive design** - Hoạt động tốt trên mọi thiết bị

### 🔐 Xác thực đã hoàn thành
- ✅ **Đăng nhập** - Form đăng nhập với email và mật khẩu
- ✅ **Đăng ký** - Tạo tài khoản mới với họ tên, email, mật khẩu
- ✅ **Quên mật khẩu** - Gửi liên kết đặt lại mật khẩu qua email
- ✅ **Chuyển đổi form mượt mà** - Animation fade-in khi chuyển giữa các form
- ✅ **Thông báo đẹp** - Success/Error messages với animation
- ✅ **Loading state** - Spinner khi đang xử lý request
- ✅ **Protected routes** - Dashboard chỉ truy cập được khi đã đăng nhập

### 📋 Dashboard & Todo Management
- ✅ **Quản lý công việc** - Thêm, sửa, xóa, đánh dấu hoàn thành
- ✅ **Filter thông minh** - Tất cả, Đang làm, Hoàn thành
- ✅ **Thống kê real-time** - Tổng, Hoàn thành, Đang thực hiện
- ✅ **Data persistence** - Lưu trữ local cho mỗi user
- ✅ **Multi-user support** - Mỗi user có data riêng biệt
- ✅ **User profile** - Hiển thị tên, email, avatar

### 🚧 Tính năng đang phát triển
- ⏳ **Đăng nhập với Google** - OAuth 2.0 integration (xem hướng dẫn trong `GOOGLE_OAUTH_GUIDE.md`)
- ⏳ **Gửi email đặt lại mật khẩu** - Cần cấu hình SMTP server
- ⏳ **Dashboard** - Trang chính sau khi đăng nhập

## 🎨 Thiết kế

### Màu sắc
- **Primary Gradient**: `#667eea` → `#764ba2`
- **Background**: Gradient với animated circles
- **Success**: `#d1fae5` (green)
- **Error**: `#fee2e2` (red)

### Font
- **Inter** - Modern, clean, professional

### Hiệu ứng
- Glassmorphism cho auth box
- Smooth transitions (0.3s ease)
- Hover effects với transform
- Loading spinner animation
- Form fade-in animation

## 🛠️ Cấu trúc dự án

```
TodoWeb/
├── landing.html       # Trang giới thiệu (Landing page)
├── index.html         # Trang đăng nhập/đăng ký
├── dashboard.html     # Dashboard quản lý todo (protected)
├── auth.js            # Backend API routes
├── server.js          # Express server
├── db.js              # Database connection
├── package.json       # Dependencies
├── GOOGLE_OAUTH_GUIDE.md  # Hướng dẫn tích hợp Google
├── TESTING_GUIDE.md   # Hướng dẫn test chi tiết
└── README.md          # File này
```

## 🌊 User Flow

```
1. User vào http://localhost:3000
   ↓
2. Hiển thị Landing Page (landing.html)
   ↓
3. Click "Đăng nhập" hoặc "Bắt đầu miễn phí"
   ↓
4. Chuyển đến Authentication Page (index.html)
   ↓
5. Đăng ký/Đăng nhập thành công
   ↓
6. Redirect đến Dashboard (dashboard.html)
   ↓
7. Quản lý todos, xem thống kê
   ↓
8. Đăng xuất → Quay về Landing Page
```

## 📦 Dependencies

```json
{
  "express": "^4.x",
  "mssql": "^9.x",
  "bcryptjs": "^2.x",
  "jsonwebtoken": "^9.x",
  "cors": "^2.x"
}
```

## 🚀 Cách chạy

1. **Cài đặt dependencies**
```bash
npm install
```

2. **Cấu hình database**
- Đảm bảo SQL Server đang chạy
- Import file `ToDoManager.sql`
- Cập nhật connection string trong `db.js` nếu cần

3. **Khởi động server**
```bash
node server.js
```

4. **Mở trình duyệt**
```
http://localhost:3000
```

## 📱 Sử dụng

### Đăng ký tài khoản mới
1. Mở trang chủ (mặc định hiển thị form đăng nhập)
2. Click "**Đăng ký ngay**"
3. Nhập họ tên, email, mật khẩu (tối thiểu 6 ký tự)
4. Click "**Đăng ký**"
5. Sau khi đăng ký thành công, tự động chuyển về form đăng nhập

### Đăng nhập
1. Nhập email và mật khẩu
2. Click "**Đăng nhập**"
3. Token sẽ được lưu vào localStorage
4. Chuyển hướng đến dashboard (đang phát triển)

### Quên mật khẩu
1. Click "**Quên mật khẩu?**" ở form đăng nhập
2. Nhập email đã đăng ký
3. Click "**Gửi liên kết**"
4. Kiểm tra email để nhận link đặt lại mật khẩu

### Đăng nhập với Google (Coming soon)
1. Click "**Đăng nhập với Google**"
2. Chọn tài khoản Google
3. Cho phép quyền truy cập
4. Tự động đăng nhập và chuyển hướng

## 🔒 Bảo mật

### Đã implement
- ✅ Mã hóa mật khẩu với bcrypt (10 rounds)
- ✅ JWT tokens với expiration (7 days)
- ✅ SQL injection prevention (parameterized queries)
- ✅ CORS configuration
- ✅ Input validation (HTML5 + backend)

### Nên thêm trong production
- [ ] HTTPS/SSL
- [ ] Rate limiting
- [ ] CSRF protection
- [ ] XSS sanitization
- [ ] Password strength requirements
- [ ] Account lockout after failed attempts
- [ ] Email verification
- [ ] Two-factor authentication (2FA)

## 🎯 API Endpoints

### POST `/auth/register`
Đăng ký tài khoản mới

**Request:**
```json
{
  "fullName": "Nguyễn Văn A",
  "email": "example@email.com",
  "password": "password123"
}
```

**Response (Success):**
```json
{
  "message": "Đăng ký thành công"
}
```

### POST `/auth/login`
Đăng nhập

**Request:**
```json
{
  "email": "example@email.com",
  "password": "password123"
}
```

**Response (Success):**
```json
{
  "message": "Đăng nhập thành công",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "UserId": 1,
    "FullName": "Nguyễn Văn A",
    "Email": "example@email.com"
  }
}
```

### POST `/auth/forgot-password`
Quên mật khẩu

**Request:**
```json
{
  "email": "example@email.com"
}
```

**Response (Success):**
```json
{
  "message": "Liên kết đặt lại mật khẩu đã được gửi đến email của bạn"
}
```

## 📝 Database Schema

### Table: Users
```sql
CREATE TABLE Users (
    UserId INT PRIMARY KEY IDENTITY(1,1),
    FullName NVARCHAR(100) NOT NULL,
    Email NVARCHAR(100) UNIQUE NOT NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    CreatedAt DATETIME DEFAULT GETDATE()
);
```

## 🐛 Troubleshooting

### Server không khởi động được
- Kiểm tra port 3000 có bị chiếm không
- Kiểm tra SQL Server đang chạy
- Xem log lỗi trong console

### Không kết nối được database
- Kiểm tra connection string trong `db.js`
- Đảm bảo SQL Server Authentication được bật
- Kiểm tra username/password

### Form không submit được
- Mở DevTools Console để xem lỗi
- Kiểm tra network tab xem request có gửi không
- Đảm bảo server đang chạy

## 📚 Tài liệu tham khảo

- [Express.js Documentation](https://expressjs.com/)
- [JWT.io](https://jwt.io/)
- [bcrypt Documentation](https://www.npmjs.com/package/bcryptjs)
- [Google OAuth Guide](./GOOGLE_OAUTH_GUIDE.md)

## 👨‍💻 Phát triển tiếp

### Các tính năng có thể thêm
1. Email verification sau khi đăng ký
2. Reset password với token
3. Social login (Facebook, GitHub)
4. Remember me checkbox
5. Profile management
6. Change password
7. Account deletion
8. Admin panel

## 📄 License

MIT License - Free to use for personal and commercial projects

---

**Developed with ❤️ by TodoWeb Team**

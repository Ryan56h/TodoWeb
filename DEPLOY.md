# 🚀 Hướng Dẫn Deploy TodoWeb

## 📋 Yêu cầu
- Github account
- Render account (đăng ký miễn phí tại https://render.com)

---

## Bước 1: Push code lên GitHub

```bash
# Nếu chưa có git repo
git init
git add .
git commit -m "Initial commit - TodoWeb"

# Tạo repo mới trên GitHub và push
git remote add origin https://github.com/YOUR_USERNAME/todoweb.git
git branch -M main
git push -u origin main
```

---

## Bước 2: Deploy lên Render

1. Đăng nhập vào https://dashboard.render.com
2. Click **"New +"** > **"Web Service"**
3. Chọn **"Build and deploy from a Git repository"**
4. Kết nối với GitHub repo của bạn
5. Cấu hình:
   - **Name:** `todoweb`
   - **Region:** Singapore (gần VN)
   - **Branch:** `main`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`

---

## Bước 3: Cấu hình Environment Variables

Trong Render dashboard, vào tab **Environment** và thêm:

| Key | Value |
|-----|-------|
| `DATABASE_URL` | `postgresql://neondb_owner:npg_9H5YgVOcauet@ep-floral-bush-a16ay0bm-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require` |
| `JWT_SECRET` | `your-super-secret-jwt-key-change-this` |
| `EMAIL_USER` | `your-email@gmail.com` |
| `EMAIL_PASSWORD` | `your-app-password` |
| `GOOGLE_CLIENT_ID` | `your-google-client-id` |
| `GOOGLE_CLIENT_SECRET` | `your-google-secret` |
| `GOOGLE_CALLBACK_URL` | `https://YOUR-APP-NAME.onrender.com/auth/google/callback` |
| `BASE_URL` | `https://YOUR-APP-NAME.onrender.com` |

---

## Bước 4: Deploy

1. Click **"Create Web Service"**
2. Đợi deploy hoàn thành (khoảng 2-5 phút)
3. Truy cập URL: `https://YOUR-APP-NAME.onrender.com`

---

## ⚠️ Lưu ý

### Free tier limitations:
- **Spin down:** Server sẽ "ngủ" sau 15 phút không có traffic
- **Cold start:** Lần đầu truy cập có thể mất 30-60 giây để "thức dậy"

### Cập nhật Google OAuth:
Sau khi deploy, cập nhật **Authorized redirect URIs** trong Google Cloud Console:
- `https://YOUR-APP-NAME.onrender.com/auth/google/callback`

---

## 🎉 Done!

Ứng dụng của bạn đã được deploy!

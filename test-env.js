// Test file để kiểm tra .env có hoạt động không
require('dotenv').config();

console.log('=================================');
console.log('📋 Kiểm tra file .env');
console.log('=================================\n');

console.log('✅ JWT_SECRET:', process.env.JWT_SECRET ? '✓ Đã cấu hình' : '❌ Chưa cấu hình');
console.log('   Giá trị:', process.env.JWT_SECRET || '(trống)');
console.log('');

console.log('✅ PORT:', process.env.PORT ? '✓ Đã cấu hình' : '⚠️  Sử dụng mặc định (3000)');
console.log('   Giá trị:', process.env.PORT || '3000 (default)');
console.log('');

console.log('🔵 GOOGLE_CLIENT_ID:', process.env.GOOGLE_CLIENT_ID ? '✓ Đã cấu hình' : '⚠️  Chưa cấu hình (không bắt buộc)');
console.log('   Giá trị:', process.env.GOOGLE_CLIENT_ID || '(trống)');
console.log('');

console.log('🔵 GOOGLE_CLIENT_SECRET:', process.env.GOOGLE_CLIENT_SECRET ? '✓ Đã cấu hình' : '⚠️  Chưa cấu hình (không bắt buộc)');
console.log('   Giá trị:', process.env.GOOGLE_CLIENT_SECRET ? '***hidden***' : '(trống)');
console.log('');

console.log('=================================');
console.log('📝 Kết luận:');
console.log('=================================');

if (process.env.JWT_SECRET && process.env.JWT_SECRET !== 'your-secret-key-here-change-this-to-random-string') {
    console.log('✅ File .env hoạt động tốt!');
    console.log('✅ JWT_SECRET đã được cấu hình');
} else {
    console.log('⚠️  Cần cập nhật JWT_SECRET trong file .env');
    console.log('   Mở file .env và thay đổi JWT_SECRET thành chuỗi bí mật của bạn');
}

console.log('');
console.log('💡 Lưu ý:');
console.log('   - GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET chỉ cần nếu dùng Google login');
console.log('   - Nếu không dùng Google login, có thể bỏ qua');
console.log('');

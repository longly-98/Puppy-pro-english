# Tự lưu trực tuyến (Supabase)
- Dự án `puppy-pro-english` (Singapore, gói miễn phí). Khóa trong `www/sync.js` là khóa công khai; quyền đọc ghi do RLS quyết định, mỗi người chỉ thấy dữ liệu của mình.
- Bảng: `profiles` (tên, vai trò), `saves` (tiến độ), `marks` (số phiên bản, dùng cho realtime). Hàm `push_save` ghi có kiểm phiên bản. Edge Function `account` lo đăng ký, đăng nhập, đổi và đặt lại mật khẩu. Mã nguồn SQL nằm ở Database → Migrations trong Supabase.
- Tiết kiệm lượt gọi: gửi sau 20 giây nghỉ tay, hai lần gửi cách nhau ít nhất 2 phút, nội dung không đổi thì không gửi. Khi mở app chỉ hỏi số phiên bản, khác mới tải.
- Tên `admin` đăng ký đầu tiên có vai trò admin. Đổi vai trò: sửa cột `role` trong bảng `profiles`.
- Dự án miễn phí tạm dừng sau 1 tuần không hoạt động: vào Supabase bấm Restore. App vẫn học được, tiến độ gửi bù sau.
- Kiểm thử: `python3 scripts/sync_test.py`.

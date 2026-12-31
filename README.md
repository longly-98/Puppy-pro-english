# Puppy Pro English

App học tiếng Anh Mỹ giao tiếp và chuyên ngành cho người Việt. Chạy offline, không máy chủ, không quảng cáo.

## Công nghệ
Một bộ giao diện HTML/CSS/JS thuần (không framework, không bước build) nằm trong vỏ native mỏng:

| Thư mục | Nội dung |
|---|---|
| `content/*.txt` | Giáo trình dạng văn bản. Sửa bài học ở đây |
| `www/` | Giao diện và logic, dùng chung cho Android, iOS, web |
| `android/` | Vỏ WebView (1 tệp Java) và script đóng gói APK |
| `ios/` | Vỏ WKWebView (1 tệp Swift), dự án tạo bằng XcodeGen |
| `scripts/` | Biên dịch giáo trình, kiểm thử, vẽ biểu tượng |

Giọng đọc và nhận dạng giọng nói dùng dịch vụ có sẵn của máy, nên app rất nhẹ.

## Lệnh
```bash
pip install cmudict && python3 scripts/build_content.py   # sau khi sửa content/
node scripts/test.js                                      # kiểm bộ chấm câu, tài khoản, ôn tập
python3 scripts/e2e.py                                    # chạy thử cả app (FULL=1: đủ 35 bài)
./android/build-apk.sh                                    # ra dist/PuppyPro.apk
cd ios && xcodegen && open PuppyPro.xcodeproj             # cần máy Mac
```
GitHub Actions (`.github/workflows/build.yml`) tạo APK và IPA chưa ký mỗi lần đẩy lên `main`.

## Thêm bài học
Chép một khối trong `content/`, đổi mã bài. Ký hiệu: `V` từ, `G` ngữ pháp, `Q` câu hỏi (đáp án đúng đứng đầu), `S` câu mẫu, `D/N/+/-` hội thoại, `R/T/?` bài đọc, `W` bài viết. Phiên âm Mỹ được thêm tự động; script báo lỗi nếu bài thiếu mục.

## Lưu ý
- Tài khoản chỉ ở trên máy. Mật khẩu lưu dạng băm PBKDF2, tiến độ không mã hóa. Đăng nhập dùng để tách người học, không phải để bảo mật dữ liệu nhạy cảm. Chuyển máy bằng mã sao lưu trong mục Tôi.
- Muốn bản mới cài đè bản cũ trên Android, phải ký cùng khóa. Đặt secrets `KEYSTORE_B64` và `KEYSTORE_PASS`. Không đưa `android/keys/` lên git.
- iOS: IPA chưa ký phải được ký bằng Apple ID hoặc tài khoản Apple Developer trước khi cài.
- Google Play cần gói AAB và mức targetSdk mới nhất; script hiện chỉ tạo APK cài trực tiếp.

Phông Baloo 2 dùng giấy phép OFL (`www/fonts/OFL.txt`). Phiên âm sinh từ CMU Pronouncing Dictionary. Cơ sở giáo trình: `docs/giao-trinh.md`.

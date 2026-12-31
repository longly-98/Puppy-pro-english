# Puppy Pro English

**Tải cho Android:** [PuppyPro.apk](https://github.com/longly-98/Puppy-pro-english/raw/main/download/PuppyPro.apk) · **iPhone:** mở https://longly-98.github.io/Puppy-pro-english/ bằng Safari rồi Thêm vào MH chính

App học tiếng Anh Mỹ giao tiếp và chuyên ngành cho người Việt. Chạy offline, không máy chủ, không quảng cáo.

## Công nghệ
Một bộ giao diện HTML/CSS/JS thuần (không framework, không bước build) nằm trong vỏ native mỏng:

| Thư mục | Nội dung |
|---|---|
| `content/*.txt` | 35 bài soạn sẵn dạng văn bản |
| `content/kho/` | Kho từ theo chủ đề, câu phản xạ, đề viết cho phần nối dài |
| `www/gen.js`, `www/path.js` | Bộ sinh câu, bài nghe, hội thoại; lộ trình và lịch lặp |
| `www/` | Giao diện và logic, dùng chung cho Android, iOS, web |
| `android/` | Vỏ WebView (1 tệp Java) và script đóng gói APK |
| `ios/` | Vỏ WKWebView (1 tệp Swift), dự án tạo bằng XcodeGen |
| `www/pet.js`, `www/house.js` | Giống cún, đồ ăn, trang phục, đồ trang trí, nhà cún, cửa hàng |
| `www/audio.js`, `www/games.js`, `www/settings.js` | Âm thanh tổng hợp, trò chơi, cài đặt |
| `scripts/` | Biên dịch giáo trình, kiểm thử, vẽ biểu tượng |

Giọng đọc và nhận dạng giọng nói dùng dịch vụ có sẵn của máy, nên app rất nhẹ.

## Lệnh
```bash
pip install cmudict && python3 scripts/build_content.py   # sau khi sửa content/
node scripts/test.js                                      # kiểm bộ chấm câu, tài khoản, ôn tập
python3 scripts/e2e.py                                    # chạy thử cả app (FULL=1: đủ 35 bài)
./android/build-apk.sh                                    # ra dist/PuppyPro.apk
python3 scripts/update_test.py                            # kiểm cập nhật và chạy offline
cd ios && xcodegen && open PuppyPro.xcodeproj             # cần máy Mac
```
GitHub Actions (`.github/workflows/build.yml`) tạo APK và IPA chưa ký mỗi lần đẩy lên `main`.

## Thêm bài học
Chép một khối trong `content/`, đổi mã bài. Ký hiệu: `V` từ, `G` ngữ pháp, `Q` câu hỏi (đáp án đúng đứng đầu), `S` câu mẫu, `D/N/+/-` hội thoại, `R/T/?` bài đọc, `W` bài viết. Phiên âm Mỹ được thêm tự động; script báo lỗi nếu bài thiếu mục.

## Phát hành bản cập nhật
```bash
python3 scripts/release.py 1.2.0 "Điểm mới"   # đóng dấu phiên bản, tính mã kiểm tệp
git commit -am "1.2.0" && git push
```
App đã cài tự thấy bản mới trong ngày, hoặc vào Tôi → Cập nhật app. App chỉ nhận tệp đúng mã kiểm; bản tải về hỏng thì tự quay lại bản đi kèm. Khi sửa mã Java hoặc Swift, tăng số `SHELL` ở cả ba nơi build APK mới rồi chép vào `download/`, vì phần này phải cài lại. Muốn có mục Releases thì chạy workflow Phát hành APK.

## Lưu ý
- Tài khoản chỉ ở trên máy. Mật khẩu lưu dạng băm PBKDF2, tiến độ không mã hóa. Đăng nhập dùng để tách người học, không phải để bảo mật dữ liệu nhạy cảm. Bản web có thể tự sao lưu tiến độ lên Gist bí mật của người học (cần mã GitHub quyền gist), hoặc lưu ra tệp: xem `www/backup.js`.
- Muốn bản mới cài đè bản cũ trên Android, phải ký cùng khóa. Đặt secrets `KEYSTORE_B64` và `KEYSTORE_PASS`. Không đưa `android/keys/` lên git.
- iOS: IPA chưa ký phải được ký bằng Apple ID hoặc tài khoản Apple Developer trước khi cài.
- Google Play cần gói AAB và mức targetSdk mới nhất; script hiện chỉ tạo APK cài trực tiếp.

Phông Baloo 2 dùng giấy phép OFL (`www/fonts/OFL.txt`). Phiên âm sinh từ CMU Pronouncing Dictionary. Cơ sở giáo trình: `docs/giao-trinh.md`. Cài iPhone: `docs/cai-iphone.md`.

## Âm nhạc
Nhạc nền nằm ở `www/music/`, tạo bằng `python3 scripts/make_music.py` (cần fluidsynth, fluid-soundfont-gm, ffmpeg, mido). Các giai điệu của Pachelbel, Beethoven, Joplin, Satie, Mozart đã hết bản quyền, phần phối và các bản còn lại viết riêng cho app. Âm sắc FluidR3 GM (MIT).

## Phòng thi thử và luyện dạng bài (từ 2.4.0)

- Tab "Ôn, thi" có 8 đề mô phỏng: kiểm tra trình độ, TOEIC ngắn và dài, tốt nghiệp THPT, tuyển sinh lớp 10, IELTS ngắn, VSTEP ngắn, nói và viết. Câu hỏi do app soạn, điểm quy đổi chỉ là ước tính.
- 16 dạng luyện riêng, cũng được trộn vào các chặng của bài học.
- Nội dung nằm trong `content/kho/*.txt`. Sửa xong chạy `python3 scripts/build_content.py` rồi `python3 scripts/release.py`.
- Kiểm tra: `python3 scripts/exam_test.py`.

## Học nhanh và có truyện (từ 2.5.0)

- `www/plan.js`: đấu trùm để vượt cụm 5 bài, kế hoạch 5, 15 hoặc 40 phút mỗi ngày, nước rút 14 và 30 ngày.
- `www/saga.js`: truyện dài kỳ. Nội dung ở `content/truyen/*.txt`, mỗi tệp là một chương. Ký hiệu đầu dòng: `!` câu đáng nhớ, `?` câu hỏi, `/` xếp câu, `^` nói, `>` và `-` lựa chọn, `@khóa=giá trị` là câu chỉ hiện theo lựa chọn, `%%` nhiệm vụ đóng vai.
- Tự chỉnh tốc độ nằm trong hàm `play` của `www/lesson.js`.
- Kiểm tra: `python3 scripts/quest_test.py`.

## Dịch tại chỗ (từ 2.6.0)

- `www/nghia.js`: khung "Dịch từ / Dịch câu" cạnh từ được chạm, nút "Dịch" ở đoạn văn, nút "Dịch tất cả" ở mỗi câu hỏi.
- Bản dịch nằm trong `content/dich/`: đoạn văn, hội thoại, `cauhoi.txt` (câu hỏi và đáp án, dạng `câu => nghĩa`), `tudien.txt` (từ thông dụng). `build_content.py` báo lỗi nếu có câu nào thiếu bản dịch.
- Kiểm tra: `python3 scripts/dich_test.py`.

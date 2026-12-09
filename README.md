# Klyro

Web tĩnh (HTML/CSS/JS), không cần build. Backend: Google Apps Script (`apps-script/Code.gs`, dán vào Apps Script, **không** cần phục vụ ra web).

## Cấu trúc
- `index.html` — trang "sắp ra mắt" (tự chuyển sang `index-main.html` khi hết đếm ngược)
- `index-main.html` — trang chủ, bảng giá (3 gói: Free / Tiêu chuẩn / Pro), hướng dẫn đặt, FAQ
- `payment.html` — form đặt hàng (có chọn ngày giờ nhận file bắt buộc)
- `track.html` — tra cứu đơn (mã đơn + email)
- `terms.html`, `privacy.html`, `refund.html` — chính sách
- `admin-codes.html` — quản trị mã giảm giá (cần ADMIN_KEY)
- `klyro-config.js` — mọi thông tin hiển thị (liên hệ, gói, quy tắc thời gian). Chatbot đọc giá/gói từ đây.
- `klyro-device.js` — mã thiết bị + dấu vân tay (giới hạn gói free 1 lần/thiết bị)
- `ai-config.js`, `ai-assistant.js` — trợ lý Klyro AI (xem `AI-README.md`)

## Quy tắc đang áp dụng
- **Gói miễn phí**: chỉ email Google (gmail.com / googlemail.com), xác minh OTP; mỗi email, mỗi SĐT/liên hệ và mỗi thiết bị chỉ 1 lần.
- **Ngày giờ nhận file**: bắt buộc chọn; không nhận đơn gấp trong ngày / qua ngày (`MIN_LEAD_DAYS = 2`, tức đặt hôm nay thì sớm nhất nhận ngày kia); tối đa 30 ngày; khung giờ 8h–21h.
- Gói VIP đã bỏ. Đơn VIP cũ trong Google Sheet vẫn tra cứu được.

## Việc cần làm sau khi đưa lên
1. Dán `apps-script/Code.gs` vào Apps Script, triển khai **phiên bản mới** (giữ nguyên link /exec). Lần đầu sẽ hỏi cấp quyền gửi request ra ngoài (cho trợ lý AI).
2. Trợ lý AI: Cài đặt dự án > Thuộc tính tập lệnh > thêm `LLM_API_KEY` (khóa Gemini mới). Không đặt thì chatbot vẫn chạy bằng kho kiến thức tại chỗ.
3. **Thu hồi khóa Gemini cũ** trong Google AI Studio (từng nằm công khai trong `ai-config.js`).
4. Sheet "Don hang" tự thêm 3 cột mới (L: Hạn nhận, M: Mã thiết bị, N: Dấu vân tay) ở đơn mới đầu tiên.
5. Điền `phone`, `zalo`, `address` trong `klyro-config.js` nếu muốn hiển thị. Khi có tài khoản ngân hàng: điền `payment` và `enabled: true`.
6. Đổi giá: sửa ở CẢ `klyro-config.js` (hiển thị) và `Code.gs` (tính tiền thật).
7. Đổi quy tắc thời gian: sửa `deadline` trong `klyro-config.js` VÀ `MIN_LEAD_DAYS` / `MAX_LEAD_DAYS` / `DEADLINE_HOUR_*` trong `Code.gs`.
8. `REQUIRE_OTP_FOR_FREE` (Code.gs) và `requireOtpForFree` (klyro-config.js) phải cùng bật hoặc cùng tắt.
9. Mã giảm giá: đặt `ADMIN_KEY` trong Apps Script rồi vào `admin-codes.html`.
10. Mỗi đơn gửi 2 email (báo bạn + xác nhận khách), gói free thêm 1 email OTP. Gmail thường giới hạn ~100 email/ngày.
11. Khi có tên miền mới: đổi `SITE_URL` trong Code.gs.
12. Nếu khách thật bị chặn nhầm vì dấu vân tay trùng (máy cùng đời, cùng cấu hình): đặt `FREE_BLOCK_BY_FINGERPRINT = false` trong Code.gs (khi đó chỉ chặn theo mã thiết bị).

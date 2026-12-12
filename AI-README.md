# Klyro AI — hướng dẫn vận hành

Trợ lý hội thoại tiếng Việt, **chỉ** trả lời về dịch vụ slide của Klyro và từ chối mọi nội dung ngoài phạm vi. Có mặt ở mọi trang (trừ trang đếm ngược và trang quản trị): nút "✦ Hỏi Klyro AI" ở góc phải dưới. Khung chat tự chèn bởi `ai-assistant.js`, không cần thêm HTML.

## Tệp
| Tệp | Vai trò |
| --- | --- |
| `ai-config.js` | Cấu hình (`window.KLYRO_AI_CONFIG`): bật/tắt, chế độ, endpoint proxy. **Không chứa khóa API.** |
| `ai-assistant.js` | Phân loại phạm vi, kho kiến thức, giao diện chat, gọi proxy (chỉ gửi kho kiến thức + hội thoại, **không** gửi system prompt). |
| `klyro-config.js` | Nguồn giá/gói/liên hệ/quy tắc thời gian mà chatbot đọc (không cần sửa giá ở chỗ khác trong chatbot). |
| `apps-script/Code.gs` | Có hàm `aiChat_` (proxy Gemini). Giữ khóa **và system prompt** (`AI_SYSTEM_RULES`) trên máy chủ; lọc kho kiến thức từ trình duyệt; bảng giá chính thức lấy từ `PACKAGES`. |

Thứ tự nạp script trên mỗi trang: `klyro-config.js` → `ai-config.js` → `ai-assistant.js`.

## Cách hoạt động (4 lớp)
1. `classify()` phân loại câu hỏi; ngoài phạm vi thì từ chối ngay, không gửi tới AI.
2. Kho kiến thức tại chỗ trả lời giá, gói, ngày giờ nhận file, gói miễn phí, mã giảm giá, thanh toán, hoàn tiền, tra cứu đơn.
3. Câu chưa có đáp án tại chỗ hoặc yêu cầu thiết kế được gửi qua proxy Apps Script tới Gemini (email, SĐT, mã đơn được ẩn trước khi gửi).
4. `sanitizeRemote()` kiểm tra câu trả lời (lộ prompt, code, URL lạ, lạc đề); không đạt thì quay về đáp án tại chỗ.

Tin nhắn được render bằng text node, không dùng `innerHTML` cho nội dung hội thoại.

## Bật AI (khuyến nghị)
1. Dán `apps-script/Code.gs` vào Apps Script, triển khai phiên bản mới.
2. Cài đặt dự án > Thuộc tính tập lệnh: `LLM_API_KEY` = khóa Gemini (bắt buộc), `LLM_MODEL` (tùy chọn).
3. Xong. Chưa có khóa thì chatbot vẫn chạy bằng kho kiến thức tại chỗ.

Giới hạn tại proxy: 60 lượt hỏi/10 phút và 600 lượt/6 giờ cho toàn website (chống bị lạm dụng làm tốn hạn mức). Đổi ở `AI_MAX_REQUESTS_10M` / `AI_MAX_REQUESTS_6H`.

## Chính sách khóa API
Mọi tệp `.js` của website đều công khai. **Không dán khóa vào `ai-config.js`.** Khóa cũ từng nằm trong tệp này đã lộ: hãy thu hồi trong Google AI Studio.

## Trạng thái đơn trong chat
Chatbot không tra cứu đơn trong khung chat (tránh đòi email ở chỗ không cần). Khi khách gửi mã đơn dạng `KLxxxxx`, chatbot đưa nút mở `track.html?id=...`, khách nhập thêm email để xem.

## Bảo trì
- Đổi giá/gói/thời gian: sửa `klyro-config.js` (và `Code.gs` cho phần tính tiền/kiểm tra thật). Chatbot tự cập nhật.
- Thêm câu hỏi thường gặp: thêm nhánh `if` trong `localAnswer()` (trước khối `return` cuối).
- Đổi quy tắc/giọng văn của AI: sửa `AI_SYSTEM_RULES` trong `Code.gs` (rồi triển khai phiên bản mới). Thêm mục kiến thức mới: thêm khóa vào `buildKb()` (ai-assistant.js) VÀ `AI_KB_KEYS` (Code.gs), nếu không máy chủ sẽ bỏ qua.
- Thêm chủ đề bị từ chối: thêm mẫu trong `classify()` trước nhánh `isDesignRequest()` và câu từ chối trong `makeRefusal()`.
- Tắt chatbot: `enabled: false`. Chỉ chạy tại chỗ: `mode: 'local'`.

## Xử lý sự cố
| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
| --- | --- | --- |
| Không thấy nút chat | `enabled: false`, hoặc trang chưa nạp 2 script AI | Kiểm tra `ai-config.js` và thẻ `<script>` cuối trang. |
| Luôn trả lời tại chỗ | Chưa đặt `LLM_API_KEY`, hoặc chưa triển khai phiên bản mới của Code.gs | Đặt khóa, triển khai lại; xem Executions trong Apps Script. |
| Báo `busy` trong log | Vượt giới hạn lượt hỏi | Tăng `AI_MAX_REQUESTS_*` nếu cần. |
| Giá hiển thị sai | Sửa giá ở một nơi | Đồng bộ `klyro-config.js` và `Code.gs`. |

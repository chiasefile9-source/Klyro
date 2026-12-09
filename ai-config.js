/*!
 * Cấu hình trợ lý AI Klyro (nạp SAU klyro-config.js).
 *
 * CHẾ ĐỘ ĐANG DÙNG: proxy Google Apps Script (an toàn).
 * - Khóa Gemini được giữ trong Apps Script (Thuộc tính tập lệnh > LLM_API_KEY), KHÔNG nằm trong mã web.
 * - Chưa đặt LLM_API_KEY hoặc proxy lỗi → trợ lý vẫn trả lời bằng kho kiến thức tại chỗ (giá, gói, quy trình...).
 *
 * ⚠️ Không dán khóa API vào tệp này: mọi tệp .js của website đều công khai, ai mở web cũng đọc được khóa.
 *
 * Tắt trợ lý: enabled: false. Chỉ dùng kho kiến thức tại chỗ (không gọi AI): mode: 'local'.
 */
window.KLYRO_AI_CONFIG = Object.freeze({
  enabled: true,

  /* 'local' = chỉ dùng kho kiến thức tại chỗ; 'auto' = dùng AI nếu proxy sẵn sàng */
  mode: 'auto',

  role: 'apps-script',
  endpoint: (window.KLYRO_CONFIG && window.KLYRO_CONFIG.apiEndpoint) || '',
  model: 'gemini-flash-latest',
  fallbackModels: [],
  apiKey: '',

  requestTimeoutMs: 30000,
  maxInputChars: 800,
  maxHistory: 8,
  persistHistory: true
});

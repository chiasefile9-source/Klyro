// klyro-config.js
// Ô nào để trống ("") thì mục đó tự ẩn trên website.
const KLYRO_CONFIG = {
  brand: {
    name: "Klyro",
    domain: "https://ww.klyro.gt.tc",
    email: "cskh.klyro@gmail.com",       // email hỗ trợ hiển thị trên web
    facebook: "https://www.facebook.com/klyro.2026", // link fanpage thật
    phone: "",      // VD: "0901 234 567"  (để trống = ẩn)
    zalo: "",       // VD: "0901234567"    (để trống = ẩn)
    address: "",    // VD: "Quận 1, TP.HCM" (để trống = ẩn)
    hours: "11h - 21h hằng ngày",      // VD: "8h - 21h hằng ngày" (để trống = ẩn)
    credit: "Thiết kế bởi Klyro"
  },

  // Bắt buộc xác minh email bằng mã OTP khi đặt gói miễn phí.
  // Phải khớp với REQUIRE_OTP_FOR_FREE trong Code.gs (cùng bật hoặc cùng tắt).
  requireOtpForFree: true,

  // Gói miễn phí: chỉ nhận email Google (Gmail). Phải khớp với FREE_ALLOWED_EMAIL_DOMAINS trong Code.gs.
  freeEmailDomains: ["gmail.com", "googlemail.com"],

  // Thời gian nhận file (khách bắt buộc chọn khi đặt đơn). Không nhận đơn gấp trong ngày / qua ngày.
  // Phải khớp với MIN_LEAD_DAYS, MAX_LEAD_DAYS, DEADLINE_HOUR_MIN/MAX trong Code.gs.
  // minLeadDays: 2 = đặt hôm nay thì sớm nhất nhận vào ngày kia.
  // Mỗi gói có thể có minLeadDays riêng (lớn hơn mức chung) — xem gói Pro bên dưới; phải khớp với PACKAGES trong Code.gs.
  deadline: { minLeadDays: 2, maxLeadDays: 30, hourMin: 8, hourMax: 21, timezone: "Asia/Ho_Chi_Minh" },

  // Link Web App của Google Apps Script (Deploy > Web app)
  apiEndpoint: "https://script.google.com/macros/s/AKfycbx6N9u19NrRjCDQPMkK9asqa0JNzjOSujZSTv-uAWff3Sk1YSfw8jrpOLi1wRYTHZMf/exec",

  // Thông tin nhận thanh toán (VietQR).
  // enabled: false  -> trang thanh toán KHÔNG hiện mã QR, chỉ báo "Klyro sẽ gửi thông tin thanh toán qua liên hệ bạn đã nhập".
  // Khi có tài khoản ngân hàng thật: đổi enabled thành true, bankId là mã ngân hàng của VietQR
  // (VD: MB, VCB, TCB, ACB, BIDV, TPB...), accountNo là số tài khoản, accountName là tên chủ TK (in hoa, không dấu).
  // Lưu ý: "Zalopay" không phải mã ngân hàng của VietQR nên QR sẽ không quét được.
  payment: {
    enabled: true,
    bankId: "Techcombank",
    accountNo: "19077830529016",
    accountName: "NGUYEN VAN TUYEN",
    template: "compact2"
  },

  // Danh sách các gói dịch vụ. Giá ở đây chỉ để HIỂN THỊ — giá tính tiền thật nằm ở Apps Script (Code.gs).
  // Nếu đổi giá, nhớ đổi cả hai nơi.
  packages: [
    {
      id: "free",
      name: "Gói Trải Nghiệm Miễn Phí (Free)",
      price: 0,
      originalPrice: 35000,
      badge: "🎁 Tặng 1 lần dùng",
      isFree: true,
      slides: "3 - 5",
      delivery: "2 - 3 ngày",
      revisions: "không có lượt chỉnh sửa miễn phí",
      description: "Dành cho khách hàng mới trải nghiệm chất lượng thiết kế slide của Klyro.",
      features: [
        "Từ 3 - 5 slides mẫu định hình phong cách",
        "Bàn giao file PowerPoint (.pptx)",
        "Giới hạn: mỗi email Google (Gmail), mỗi SĐT/liên hệ và mỗi thiết bị chỉ dùng 1 lần",
        "Thời gian giao: 2 - 3 ngày"
      ]
    },
    {
      id: "basic",
      name: "Gói Tiêu Chuẩn (Standard)",
      price: 25000,
      originalPrice: 50000,
      badge: "🔥 Tiết kiệm nhất",
      slides: "10 - 15",
      delivery: "2 - 3 ngày",
      revisions: "2 lượt",
      description: "Phù hợp bài thuyết trình nhóm, báo cáo môn học cần sự gọn gàng, nghiêm túc.",
      features: [
        "Từ 10 - 15 slides bố cục chuẩn mực",
        "Phối màu & font chữ đồng bộ",
        "Bàn giao file PowerPoint (.pptx) & PDF",
        "Hỗ trợ chỉnh sửa 2 lần miễn phí",
        "Thời gian giao: 2 - 3 ngày (không nhận đơn gấp trong ngày / qua ngày)"
      ]
    },
    {
      id: "pro",
      name: "Gói Chuyên Nghiệp (Pro)",
      price: 90000,
      originalPrice: 130000,
      badge: "⭐ Phổ biến nhất",
      popular: true,
      minLeadDays: 3,
      slides: "15 - 22",
      delivery: "2 - 4 ngày",
      revisions: "3 lượt",
      description: "Đầu tư hình ảnh, hiệu ứng chuyển cảnh mượt mà để ghi điểm tuyệt đối.",
      features: [
        "Từ 15 - 22 slides thiết kế sáng tạo, độc bản",
        "Hiệu ứng Morph & Animation chuyên sâu",
        "Tặng kèm bộ icon & hình ảnh minh họa",
        "Hỗ trợ chỉnh sửa 3 lần miễn phí",
        "Thời gian giao: 2 - 4 ngày (chọn ngày nhận file cách ngày đặt ít nhất 3 ngày)"
      ]
    }
  ],

  // Mã giảm giá được tạo và quản lý tại trang admin-codes.html (lưu trên Google Sheet), không khai báo ở đây nữa.

  // Nhận xét thật của khách. Để [] thì mục này ẩn. Mỗi phần tử: { name: "Minh Anh", text: "...", role: "SV năm 2, ĐH ABC" }
  reviews: []
};

// Cho các script khác (trợ lý AI) đọc được cấu hình: "const" ở mức toàn cục không tự thành thuộc tính của window.
window.KLYRO_CONFIG = KLYRO_CONFIG;

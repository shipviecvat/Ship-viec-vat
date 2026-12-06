# SHIP VIỆC VẶT – Tuyên Quang | MVP 0.1

Bản MVP web/PWA chạy trên trình duyệt điện thoại và máy tính. Có thể thêm ra màn hình chính trên Android/iPhone khi triển khai qua HTTPS.

## Chức năng hiện có
- Khách hàng tạo yêu cầu: giao hàng, đi chợ hộ, việc nhà, sửa chữa, vận chuyển và việc vặt khác.
- Cộng tác viên gửi đăng ký và xem/nhận đơn đang mở.
- Quản trị xem thống kê, danh sách đơn và cập nhật trạng thái.
- Dữ liệu lưu tại `data/db.json`.
- Giao diện responsive và có service worker cơ bản.

## Chạy thử
Yêu cầu Node.js 18 trở lên, không cần cài thư viện ngoài.

```bash
node server.js
```
Mở http://localhost:3000

## Các API chính
- `GET /api/orders`
- `POST /api/orders`
- `GET /api/partners`
- `POST /api/partners`
- `GET /api/stats`
- `POST /api/orders/:id/claim`
- `PATCH /api/orders/:id/status`
- `POST /api/payments/create` (hiện trả về 501 vì chưa cấu hình cổng thanh toán)

## Quan trọng trước khi chạy kinh doanh thật
Đây là MVP kiểm thử luồng nghiệp vụ, chưa phải hệ thống production. Chưa có đăng nhập/xác thực, phân quyền, mã hóa dữ liệu nhạy cảm, chống spam, kiểm toán thao tác, cơ chế tranh chấp/hoàn tiền, định vị GPS trực tiếp, chat, định giá quãng đường, hoặc cổng thanh toán thật. Trang quản trị hiện không được bảo vệ; chỉ chạy nội bộ/local cho đến khi bổ sung bảo mật.

### Thanh toán trực tuyến
Cần chọn nhà cung cấp được cấp phép phù hợp tại Việt Nam (ví dụ cổng thanh toán/QR ngân hàng), hoàn tất hồ sơ merchant và cung cấp tài liệu tích hợp. Khóa bí mật phải được lưu phía máy chủ; xác nhận thanh toán chỉ dựa trên webhook/chữ ký hợp lệ từ nhà cung cấp, không dựa vào thông báo từ trình duyệt.

### Để phát hành
Cần máy chủ HTTPS, tên miền, cơ sở dữ liệu production (PostgreSQL khuyến nghị), sao lưu, giám sát, chính sách quyền riêng tư/điều khoản sử dụng, quy trình xác minh cộng tác viên và rà soát pháp lý/thuế. PWA có thể cài trên màn hình chính; muốn phát hành ứng dụng native trên App Store/Google Play cần bước đóng gói và kiểm thử riêng.

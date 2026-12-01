# Mochi – Web nền tảng robot đồng hành AI

Ba giao diện web cho robot đồng hành AI để bàn (ESP32-S3):

- **Robot giả lập** (`/gia-lap`) – đóng vai robot trên trình duyệt: khuôn mặt 9 biểu cảm, giữ nút/phím Space để nói (Web Speech API, tiếng Việt), trả lời stream + đọc bằng giọng nói, đo độ trễ VAD → STT → LLM → TTS, chế độ trình diễn toàn màn hình, giả lập sự kiện (lời nhắc, email, mất kết nối), kết nối WebSocket tới máy chủ thật hoặc chạy demo cục bộ.
- **Web quản lý** (`/app`) – danh sách robot, kích hoạt bằng mã 6 số, chi tiết robot (Tổng quan, Tính cách, Trí nhớ, Hội thoại + phân tích độ trễ, Tích hợp Google Calendar/Gmail/Thời tiết, Nhà cung cấp AI, Cài đặt), Lời nhắc (danh sách + lịch tuần), Cài đặt tài khoản, chế độ sáng/tối.
- **Trang giới thiệu** (`/`) – hero, tính năng, 3 bước, form đặt trước, FAQ.

Bản demo dùng dữ liệu mẫu lưu trong `localStorage` (chưa có backend).

```bash
npm install
npm run dev
```

Stack: Vite + React 18 + React Router. Font Be Vietnam Pro / JetBrains Mono.

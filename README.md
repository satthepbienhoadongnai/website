# Website Lê Văn Thiết — GitHub Pages

## Cấu trúc
- `index.html`: nội dung và cấu trúc trang
- `css/fonts.css`: khai báo font
- `css/main.css`: giao diện responsive và hiệu ứng CSS
- `js/main.js`: menu, cuộn trang, reveal, bộ đếm và các tương tác
- `vendor/`: ghi chú thư viện tùy chọn (bản này không cần GSAP/Lenis)
- `fonts/`: ghi chú font (đang tải qua Google Fonts)
- `img/`: ghi chú hình ảnh (giữ URL gốc từ levanthiet.com)

## Cài lên GitHub Pages
1. Tạo repository GitHub, ví dụ `website-cua-ban`.
2. Giải nén gói ZIP trên máy tính.
3. Mở repository → **Add file → Upload files**.
4. Kéo thả toàn bộ nội dung bên trong thư mục `website-cua-ban` (không kéo thư mục ZIP) vào trang Upload files.
5. Chọn **Commit changes**.
6. Vào **Settings → Pages**.
7. Trong **Build and deployment**, chọn **Deploy from a branch**.
8. Chọn branch `main`, folder `/(root)`, rồi **Save**.
9. Đợi GitHub Pages triển khai và mở URL được hiển thị ở phần Pages.

## Lưu ý
- Đặt `index.html` ở thư mục gốc repository để GitHub Pages nhận diện trang chủ.
- Hình ảnh vẫn lấy trực tiếp từ máy chủ `levanthiet.com`; cần internet và ảnh có thể không hiển thị nếu chủ máy chủ đổi/xóa đường dẫn.
- Font tải từ Google Fonts; cần internet.
- Các hiệu ứng của gói này dùng CSS/JavaScript thuần, không cần cài Node.js, npm, GSAP hoặc Lenis.
- Nếu repository là project site, GitHub Pages sẽ tự phục vụ từ thư mục root; các đường dẫn CSS/JS đều là đường dẫn tương đối nên chạy được dưới `/ten-repository/`.

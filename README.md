# English Zero to Hero

Website tự học **Đọc hiểu, Viết, Từ vựng và Ngữ pháp tiếng Anh** theo lộ trình tham chiếu CEFR từ **Pre-A1 đến C1** — hoàn toàn miễn phí, học ngay không cần đăng nhập hay tạo tài khoản.

---

## Tính năng chính

- **Không cần tài khoản & Lưu tiến độ cục bộ (`LocalStorage`):** Toàn bộ bài đã hoàn thành, vị trí mục đang đọc dở, kết quả kiểm tra đầu vào, từ vựng đã lưu, bản nháp bài viết và lịch sử điểm kiểm tra được lưu ngay trên trình duyệt, kèm tính năng **Xuất / Nhập file `.json`ầng từ `Pre-A1` → `C1`, vẽ biểu đồ năng lực từng bậc và gợi ý đúng cấp độ khởi đầu.** sao lưu an toàn.
- **Kiểm tra Trình độ Đầu vào (`/placement-test`):** 18 câu hỏi chẩn đoán phân t
- **Lộ trình phân hóa ngôn ngữ theo cấp độ (`/roadmap`, `/lessons`):**
  - **`Pre-A1`, `A1`, `A2`:** Giải thích lý thuyết, hướng dẫn và lời giải bằng tiếng Việt dễ hiểu kèm ví dụ song ngữ.
  - **`B1`, `B2`, `C1`:** Chế độ **100% English Immersion** từ nội dung bài học, ngữ pháp đến bài tập và đề kiểm tra.
- **Hệ thống 12 Thì & 75 Động từ bất quy tắc (`/grammar`, `/irregular-verbs`):** Sơ đồ ma trận trọn bộ 12 Thì, 21 chủ điểm ngữ pháp cốt lõi, và bảng 75 động từ bất quy tắc chia theo 5 quy luật ghi nhớ kèm chế độ luyện gõ `V2 – V3`.
- **Từ vựng, Flashcard & Tra từ điển Trực tuyến (`/vocabulary`, phím tắt `Ctrl + K`):** Tra từ Anh – Anh/Việt trực tiếp với phát âm người bản xứ, lật thẻ Flashcard bằng bàn phím và lưu từ mới vào kho ôn tập cá nhân.
- **Đọc hiểu Split-view (`/reading`) & Luyện viết Đối chiếu (`/writing`):** Đọc văn bản 2 cột kèm bấm tra từ highlight tại chỗ; luyện viết từ câu đơn đến email/bài luận có đếm số từ, tự động lưu nháp, đối chiếu song song bài mẫu và checklist tự chấm.
- **Phòng Luyện tập (`/practice`) & Ôn tập Ngắt quãng (`/review`):** Luyện tập đủ 6 dạng bài tập và tự động nhắc ôn theo chu kỳ `1 → 3 → 7 → 14 ngày` cho từ đã đánh dấu & câu từng làm sai.

---

## Yêu cầu môi trường & Cách chạy trên máy (Local)

Yêu cầu **Node.js >= 18**.

```bash
# 1. Cài đặt thư viện
npm install

# 2. Chạy môi trường phát triển (Development)
npm run dev

# 3. Kiểm định toàn vẹn dữ liệu JSON giáo trình
npm run validate:data

# 4. Kiểm tra kiểu TypeScript và đóng gói Production (ra thư mục dist/)
npm run build

# 5. Xem thử bản build Production tại máy
npm run preview
```

---

## Cách tự thêm Bài học / Từ vựng / Bài tập mới

Toàn bộ giáo trình được tách rời khỏi giao diện trong thư mục `src/data/`:

- `src/data/levels.json` & `src/data/chapters.json`: Định nghĩa cấp độ và chương học.
- `src/data/lessons/{pre-a1,a1,a2,b1,b2,c1}.json`: Nội dung bài học theo từng cấp độ (hỗ trợ 7 loại section: `theory`, `example`, `note`, `image`, `vocabulary`, `reading`, `exercise`).
- `src/data/vocabulary/{pre-a1,a1,a2}.json`: Dữ liệu từ vựng.
- `src/data/grammar/topics.json` & `irregular-verbs.json`: Chủ điểm ngữ pháp & động từ bất quy tắc.
- `src/data/reading/passages.json` & `src/data/writing/prompts.json`: Đề đọc hiểu & đề luyện viết.
- `src/data/exercises/*.json` & `src/data/quizzes/*.json`: Câu hỏi bài tập & đề kiểm tra.

> **Mẹo kiểm tra an toàn:** Sau khi chỉnh sửa hoặc thêm nội dung vào bất kỳ file `.json` nào, hãy chạy `npm run validate:data` để hệ thống tự động rà soát trùng ID, sai liên kết `wordIds`/`exerciseIds` hoặc thiếu đáp án.

---

## Hướng dẫn Tự Deploy (Static Hosting)

Dự án đã được cấu hình sẵn file chống lỗi `404` khi nhấn `F5` ở các đường dẫn con cho cả **Vercel** ([vercel.json](./vercel.json)) và **Netlify / Cloudflare Pages** ([public/_redirects](./public/_redirects)).

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Biến môi trường (Environment Variables):** Không cần bất kỳ biến môi trường hay API key nào.

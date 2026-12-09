import { Link } from 'react-router-dom';

/**
 * Chân trang gọn nhẹ với lối tắt và lưu ý về khung tham chiếu CEFR & sao lưu dữ liệu.
 */
export function Footer() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="leading-relaxed">
          <strong className="font-semibold text-slate-700">English Zero to Hero</strong> — Nền
          tảng tự học đọc hiểu &amp; viết tiếng Anh miễn phí. Nội dung tham chiếu theo khung
          CEFR.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Link to="/roadmap" className="hover:text-brand-700 hover:underline">
            Lộ trình học
          </Link>
          <Link to="/lessons" className="hover:text-brand-700 hover:underline">
            Bài học
          </Link>
          <Link to="/progress" className="hover:text-brand-700 hover:underline">
            Sao lưu tiến độ (JSON)
          </Link>
        </div>
      </div>
    </footer>
  );
}

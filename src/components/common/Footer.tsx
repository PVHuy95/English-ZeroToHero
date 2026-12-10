import { Link } from 'react-router-dom';

/**
 * Chân trang gọn nhẹ với lối tắt, lưu ý khung tham chiếu CEFR và dòng bản quyền tác giả.
 */
export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-slate-500 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="leading-relaxed">
            <strong className="font-semibold text-slate-700">English Zero to Hero</strong> —
            Nền tảng tự học đọc hiểu &amp; viết tiếng Anh miễn phí. Nội dung tham chiếu theo
            khung CEFR.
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

        <div className="mt-4 border-t border-slate-100 pt-4 text-center text-sm text-slate-600">
          © {currentYear}{' '}
          <strong className="font-bold text-slate-900">English Zero to Hero</strong> · Phát
          triển bởi{' '}
          <a
            href="https://github.com/PVHuy95"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#df6252] transition-colors hover:underline dark:text-[#f48375]"
          >
            PVHuy
          </a>
        </div>
      </div>
    </footer>
  );
}

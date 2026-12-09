import { Compass, Home } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Trang 404 thân thiện khi người dùng truy cập đường dẫn không tồn tại.
 */
export function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
      <span className="rounded-full bg-brand-50 px-4 py-1.5 text-sm font-bold text-brand-700">
        Lỗi 404
      </span>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">
        Không tìm thấy trang bạn yêu cầu
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        Đường dẫn có thể đã thay đổi hoặc bị gõ sai. Hãy quay về Trang chủ hoặc mở Lộ trình
        học tập để tiếp tục.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>Về Trang chủ</span>
        </Link>
        <Link
          to="/roadmap"
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <Compass className="h-4 w-4" aria-hidden="true" />
          <span>Xem Lộ trình</span>
        </Link>
      </div>
    </div>
  );
}

import {
  BookOpen,
  CheckCircle2,
  Compass,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ThemeMode } from '../../types/progress';

interface HeaderProps {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onOpenDictionary: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  completedCount: number;
  totalLessonsCount: number;
}

/**
 * Thanh tiêu đề cố định phía trên, hiển thị thương hiệu, nút Tra từ điển nhanh (Ctrl+K),
 * chuyển đổi giao diện Sáng/Tối, tiến độ và menu mobile.
 */
export function Header({
  isSidebarOpen,
  onToggleSidebar,
  onOpenDictionary,
  theme,
  onToggleTheme,
  completedCount,
  totalLessonsCount,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={isSidebarOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            aria-expanded={isSidebarOpen}
            className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
          >
            {isSidebarOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <Link to="/" className="flex items-center gap-2.5 rounded-lg py-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <span className="block text-base font-bold leading-tight text-slate-900">
                English Zero to Hero
              </span>
              <span className="hidden text-xs text-slate-500 sm:block">
                Tự học Đọc hiểu &amp; Viết • Không cần tài khoản
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenDictionary}
            title="Mở từ điển Online nhanh (Ctrl + K)"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
          >
            <Search className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            <span>Tra từ điển</span>
            <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[10px] text-slate-400 md:inline">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
            }
            title={theme === 'dark' ? 'Chế độ Sáng' : 'Chế độ Tối'}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-slate-600" aria-hidden="true" />
            )}
          </button>

          <Link
            to="/progress"
            title="Xem chi tiết tiến độ học tập"
            className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-brand-300 hover:bg-brand-50 sm:inline-flex"
          >
            <CheckCircle2 className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <span>
              Đã xong:{' '}
              <strong className="font-semibold text-slate-900">
                {completedCount}/{totalLessonsCount}
              </strong>{' '}
              bài
            </span>
          </Link>

          <Link
            to="/roadmap"
            className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Lộ trình</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

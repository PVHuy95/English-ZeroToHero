import {
  BarChart3,
  BookMarked,
  BookOpenCheck,
  ClipboardCheck,
  Compass,
  FileText,
  GraduationCap,
  Home,
  Languages,
  PenTool,
  RotateCcw,
  ShieldCheck,
  Table2,
  Target,
  Wand2,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  end?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Lộ trình chính',
    items: [
      { to: '/', label: 'Trang chủ', icon: Home, end: true },
      { to: '/placement-test', label: 'Kiểm tra đầu vào', icon: Target },
      { to: '/roadmap', label: 'Lộ trình CEFR', icon: Compass },
      { to: '/lessons', label: 'Danh sách bài học', icon: GraduationCap },
    ],
  },
  {
    title: 'Kỹ năng & Kiến thức',
    items: [
      { to: '/vocabulary', label: 'Từ vựng & Từ điển', icon: Languages },
      { to: '/grammar', label: 'Chủ điểm & 12 Thì', icon: BookMarked },
      { to: '/irregular-verbs', label: 'Động từ bất quy tắc', icon: Table2 },
      { to: '/reading', label: 'Luyện Đọc hiểu', icon: FileText },
      { to: '/writing', label: 'Luyện Viết', icon: PenTool },
    ],
  },
  {
    title: 'Kiểm tra',
    items: [
      { to: '/practice', label: 'Luyện tập', icon: Wand2 },
      { to: '/quizzes', label: 'Đề kiểm tra cấp độ', icon: ClipboardCheck },
      { to: '/review', label: 'Ôn tập ngắt quãng', icon: RotateCcw },
      { to: '/progress', label: 'Tiến độ & Sao lưu', icon: BarChart3 },
    ],
  },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Thanh điều hướng bên trái (cố định trên màn hình lớn, dạng ngăn kéo có hỗ trợ phím Escape trên mobile).
 */
export function Sidebar({ isOpen, onClose }: SidebarProps) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const navContent = (
    <div className="flex h-full flex-col justify-between px-3 py-5">
      <nav aria-label="Điều hướng chính" className="space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {group.title}
            </p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-brand-50 text-brand-700'
                            : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
        <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-800">
          <ShieldCheck className="h-4 w-4 text-brand-600" aria-hidden="true" />
          <span>Học ngay không cần đăng nhập</span>
        </div>
        <p className="leading-relaxed">
          Tiến độ của bạn được lưu trực tiếp trên trình duyệt này. Bạn có thể xuất file JSON
          sao lưu bất cứ lúc nào ở mục{' '}
          <NavLink
            to="/progress"
            onClick={onClose}
            className="font-medium text-brand-700 underline hover:text-brand-800"
          >
            Tiến độ
          </NavLink>
          .
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
          {navContent}
        </div>
      </aside>

      {/* Mobile drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-4">
              <BookOpenCheck className="h-5 w-5 text-brand-600" aria-hidden="true" />
              <span className="font-bold text-slate-900">Danh mục học tập</span>
            </div>
            <div className="flex-1 overflow-y-auto">{navContent}</div>
          </aside>
        </div>
      )}
    </>
  );
}

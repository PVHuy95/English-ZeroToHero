import { CheckCircle2, ChevronDown, ChevronUp, Circle, Clock, ListTree } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getChaptersWithLessonsByLevel,
  getLevelById,
} from '../../services/contentService';
import { getLessonStatus } from '../../services/progressService';
import type { LevelId } from '../../types/content';
import type { UserProgress } from '../../types/progress';
import { LevelBadge } from '../common/LevelBadge';

interface LessonCurriculumSidebarProps {
  currentLessonId: string;
  levelId: LevelId;
  progress: UserProgress;
}

/**
 * Sidebar mục lục Chương / Bài thuộc cấp độ hiện tại bên trong trang Chi tiết bài học.
 * Tự động thu gọn dạng hộp đóng/mở trên màn hình nhỏ (mobile/tablet) và hiển thị cố định trên màn hình lớn.
 */
export function LessonCurriculumSidebar({
  currentLessonId,
  levelId,
  progress,
}: LessonCurriculumSidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const level = getLevelById(levelId);
  const groups = getChaptersWithLessonsByLevel(levelId);

  const renderStatusIcon = (lessonId: string) => {
    const status = getLessonStatus(progress, lessonId);
    if (status === 'completed') {
      return (
        <CheckCircle2
          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
          aria-label="Đã hoàn thành"
        />
      );
    }
    if (status === 'in-progress') {
      return (
        <Clock
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
          aria-label="Đang học"
        />
      );
    }
    return (
      <Circle
        className="mt-0.5 h-4 w-4 shrink-0 text-slate-300"
        aria-label="Chưa học"
      />
    );
  };

  const listBody = (
    <div className="space-y-4">
      {groups.map(({ chapter, lessons }) => (
        <div key={chapter.id}>
          <p className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
            {chapter.title}
          </p>
          <ul className="space-y-1">
            {lessons.map((item) => {
              const isCurrent = item.id === currentLessonId;
              return (
                <li key={item.id}>
                  <Link
                    to={`/lesson/${item.slug}`}
                    onClick={() => setMobileOpen(false)}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`flex items-start gap-2.5 rounded-xl px-3 py-2 text-xs leading-snug transition-colors ${
                      isCurrent
                        ? 'bg-brand-50 font-bold text-brand-800 ring-1 ring-brand-200'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {renderStatusIcon(item.id)}
                    <span>
                      Bài {item.order}: {item.title}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <aside aria-label="Danh sách bài cùng cấp độ" className="w-full xl:w-72 xl:shrink-0">
      {/* Nút đóng/mở trên mobile & tablet */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          className="flex w-full items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-2">
            <ListTree className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <span className="text-sm font-bold text-slate-900">
              Danh sách bài học cấp độ {level?.code ?? levelId.toUpperCase()}
            </span>
          </div>
          {mobileOpen ? (
            <ChevronUp className="h-4 w-4 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" aria-hidden="true" />
          )}
        </button>

        {mobileOpen && (
          <div className="mt-4 border-t border-slate-100 pt-4">{listBody}</div>
        )}
      </div>

      {/* Khung cố định trên màn hình rộng xl */}
      <div className="sticky top-20 hidden max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:block">
        <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-3">
          <span className="text-sm font-bold text-slate-900">Mục lục cấp độ</span>
          <LevelBadge levelId={levelId} />
        </div>
        {listBody}
      </div>
    </aside>
  );
}

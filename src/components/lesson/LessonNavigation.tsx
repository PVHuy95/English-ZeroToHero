import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Lesson } from '../../types/content';

interface LessonNavigationProps {
  isCompleted: boolean;
  onToggleComplete: () => void;
  previousLesson: Lesson | null;
  nextLesson: Lesson | null;
  englishOnly?: boolean;
}

/**
 * Khối đánh dấu hoàn thành bài học và điều hướng chuyển tiếp Bài trước / Bài tiếp theo.
 */
export function LessonNavigation({
  isCompleted,
  onToggleComplete,
  previousLesson,
  nextLesson,
  englishOnly = false,
}: LessonNavigationProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row">
        <div>
          <p className="font-bold text-slate-900">
            {isCompleted
              ? englishOnly
                ? 'You have completed this lesson!'
                : 'Bạn đã hoàn thành bài học này!'
              : englishOnly
                ? 'Mastered the concepts and completed the practice tasks?'
                : 'Đã nắm vững lý thuyết và làm xong bài tập?'}
          </p>
          <p className="text-xs text-slate-500">
            {englishOnly
              ? 'Mark as completed to update your roadmap progress in this browser.'
              : 'Đánh dấu hoàn thành để cập nhật thanh tiến độ lộ trình trên trình duyệt của bạn.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleComplete}
          className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors ${
            isCompleted
              ? 'border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
              : 'bg-brand-600 text-white shadow-sm hover:bg-brand-700'
          }`}
        >
          {isCompleted ? (
            <>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{englishOnly ? 'Mark In-Progress' : 'Đặt lại đang học'}</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{englishOnly ? 'Mark as Completed' : 'Đánh dấu hoàn thành'}</span>
            </>
          )}
        </button>
      </div>

      <nav aria-label="Lesson navigation" className="grid gap-3 sm:grid-cols-2">
        {previousLesson ? (
          <Link
            to={`/lesson/${previousLesson.slug}`}
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-brand-300 hover:bg-brand-50/30"
          >
            <ArrowLeft className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <div className="min-w-0">
              <span className="block text-xs text-slate-500">
                {englishOnly ? 'Previous Lesson' : 'Bài trước'}
              </span>
              <span className="block truncate text-sm font-semibold text-slate-900">
                {previousLesson.title}
              </span>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextLesson && (
          <Link
            to={`/lesson/${nextLesson.slug}`}
            className="flex items-center justify-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right transition-colors hover:border-brand-300 hover:bg-brand-50/30"
          >
            <div className="min-w-0">
              <span className="block text-xs text-slate-500">
                {englishOnly ? 'Next Lesson' : 'Bài tiếp theo'}
              </span>
              <span className="block truncate text-sm font-semibold text-slate-900">
                {nextLesson.title}
              </span>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
          </Link>
        )}
      </nav>
    </div>
  );
}

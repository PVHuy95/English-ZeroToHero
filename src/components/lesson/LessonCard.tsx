import { ArrowRight, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Lesson } from '../../types/content';
import type { LearningStatus } from '../../types/progress';
import { LevelBadge } from '../common/LevelBadge';
import { StatusBadge } from '../common/StatusBadge';

interface LessonCardProps {
  lesson: Lesson;
  status: LearningStatus;
  chapterTitle?: string;
}

/**
 * Thẻ hiển thị tóm tắt một bài học kèm cấp độ, thời lượng và trạng thái học tập.
 */
export function LessonCard({ lesson, status, chapterTitle }: LessonCardProps) {
  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-brand-300 hover:shadow-md">
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LevelBadge levelId={lesson.levelId} />
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {lesson.durationMinutes} phút
            </span>
          </div>
          <StatusBadge status={status} />
        </div>

        {chapterTitle && (
          <p className="mb-1 text-xs font-medium text-slate-500">{chapterTitle}</p>
        )}

        <h3 className="mb-1.5 text-base font-bold text-slate-900 group-hover:text-brand-700">
          <Link to={`/lesson/${lesson.slug}`} className="focus:outline-none">
            {lesson.title}
          </Link>
        </h3>

        <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
          {lesson.summary}
        </p>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3">
        <Link
          to={`/lesson/${lesson.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-800"
        >
          <span>
            {status === 'completed'
              ? 'Xem lại bài học'
              : status === 'in-progress'
                ? 'Tiếp tục học'
                : 'Bắt đầu bài học'}
          </span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </article>
  );
}

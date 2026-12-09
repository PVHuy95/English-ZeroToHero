import { Clock, Filter, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LessonCard } from '../components/lesson/LessonCard';
import { useProgress } from '../hooks/useProgress';
import {
  getAllChapters,
  getAllLessons,
  getChapterById,
  getChaptersByLevel,
  getLevels,
} from '../services/contentService';
import { getLessonStatus } from '../services/progressService';
import type { LevelId } from '../types/content';
import type { LearningStatus } from '../types/progress';

/**
 * Trang Danh sách bài học (/lessons): Tìm kiếm từ khóa và lọc theo cấp độ, chương học, trạng thái hoàn thành.
 */
export function Lessons() {
  const { progress } = useProgress();
  const allLessons = getAllLessons();
  const levels = getLevels();

  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<LevelId | 'all'>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<LearningStatus | 'all'>('all');

  const availableChapters = useMemo(() => {
    if (levelFilter === 'all') {
      return getAllChapters();
    }
    return getChaptersByLevel(levelFilter);
  }, [levelFilter]);

  const handleLevelChange = (nextLevel: LevelId | 'all') => {
    setLevelFilter(nextLevel);
    setChapterFilter('all');
  };

  const filteredLessons = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return allLessons.filter((lesson) => {
      if (levelFilter !== 'all' && lesson.levelId !== levelFilter) {
        return false;
      }

      if (chapterFilter !== 'all' && lesson.chapterId !== chapterFilter) {
        return false;
      }

      const status = getLessonStatus(progress, lesson.id);
      if (statusFilter !== 'all' && status !== statusFilter) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      return (
        lesson.title.toLowerCase().includes(normalizedQuery) ||
        lesson.subtitle.toLowerCase().includes(normalizedQuery) ||
        lesson.summary.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [allLessons, chapterFilter, levelFilter, progress, query, statusFilter]);

  const totalMinutes = useMemo(
    () => filteredLessons.reduce((sum, item) => sum + item.durationMinutes, 0),
    [filteredLessons],
  );

  const hasActiveFilter =
    query.trim() !== '' ||
    levelFilter !== 'all' ||
    chapterFilter !== 'all' ||
    statusFilter !== 'all';

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb
          items={[{ label: 'Trang chủ', to: '/' }, { label: 'Danh sách bài học' }]}
        />
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Danh sách bài học</h1>
        <p className="mt-1 text-sm text-slate-600">
          Tìm kiếm theo chủ đề và lọc nhanh bài học theo cấp độ CEFR, chương hoặc trạng thái
          của bạn.
        </p>
      </div>

      {/* Bộ lọc & Tìm kiếm 4 tiêu chí */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="lesson-search"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Tìm kiếm từ khóa
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="lesson-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Chữ cái, hiện tại đơn, in on at..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="level-select"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Cấp độ CEFR
          </label>
          <select
            id="level-select"
            value={levelFilter}
            onChange={(e) => handleLevelChange(e.target.value as LevelId | 'all')}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500"
          >
            <option value="all">Tất cả cấp độ</option>
            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.code} — {level.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="chapter-select"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Chương học
          </label>
          <select
            id="chapter-select"
            value={chapterFilter}
            onChange={(e) => setChapterFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500"
          >
            <option value="all">Tất cả các chương</option>
            {availableChapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id}>
                [{chapter.levelId.toUpperCase()}] {chapter.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="status-select"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Trạng thái học
          </label>
          <select
            id="status-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as LearningStatus | 'all')}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="not-started">Chưa học</option>
            <option value="in-progress">Đang học</option>
            <option value="completed">Đã hoàn thành</option>
          </select>
        </div>
      </div>

      {/* Thanh tóm tắt số lượng kết quả */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
            <Filter className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            Hiển thị {filteredLessons.length} / {allLessons.length} bài học
          </span>
          <span className="inline-flex items-center gap-1 text-slate-500">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Tổng thời lượng: ~{totalMinutes} phút
          </span>
        </div>

        {hasActiveFilter && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setLevelFilter('all');
              setChapterFilter('all');
              setStatusFilter('all');
            }}
            className="font-semibold text-brand-700 hover:underline"
          >
            Xóa toàn bộ bộ lọc
          </button>
        )}
      </div>

      {/* Kết quả */}
      {filteredLessons.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="font-semibold text-slate-800">Không tìm thấy bài học phù hợp</p>
          <p className="mt-1 text-sm text-slate-500">
            Cấp độ hoặc bộ lọc bạn chọn hiện chưa có bài học khớp từ khóa.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setLevelFilter('all');
              setChapterFilter('all');
              setStatusFilter('all');
            }}
            className="mt-4 rounded-xl bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredLessons.map((lesson) => {
            const chapter = getChapterById(lesson.chapterId);
            return (
              <LessonCard
                key={lesson.id}
                lesson={lesson}
                status={getLessonStatus(progress, lesson.id)}
                chapterTitle={chapter?.title}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

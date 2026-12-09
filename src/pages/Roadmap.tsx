import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  Star,
  Target,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { ProgressBar } from '../components/common/ProgressBar';
import { StatusBadge } from '../components/common/StatusBadge';
import { useProgress } from '../hooks/useProgress';
import {
  getChaptersByLevel,
  getLessonsByChapter,
  getLessonsByLevel,
  getLevels,
  getPrimaryCourse,
} from '../services/contentService';
import { getLessonStatus } from '../services/progressService';
import type { LevelId } from '../types/content';
import type { LearningStatus } from '../types/progress';

/**
 * Trang Lộ trình (/roadmap): Hiển thị 6 cấp độ từ Pre-A1 đến C1,
 * danh sách chương, bài học và trạng thái học tập thực tế.
 */
export function Roadmap() {
  const { progress } = useProgress();
  const course = getPrimaryCourse();
  const levels = getLevels();

  const [selectedLevelFilter, setSelectedLevelFilter] = useState<LevelId | 'all'>('all');
  const [collapsedChapters, setCollapsedChapters] = useState<Record<string, boolean>>({});

  const visibleLevels =
    selectedLevelFilter === 'all'
      ? levels
      : levels.filter((level) => level.id === selectedLevelFilter);

  const toggleChapter = (chapterId: string) => {
    setCollapsedChapters((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };

  const getLevelLearningStatus = (
    totalLessons: number,
    completedCount: number,
    inProgressCount: number,
  ): LearningStatus => {
    if (totalLessons === 0) {
      return 'not-started';
    }
    if (completedCount === totalLessons) {
      return 'completed';
    }
    if (completedCount > 0 || inProgressCount > 0) {
      return 'in-progress';
    }
    return 'not-started';
  };

  return (
    <div className="space-y-8">
      <div>
        <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Lộ trình học' }]} />
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{course.title}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          {course.description} Bạn được gợi ý học tuần tự từ cấp độ thấp đến cao để nắm chắc
          gốc rễ, nhưng toàn bộ bài học đều mở tự do — không khóa bắt buộc.
        </p>
      </div>

      {/* Gợi ý Kiểm tra trình độ đầu vào trên trang Lộ trình */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50/60 p-4 sm:flex-row sm:items-center sm:px-5">
        <div className="flex items-start gap-3 text-xs leading-relaxed text-slate-800 sm:text-sm">
          <Target className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
          {progress.placementResult ? (
            <p>
              <strong>Kết quả Kiểm tra đầu vào của bạn:</strong> Hệ thống gợi ý bạn tập trung
              từ cấp độ{' '}
              <strong className="text-brand-800">
                {progress.placementResult.recommendedLevel.toUpperCase()}
              </strong>{' '}
              ({progress.placementResult.score}/{progress.placementResult.total} câu). Các cấp
              độ từ <strong>B1 – C1</strong> sử dụng <strong>100% Tiếng Anh</strong>.
            </p>
          ) : (
            <p>
              <strong>Chưa biết nên học từ cấp độ nào?</strong> Hãy làm bài Kiểm tra trình độ
              đầu vào (18 câu • ~5 phút) để xem năng lực hiện tại của bạn đang ở đâu trên
              khung Pre-A1 → C1.
            </p>
          )}
        </div>

        <Link
          to="/placement-test"
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 sm:text-sm"
        >
          <span>
            {progress.placementResult ? 'Xem lại / Đánh giá lại' : 'Kiểm tra đầu vào'}
          </span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Bộ lọc cấp độ nhanh */}
      <div
        role="tablist"
        aria-label="Lọc theo cấp độ CEFR"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          onClick={() => setSelectedLevelFilter('all')}
          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
            selectedLevelFilter === 'all'
              ? 'bg-brand-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          Tất cả cấp độ ({levels.length})
        </button>

        {levels.map((level) => (
          <button
            key={level.id}
            type="button"
            onClick={() => setSelectedLevelFilter(level.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              selectedLevelFilter === level.id
                ? 'bg-brand-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {level.code}
          </button>
        ))}
      </div>

      {/* Danh sách chi tiết từng cấp độ */}
      <div className="space-y-8">
        {visibleLevels.map((level) => {
          const levelChapters = getChaptersByLevel(level.id);
          const levelLessons = getLessonsByLevel(level.id);
          const completedCount = levelLessons.filter(
            (lesson) => getLessonStatus(progress, lesson.id) === 'completed',
          ).length;
          const inProgressCount = levelLessons.filter(
            (lesson) => getLessonStatus(progress, lesson.id) === 'in-progress',
          ).length;
          const levelStatus = getLevelLearningStatus(
            levelLessons.length,
            completedCount,
            inProgressCount,
          );

          return (
            <section
              key={level.id}
              id={`level-${level.id}`}
              className="scroll-mt-20 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
            >
              {/* Đầu mục cấp độ */}
              <div className="border-b border-slate-100 bg-slate-50/70 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <LevelBadge levelId={level.id} size="md" />
                    {progress.placementResult?.recommendedLevel === level.id && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-bold text-white">
                        <Star className="h-3 w-3" aria-hidden="true" />
                        Cấp độ gợi ý cho bạn
                      </span>
                    )}
                    <span className="text-xs font-medium text-slate-500">
                      {levelChapters.length} chương • {levelLessons.length} bài học hiện có
                    </span>
                  </div>
                  {levelLessons.length > 0 ? (
                    <StatusBadge status={levelStatus} />
                  ) : (
                    <span className="rounded-full border border-slate-200 bg-white px-3 py-0.5 text-xs font-medium text-slate-500">
                      Sắp ra mắt sau MVP
                    </span>
                  )}
                </div>

                <h2 className="mt-3 text-xl font-bold text-slate-900">
                  {level.code}: {level.title}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{level.description}</p>

                {/* Mục tiêu đạt được */}
                <ul className="mt-4 grid gap-2 sm:grid-cols-3">
                  {level.targetSkills.map((skill) => (
                    <li
                      key={skill}
                      className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-white p-3 text-xs leading-relaxed text-slate-700"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600"
                        aria-hidden="true"
                      />
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>

                {levelLessons.length > 0 && (
                  <div className="mt-5 max-w-md">
                    <ProgressBar
                      value={completedCount}
                      max={levelLessons.length}
                      label={`Tiến độ cấp độ ${level.code}`}
                    />
                  </div>
                )}
              </div>

              {/* Danh sách chương & bài học trong cấp độ */}
              <div className="divide-y divide-slate-100 p-4 sm:p-6">
                {levelChapters.map((chapter) => {
                  const chapterLessons = getLessonsByChapter(chapter.id);
                  const isCollapsed = collapsedChapters[chapter.id] ?? false;

                  return (
                    <div key={chapter.id} className="py-4 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => toggleChapter(chapter.id)}
                        aria-expanded={!isCollapsed}
                        className="flex w-full items-start justify-between gap-4 rounded-xl p-2 text-left transition-colors hover:bg-slate-50"
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                            <Layers className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-slate-900">
                              {chapter.title}
                            </h3>
                            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                              {chapter.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 pt-1 text-xs font-medium text-slate-500">
                          <span>{chapterLessons.length} bài</span>
                          {isCollapsed ? (
                            <ChevronDown className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ChevronUp className="h-4 w-4" aria-hidden="true" />
                          )}
                        </div>
                      </button>

                      {!isCollapsed && (
                        <div className="mt-3 pl-2 sm:pl-11">
                          {chapterLessons.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-3 text-xs text-slate-500">
                              Nội dung bài học của chương này đang được biên soạn cho giai
                              đoạn mở rộng tiếp theo.
                            </div>
                          ) : (
                            <ul className="space-y-2.5">
                              {chapterLessons.map((lesson) => {
                                const status = getLessonStatus(progress, lesson.id);
                                return (
                                  <li key={lesson.id}>
                                    <Link
                                      to={`/lesson/${lesson.slug}`}
                                      className="group flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-all hover:border-brand-300 hover:bg-brand-50/20 sm:flex-row sm:items-center"
                                    >
                                      <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                                            <BookOpen
                                              className="h-3.5 w-3.5"
                                              aria-hidden="true"
                                            />
                                            Bài {lesson.order}
                                          </span>
                                          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                                            <Clock
                                              className="h-3.5 w-3.5"
                                              aria-hidden="true"
                                            />
                                            {lesson.durationMinutes} phút
                                          </span>
                                          <StatusBadge status={status} />
                                        </div>
                                        <p className="font-semibold text-slate-900 group-hover:text-brand-700">
                                          {lesson.title}
                                        </p>
                                        <p className="text-xs text-slate-600">
                                          {lesson.subtitle}
                                        </p>
                                      </div>

                                      <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-700">
                                        <span>
                                          {status === 'completed'
                                            ? 'Ôn lại'
                                            : status === 'in-progress'
                                              ? 'Học tiếp'
                                              : 'Vào học'}
                                        </span>
                                        <ArrowRight
                                          className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                                          aria-hidden="true"
                                        />
                                      </span>
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

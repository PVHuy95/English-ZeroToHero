import { Bookmark, Clock, Globe } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { StatusBadge } from '../components/common/StatusBadge';
import { LessonCurriculumSidebar } from '../components/lesson/LessonCurriculumSidebar';
import { LessonNavigation } from '../components/lesson/LessonNavigation';
import { SectionRenderer } from '../components/lesson/SectionRenderer';
import { useProgress } from '../hooks/useProgress';
import {
  getAdjacentLessons,
  getChapterById,
  getLessonBySlug,
  getLevelById,
} from '../services/contentService';
import { getLessonStatus, loadUserProgress } from '../services/progressService';
import type { LessonSection } from '../types/content';
import { isEnglishImmersionLevel } from '../utils/immersion';
import { NotFound } from './NotFound';

function getSectionLabel(section: LessonSection, index: number): string {
  if ('title' in section && section.title) {
    return section.title;
  }

  const defaultLabels: Record<LessonSection['type'], string> = {
    theory: 'Lý thuyết',
    example: 'Ví dụ minh họa',
    note: 'Lưu ý',
    image: 'Sơ đồ minh họa',
    vocabulary: 'Từ vựng trọng tâm',
    reading: 'Bài đọc ứng dụng',
    exercise: 'Bài tập vận dụng',
  };

  return `${index + 1}. ${defaultLabels[section.type]}`;
}

/**
 * Trang Chi tiết bài học (/lesson/:slug):
 * - Breadcrumb đầy đủ Trang chủ > Cấp độ > Chương > Bài
 * - Sidebar mục lục chương/bài cùng cấp độ (có thể đóng/mở trên mobile)
 * - Mục lục nhảy nhanh các section + tự động lưu & khôi phục vị trí đọc dở (lastSectionId)
 * - Render đầy đủ 7 loại section từ JSON qua SectionRenderer
 */
export function LessonDetail() {
  const { slug } = useParams<{ slug: string }>();
  const {
    progress,
    visitLesson,
    saveLastSection,
    toggleLessonDone,
    toggleBookmarkWord,
  } = useProgress();

  const lesson = slug ? getLessonBySlug(slug) : undefined;
  const [resumeSectionId, setResumeSectionId] = useState<string | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);

  // Ghi nhận mở bài học và kiểm tra xem trước đó người dùng có đang đọc dở ở một section sâu hơn không
  useEffect(() => {
    if (!lesson) {
      return;
    }

    const snapshot = loadUserProgress();
    const savedSectionId = snapshot.lessonProgress[lesson.id]?.lastSectionId ?? null;
    const firstSectionId = lesson.sections[0]?.id ?? null;

    const hasValidDeepSection =
      savedSectionId !== null &&
      savedSectionId !== firstSectionId &&
      lesson.sections.some((sec) => sec.id === savedSectionId);

    setResumeSectionId(hasValidDeepSection ? savedSectionId : null);
    setActiveSectionId(savedSectionId ?? firstSectionId);

    visitLesson(lesson.id, lesson.slug, savedSectionId ?? firstSectionId);
  }, [lesson, visitLesson]);

  // Theo dõi cuộn trang qua từng section để lưu lastSectionId tự động
  useEffect(() => {
    if (!lesson || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const elements = lesson.sections
      .map((sec) => document.getElementById(sec.id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target.id) {
          setActiveSectionId(visible.target.id);
          saveLastSection(lesson.id, lesson.slug, visible.target.id);
        }
      },
      {
        rootMargin: '-20% 0px -65% 0px',
        threshold: 0.1,
      },
    );

    elements.forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
    };
  }, [lesson, saveLastSection]);

  if (!lesson) {
    return <NotFound />;
  }

  const level = getLevelById(lesson.levelId);
  const chapter = getChapterById(lesson.chapterId);
  const status = getLessonStatus(progress, lesson.id);
  const isCompleted = status === 'completed';
  const englishOnly = isEnglishImmersionLevel(lesson.levelId);
  const { previous, next } = getAdjacentLessons(lesson.id);

  const scrollToSection = (sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveSectionId(sectionId);
      saveLastSection(lesson.id, lesson.slug, sectionId);
      setResumeSectionId(null);
    }
  };

  const resumeSectionObj = resumeSectionId
    ? lesson.sections.find((sec) => sec.id === resumeSectionId)
    : undefined;
  const resumeSectionIndex = resumeSectionObj
    ? lesson.sections.indexOf(resumeSectionObj)
    : -1;

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: '/' },
          { label: level ? level.code : 'Lộ trình', to: `/roadmap#level-${lesson.levelId}` },
          ...(chapter
            ? [{ label: chapter.title, to: `/roadmap#level-${lesson.levelId}` }]
            : []),
          { label: lesson.title },
        ]}
      />

      <div className="flex flex-col gap-6 xl:flex-row-reverse xl:items-start">
        {/* Sidebar danh sách chương/bài thu gọn trên mobile, cố định bên phải trên màn hình rộng */}
        <LessonCurriculumSidebar
          currentLessonId={lesson.id}
          levelId={lesson.levelId}
          progress={progress}
        />

        {/* Nội dung chính của bài học */}
        <div className="min-w-0 flex-1 space-y-6">
          <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <LevelBadge levelId={lesson.levelId} size="md" />
                {englishOnly && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-800">
                    <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                    100% English Immersion
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {lesson.durationMinutes} {englishOnly ? 'min' : 'phút học'}
                </span>
              </div>
              <StatusBadge status={status} />
            </div>

            <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
              {lesson.title}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 sm:text-base">
              {lesson.subtitle}
            </p>

            {/* Mục lục các phần trong bài học */}
            {lesson.sections.length > 1 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {englishOnly ? 'Lesson Sections' : 'Các phần trong bài học'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {lesson.sections.map((sec, idx) => {
                    const isCurrent = activeSectionId === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => scrollToSection(sec.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          isCurrent
                            ? 'border-brand-600 bg-brand-50 text-brand-800'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-300 hover:bg-white'
                        }`}
                      >
                        {getSectionLabel(sec, idx)}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </header>

          {/* Thanh thông báo tiếp tục vị trí đang đọc dở (lastSectionId) */}
          {resumeSectionObj && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50 px-5 py-3.5 text-sm text-brand-950">
              <div className="flex items-center gap-2">
                <Bookmark className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                <span>
                  Lần trước bạn đang xem đến mục:{' '}
                  <strong>{getSectionLabel(resumeSectionObj, resumeSectionIndex)}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection(resumeSectionObj.id)}
                className="rounded-lg bg-brand-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
              >
                Cuộn tới mục này
              </button>
            </div>
          )}

          {/* Render từng section theo loại */}
          <div className="space-y-5">
            {lesson.sections.map((section) => (
              <SectionRenderer
                key={section.id}
                section={section}
                bookmarkedWordIds={progress.bookmarkedWords}
                onToggleBookmarkWord={toggleBookmarkWord}
                onSectionInteract={(secId) =>
                  saveLastSection(lesson.id, lesson.slug, secId)
                }
                englishOnly={englishOnly}
              />
            ))}
          </div>

          {/* Đánh dấu hoàn thành & Điều hướng bài trước / sau */}
          <LessonNavigation
            isCompleted={isCompleted}
            onToggleComplete={() => toggleLessonDone(lesson.id, lesson.slug)}
            previousLesson={previous}
            nextLesson={next}
            englishOnly={englishOnly}
          />
        </div>
      </div>
    </div>
  );
}

import {
  ArrowRight,
  Bookmark,
  BookMarked,
  CheckCircle2,
  Compass,
  FileText,
  Languages,
  PenTool,
  PlayCircle,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LevelBadge } from '../components/common/LevelBadge';
import { ProgressBar } from '../components/common/ProgressBar';
import { LessonCard } from '../components/lesson/LessonCard';
import { useProgress } from '../hooks/useProgress';
import {
  getAllGrammarTopics,
  getAllLessons,
  getAllReadingPassages,
  getAllVocabulary,
  getAllWritingPrompts,
  getChapterById,
  getLessonBySlug,
  getLessonsByLevel,
  getLevels,
} from '../services/contentService';
import { getLessonStatus, hasAnyLearningActivity } from '../services/progressService';

/**
 * Trang chủ: Giới thiệu sản phẩm, khối Tiếp tục học dựa trên dữ liệu LocalStorage thật,
 * tổng quan cấp độ CEFR, bài học gợi ý và lối tắt 4 kỹ năng.
 */
export function Home() {
  const { progress } = useProgress();
  const allLessons = getAllLessons();
  const levels = getLevels();
  const hasStarted = hasAnyLearningActivity(progress);

  const firstLesson = allLessons[0];
  const placementLevel = progress.placementResult?.recommendedLevel;
  const placementStarterLesson = placementLevel
    ? getLessonsByLevel(placementLevel).find(
        (lesson) => !progress.completedLessons.includes(lesson.id),
      ) ?? getLessonsByLevel(placementLevel)[0]
    : undefined;

  const lastActiveLesson = progress.lastActiveLessonSlug
    ? getLessonBySlug(progress.lastActiveLessonSlug)
    : undefined;

  const nextUnfinishedLesson = allLessons.find(
    (lesson) => !progress.completedLessons.includes(lesson.id),
  );

  const resumeLesson =
    lastActiveLesson && !progress.completedLessons.includes(lastActiveLesson.id)
      ? lastActiveLesson
      : (placementStarterLesson ?? nextUnfinishedLesson ?? lastActiveLesson ?? firstLesson);

  const recommendedPool = placementLevel
    ? [
        ...getLessonsByLevel(placementLevel),
        ...allLessons.filter((l) => l.levelId !== placementLevel),
      ]
    : allLessons;

  const recommendedLessons = recommendedPool
    .filter((lesson) => !progress.completedLessons.includes(lesson.id))
    .slice(0, 3);

  const displayRecommendations =
    recommendedLessons.length > 0 ? recommendedLessons : allLessons.slice(0, 3);

  const latestQuiz =
    progress.quizHistory.length > 0
      ? progress.quizHistory[progress.quizHistory.length - 1]
      : null;

  const skillShortcuts = [
    {
      to: '/vocabulary',
      title: 'Từ vựng & Flashcard',
      description: 'Tra từ theo cấp độ, phiên âm IPA, ví dụ song ngữ và thẻ lật ghi nhớ.',
      countLabel: `${getAllVocabulary().length} từ mẫu`,
      icon: Languages,
      colorClass: 'bg-teal-50 text-teal-700',
    },
    {
      to: '/grammar',
      title: 'Ngữ pháp trọng tâm',
      description: 'Công thức dễ nhớ, giải thích tiếng Việt và cảnh báo lỗi sai phổ biến.',
      countLabel: `${getAllGrammarTopics().length} chủ điểm mẫu`,
      icon: BookMarked,
      colorClass: 'bg-emerald-50 text-emerald-700',
    },
    {
      to: '/reading',
      title: 'Luyện Đọc hiểu',
      description: 'Đọc văn bản từ ngắn đến dài, tra nhanh từ mới và trả lời câu hỏi.',
      countLabel: `${getAllReadingPassages().length} bài đọc mẫu`,
      icon: FileText,
      colorClass: 'bg-sky-50 text-sky-700',
    },
    {
      to: '/writing',
      title: 'Thực hành Luyện viết',
      description: 'Từ viết câu đến đoạn văn, có đếm từ, bài mẫu đối chiếu & checklist.',
      countLabel: `${getAllWritingPrompts().length} đề viết mẫu`,
      icon: PenTool,
      colorClass: 'bg-indigo-50 text-indigo-700',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Hero section */}
      <section className="relative overflow-hidden rounded-3xl border border-brand-200 bg-gradient-to-br from-brand-700 via-brand-600 to-teal-700 p-6 text-white shadow-sm sm:p-10">
        <div className="max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-brand-50">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Miễn phí 100% • Học ngay không cần đăng nhập
          </span>

          <h1 className="text-2xl font-bold leading-tight sm:text-4xl">
            Xây nền tảng Đọc hiểu &amp; Viết tiếng Anh bài bản từ con số 0
          </h1>

          <p className="text-sm leading-relaxed text-brand-50 sm:text-base">
            Giáo trình giải thích bằng tiếng Việt dễ hiểu, ví dụ song ngữ và bài tập thực
            hành có lời giải chi tiết. Đi từng bước theo lộ trình tham chiếu CEFR hoặc tự do
            chọn chủ đề bạn cần.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {!progress.placementResult ? (
              <Link
                to="/placement-test"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-brand-800 shadow-sm transition-colors hover:bg-brand-50 dark:!bg-white dark:!text-brand-800 dark:hover:!bg-brand-50"
              >
                <Target className="h-4 w-4" aria-hidden="true" />
                <span>Kiểm tra trình độ đầu vào</span>
              </Link>
            ) : (
              resumeLesson && (
                <Link
                  to={`/lesson/${resumeLesson.slug}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-brand-800 shadow-sm transition-colors hover:bg-brand-50 dark:!bg-white dark:!text-brand-800 dark:hover:!bg-brand-50"
                >
                  <PlayCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Tiếp tục bài đang học</span>
                </Link>
              )
            )}

            {!progress.placementResult && firstLesson && (
              <Link
                to={`/lesson/${hasStarted && resumeLesson ? resumeLesson.slug : firstLesson.slug}`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                <span>{hasStarted ? 'Tiếp tục bài học' : 'Học ngay từ đầu'}</span>
              </Link>
            )}

            <Link
              to="/roadmap"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Xem lộ trình Pre-A1 → C1</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Khối Tiếp tục học & Thống kê thực tế từ LocalStorage */}
      <section aria-labelledby="progress-overview-heading">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="progress-overview-heading" className="text-lg font-bold text-slate-900">
            {hasStarted ? 'Tiến độ của bạn trên trình duyệt này' : 'Điểm xuất phát dành cho bạn'}
          </h2>
          {hasStarted && (
            <Link
              to="/progress"
              className="text-sm font-semibold text-brand-700 hover:text-brand-800 hover:underline"
            >
              Quản lý &amp; sao lưu →
            </Link>
          )}
        </div>

        {!hasStarted ? (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-200 bg-brand-50/50 p-4 sm:flex-row sm:items-center">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-brand-700">
                  Khuyến nghị cho người mới truy cập
                </span>
                <h3 className="mt-0.5 text-base font-bold text-slate-900">
                  Chưa rõ năng lực hiện tại của bạn đang ở cấp độ nào?
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                  Làm bài đánh giá đầu vào 18 câu (~5 phút) để biết chính xác bạn nên bắt đầu
                  từ Pre-A1, A1, A2 hay học thẳng chương trình 100% Tiếng Anh (B1–C1).
                </p>
              </div>

              <Link
                to="/placement-test"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
              >
                <Target className="h-4 w-4" aria-hidden="true" />
                <span>Làm kiểm tra đầu vào</span>
              </Link>
            </div>

            <p className="text-sm leading-relaxed text-slate-600">
              Hoặc tự chọn điểm xuất phát dưới đây — hệ thống sẽ tự động lưu lại tiến độ của
              bạn:
            </p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Link
                to="/roadmap#level-pre-a1"
                className="rounded-xl border border-slate-200 p-4 transition-all hover:border-brand-400 hover:bg-brand-50/40"
              >
                <LevelBadge levelId="pre-a1" />
                <h3 className="mt-2 font-bold text-slate-900">Mất gốc hoàn toàn</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Học từ bảng chữ cái, số đếm, đại từ và câu đơn đầu tiên.
                </p>
              </Link>

              <Link
                to="/roadmap#level-a1"
                className="rounded-xl border border-slate-200 p-4 transition-all hover:border-brand-400 hover:bg-brand-50/40"
              >
                <LevelBadge levelId="a1" />
                <h3 className="mt-2 font-bold text-slate-900">Đã biết từ cơ bản</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Ôn lại thì Hiện tại đơn, giới từ và tập đọc – viết đoạn ngắn.
                </p>
              </Link>

              <Link
                to="/roadmap#level-a2"
                className="rounded-xl border border-slate-200 p-4 transition-all hover:border-brand-400 hover:bg-brand-50/40"
              >
                <LevelBadge levelId="a2" />
                <h3 className="mt-2 font-bold text-slate-900">Muốn viết mạch lạc hơn</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Luyện thì Quá khứ đơn, tương lai và cách nối câu bằng liên từ.
                </p>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Thẻ Tiếp tục học */}
            {resumeLesson && (
              <div className="flex flex-col justify-between rounded-2xl border border-brand-200 bg-white p-5 shadow-sm lg:col-span-2">
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                      Tiếp tục học
                    </span>
                    <LevelBadge levelId={resumeLesson.levelId} />
                    {progress.placementResult && (
                      <Link
                        to="/placement-test"
                        className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                      >
                        Đầu vào gợi ý: {progress.placementResult.recommendedLevel.toUpperCase()}
                      </Link>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">{resumeLesson.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{resumeLesson.summary}</p>
                </div>

                <div className="mt-5 space-y-4">
                  <ProgressBar
                    value={progress.completedLessons.length}
                    max={allLessons.length}
                    label="Tổng số bài học hiện có đã hoàn thành"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      to={`/lesson/${resumeLesson.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
                    >
                      <span>Mở bài học</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/lessons"
                      className="text-sm font-medium text-slate-600 hover:text-slate-900 hover:underline"
                    >
                      Duyệt bài khác
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* 3 chỉ số thống kê thật */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1">
              <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Bài đã hoàn thành</p>
                  <p className="text-lg font-bold text-slate-900">
                    {progress.completedLessons.length} / {allLessons.length}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Bookmark className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Từ vựng đã đánh dấu</p>
                  <p className="text-lg font-bold text-slate-900">
                    {progress.bookmarkedWords.length} từ
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                  <Trophy className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Điểm kiểm tra gần đây</p>
                  <p className="text-lg font-bold text-slate-900">
                    {latestQuiz ? `${latestQuiz.score}/${latestQuiz.total}` : 'Chưa làm'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Lối tắt 4 module kỹ năng */}
      <section aria-labelledby="skills-shortcuts-heading">
        <h2 id="skills-shortcuts-heading" className="mb-4 text-lg font-bold text-slate-900">
          Luyện tập chuyên sâu theo kỹ năng
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {skillShortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="group flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-brand-300 hover:shadow-md"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.colorClass}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-900 group-hover:text-brand-700">
                      {item.title}
                    </h3>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                      {item.countLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Bài học gợi ý */}
      <section aria-labelledby="recommended-lessons-heading">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="recommended-lessons-heading" className="text-lg font-bold text-slate-900">
            Bài học gợi ý cho bạn
          </h2>
          <Link
            to="/lessons"
            className="text-sm font-semibold text-brand-700 hover:text-brand-800 hover:underline"
          >
            Xem tất cả bài học →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {displayRecommendations.map((lesson) => {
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
      </section>

      {/* Tóm tắt lộ trình các cấp độ */}
      <section aria-labelledby="levels-summary-heading">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 id="levels-summary-heading" className="text-lg font-bold text-slate-900">
              Cấp độ học theo khung tham chiếu CEFR
            </h2>
            <p className="text-xs text-slate-500">
              Bạn có thể học tuần tự từ Pre-A1 hoặc mở bất kỳ cấp độ nào phù hợp.
            </p>
          </div>
          <Link
            to="/roadmap"
            className="text-sm font-semibold text-brand-700 hover:text-brand-800 hover:underline"
          >
            Chi tiết lộ trình →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {levels.map((level) => {
            const levelLessons = getLessonsByLevel(level.id);
            const completedInLevel = levelLessons.filter((item) =>
              progress.completedLessons.includes(item.id),
            ).length;

            return (
              <Link
                key={level.id}
                to={`/roadmap#level-${level.id}`}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-brand-300 hover:shadow-md"
              >
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <LevelBadge levelId={level.id} size="md" />
                    <span
                      className={`text-xs font-medium ${
                        level.isMvpAvailable ? 'text-brand-700' : 'text-slate-400'
                      }`}
                    >
                      {level.isMvpAvailable
                        ? `${levelLessons.length} bài mẫu`
                        : 'Đang mở rộng'}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900">{level.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {level.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  {levelLessons.length > 0 ? (
                    <ProgressBar
                      value={completedInLevel}
                      max={levelLessons.length}
                      label="Hoàn thành"
                      size="sm"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">
                      Khung chương trình sẵn sàng bổ sung sau MVP
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

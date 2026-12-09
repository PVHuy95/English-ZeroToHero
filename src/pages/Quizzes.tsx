import { ArrowRight, Clock, Globe, Target, Trophy, Wand2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { useProgress } from '../hooks/useProgress';
import { getAllQuizzes } from '../services/contentService';
import { isEnglishImmersionLevel } from '../utils/immersion';

/**
 * Trang Danh sách Bài kiểm tra (/quizzes): Đầy đủ đề kiểm tra phân cấp từ Pre-A1 đến C1,
 * hiển thị điểm cao nhất đã đạt được từ LocalStorage và nhãn 100% English cho cấp cao.
 */
export function Quizzes() {
  const quizzes = getAllQuizzes();
  const { progress } = useProgress();

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Bài kiểm tra' }]} />
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Bài kiểm tra đánh giá theo cấp độ (Pre-A1 → C1)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Các đề kiểm tra từ Pre-A1 đến A2 có hướng dẫn tiếng Việt; từ cấp độ{' '}
          <strong>B1 đến C1</strong> sử dụng <strong>100% Tiếng Anh</strong>.
        </p>
      </div>

      {/* Lối tắt sang Phòng Luyện tập */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-brand-200 bg-gradient-to-r from-brand-50 via-white to-teal-50 p-5 shadow-sm dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700">
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            Luyện tập mở rộng • Câu hỏi mới mỗi lượt
          </span>
          <h2 className="text-lg font-bold text-slate-900">
            Phòng Luyện tập Tổng hợp theo Cấp độ &amp; Chủ đề
          </h2>
          <p className="text-xs text-slate-600 sm:text-sm">
            Rèn luyện không giới hạn bài tập điền từ theo ngữ cảnh, chia động từ bất quy tắc
            &amp; sắp xếp câu từ Pre-A1 đến C1 (100% English ở B1–C1).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/placement-test"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-brand-300 bg-white px-4 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
          >
            <Target className="h-4 w-4" aria-hidden="true" />
            <span>Kiểm tra trình độ đầu vào</span>
          </Link>

          <Link
            to="/practice"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
          >
            <Wand2 className="h-4 w-4" aria-hidden="true" />
            <span>Vào Phòng Luyện tập</span>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {quizzes.map((quiz) => {
          const englishOnly = isEnglishImmersionLevel(quiz.levelId);
          const attempts = progress.quizHistory.filter((item) => item.quizId === quiz.id);
          const bestScore =
            attempts.length > 0
              ? Math.max(...attempts.map((a) => Math.round((a.score / a.total) * 100)))
              : null;

          return (
            <article
              key={quiz.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-brand-300 hover:shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <LevelBadge levelId={quiz.levelId} />
                    {englishOnly && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                        <Globe className="h-3 w-3" aria-hidden="true" />
                        100% English
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {quiz.durationMinutes} {englishOnly ? 'min' : 'phút'} •{' '}
                    {quiz.exerciseIds.length} {englishOnly ? 'items' : 'câu'}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-brand-700">
                  <Link to={`/quiz/${quiz.id}`}>{quiz.title}</Link>
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {quiz.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                {bestScore !== null ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                    {englishOnly ? `Best: ${bestScore}%` : `Cao nhất: ${bestScore}%`}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">
                    {englishOnly
                      ? `Pass target: ${quiz.passingScorePercent}%`
                      : `Mức đạt: ${quiz.passingScorePercent}%`}
                  </span>
                )}

                <Link
                  to={`/quiz/${quiz.id}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
                >
                  <span>{englishOnly ? 'Start Assessment' : 'Làm bài kiểm tra'}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

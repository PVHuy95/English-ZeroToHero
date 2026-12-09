import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Download,
  FileEdit,
  Target,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import type { ChangeEvent } from 'react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { ProgressBar } from '../components/common/ProgressBar';
import { useProgress } from '../hooks/useProgress';
import {
  getAllLessons,
  getAllQuizzes,
  getAllWritingPrompts,
  getLessonBySlug,
  getLessonsByLevel,
  getLevels,
} from '../services/contentService';
import { exportProgressJson, importProgressJson } from '../services/progressService';

const GOAL_PRESETS = [15, 20, 30, 45, 60];

function formatVietnameseDateTime(isoString: string): string {
  try {
    return new Date(isoString).toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString;
  }
}

function countDraftWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * Trang Tiến độ & Sao lưu (/progress):
 * Hiển thị toàn diện kết quả học tập từ LocalStorage (bài hoàn thành, tỷ lệ cả 6 cấp độ CEFR,
 * bài học gần nhất, kết quả đầu vào, lịch sử điểm kiểm tra, bản nháp viết, mục tiêu ngày)
 * cùng chức năng Xuất / Nhập file JSON sao lưu và Xóa tiến độ có xác nhận.
 */
export function Progress() {
  const { progress, setDailyGoal, clearProgress } = useProgress();
  const allLessons = getAllLessons();
  const levels = getLevels();
  const allQuizzes = getAllQuizzes();
  const allWritings = getAllWritingPrompts();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const lastLesson = progress.lastActiveLessonSlug
    ? getLessonBySlug(progress.lastActiveLessonSlug)
    : undefined;

  const quizMap = new Map(allQuizzes.map((q) => [q.id, q]));
  const reversedQuizHistory = [...progress.quizHistory].reverse();

  const averageQuizPercent =
    progress.quizHistory.length > 0
      ? Math.round(
          progress.quizHistory.reduce(
            (acc, item) => acc + (item.score / Math.max(item.total, 1)) * 100,
            0,
          ) / progress.quizHistory.length,
        )
      : null;

  const savedDraftEntries = allWritings
    .filter((prompt) => Boolean(progress.writingDrafts[prompt.id]))
    .map((prompt) => ({
      prompt,
      draft: progress.writingDrafts[prompt.id],
    }));

  const handleExport = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);

    anchor.href = url;
    anchor.download = `english-zero-to-hero-backup-${dateStamp}.json`;
    anchor.click();
    URL.revokeObjectURL(url);

    setFeedback({
      type: 'success',
      message: 'Đã tải xuống file sao lưu tiến độ (.json) thành công.',
    });
  };

  const handleImportFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = importProgressJson(content);

      if (result.success) {
        setFeedback({
          type: 'success',
          message: 'Đã khôi phục toàn bộ tiến độ học tập từ file sao lưu thành công!',
        });
      } else {
        setFeedback({
          type: 'error',
          message: result.error ?? 'Không thể đọc file sao lưu.',
        });
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleConfirmReset = () => {
    clearProgress();
    setConfirmingReset(false);
    setFeedback({
      type: 'success',
      message: 'Đã xóa toàn bộ tiến độ học tập trên trình duyệt này.',
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <Breadcrumb
          items={[{ label: 'Trang chủ', to: '/' }, { label: 'Tiến độ & Sao lưu' }]}
        />
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Thống kê Tiến độ &amp; Sao lưu dữ liệu
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Theo dõi toàn bộ quá trình tự học trên trình duyệt này và xuất/nhập file JSON để
          chuyển dữ liệu sang thiết bị khác.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-2xl border p-4 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* 4 Chỉ số tổng quan */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Bài học hoàn thành</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {progress.completedLessons.length} / {allLessons.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Từ đã đánh dấu / Lưu riêng</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {progress.bookmarkedWords.length}
            {progress.customWords.length > 0 && (
              <span className="ml-1.5 text-xs font-normal text-brand-700">
                (+{progress.customWords.length} từ tra riêng)
              </span>
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Lượt nộp bài kiểm tra</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {progress.quizHistory.length}
            {averageQuizPercent !== null && (
              <span className="ml-1.5 text-xs font-semibold text-emerald-700">
                (TB: {averageQuizPercent}%)
              </span>
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Mục trong lịch ôn tập</p>
          <p className="mt-1 text-2xl font-bold text-brand-700">
            {Object.keys(progress.reviewSchedule).length}
          </p>
        </div>
      </div>

      {/* Khối Bài học gần nhất + Kết quả đầu vào + Mục tiêu ngày */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Bài học gần nhất */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Bài học xem gần nhất
            </p>
            {lastLesson ? (
              <div className="mt-2.5">
                <LevelBadge levelId={lastLesson.levelId} />
                <h2 className="mt-2 font-bold text-slate-900">{lastLesson.title}</h2>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                  {lastLesson.subtitle}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                Bạn chưa mở xem bài học nào trên trình duyệt này.
              </p>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <Link
              to={lastLesson ? `/lesson/${lastLesson.slug}` : '/roadmap'}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:underline sm:text-sm"
            >
              <span>{lastLesson ? 'Tiếp tục bài học này' : 'Khám phá lộ trình'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>

        {/* Kết quả Kiểm tra Đầu vào */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Đánh giá Trình độ Đầu vào
            </p>
            {progress.placementResult ? (
              <div className="mt-2.5 space-y-1.5">
                <div className="flex items-center gap-2">
                  <LevelBadge
                    levelId={progress.placementResult.recommendedLevel}
                    size="md"
                  />
                  <span className="text-sm font-bold text-slate-900">
                    Đúng {progress.placementResult.score}/{progress.placementResult.total}{' '}
                    câu
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Đánh giá ngày:{' '}
                  {formatVietnameseDateTime(progress.placementResult.completedAt)}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                Bạn chưa làm bài kiểm tra xác định cấp độ đầu vào.
              </p>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <Link
              to="/placement-test"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:underline sm:text-sm"
            >
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {progress.placementResult
                  ? 'Xem biểu đồ / Đánh giá lại'
                  : 'Làm bài kiểm tra đầu vào'}
              </span>
            </Link>
          </div>
        </section>

        {/* Cài đặt Mục tiêu học mỗi ngày */}
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mục tiêu tự học mỗi ngày</span>
            </div>
            <p className="mt-2 text-lg font-bold text-slate-900">
              {progress.settings.dailyGoalMinutes} phút / ngày
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Duy trì thói quen nhỏ đều đặn hiệu quả hơn học dồn cuối tuần.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
            {GOAL_PRESETS.map((mins) => {
              const active = progress.settings.dailyGoalMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDailyGoal(mins)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-brand-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {mins}p
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Tiến độ hoàn thành theo cả 6 cấp độ CEFR */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          Tỷ lệ hoàn thành theo cấp độ (Pre-A1 → C1)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {levels.map((level) => {
            const lessons = getLessonsByLevel(level.id);
            const done = lessons.filter((item) =>
              progress.completedLessons.includes(item.id),
            ).length;
            return (
              <div
                key={level.id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
              >
                <ProgressBar
                  value={done}
                  max={lessons.length}
                  label={`${level.code} — ${level.title}`}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Lịch sử điểm Kiểm tra */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">Lịch sử điểm bài kiểm tra</h2>
          </div>
          <Link
            to="/quizzes"
            className="text-xs font-semibold text-brand-700 hover:underline sm:text-sm"
          >
            Danh sách đề kiểm tra →
          </Link>
        </div>

        {reversedQuizHistory.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
            Bạn chưa nộp bài kiểm tra cấp độ nào. Kết quả mỗi lần làm bài sẽ được lưu tại
            đây.
          </p>
        ) : (
          <div className="space-y-2.5">
            {reversedQuizHistory.map((attempt) => {
              const quizMeta = quizMap.get(attempt.quizId);
              const pct = Math.round(
                (attempt.score / Math.max(attempt.total, 1)) * 100,
              );

              return (
                <div
                  key={attempt.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {quizMeta && <LevelBadge levelId={quizMeta.levelId} />}
                      <span className="text-sm font-bold text-slate-900">
                        {quizMeta?.title ?? attempt.quizId}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Nộp lúc: {formatVietnameseDateTime(attempt.completedAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-800 border border-slate-200">
                      {attempt.score}/{attempt.total} câu ({pct}%)
                    </span>
                    <Link
                      to={`/quiz/${attempt.quizId}`}
                      className="text-xs font-semibold text-brand-700 hover:underline"
                    >
                      Làm lại
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Danh sách bản nháp Luyện viết đang lưu */}
      {savedDraftEntries.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <FileEdit className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">
              Bản nháp Luyện viết đã lưu ({savedDraftEntries.length})
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {savedDraftEntries.map(({ prompt, draft }) => (
              <Link
                key={prompt.id}
                to={`/writing/${prompt.slug}`}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition-colors hover:border-brand-300 hover:bg-white"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <LevelBadge levelId={prompt.levelId} />
                    <span className="text-xs font-medium text-slate-500">
                      {countDraftWords(draft.content)} từ • Checklist:{' '}
                      {draft.checkedIndices.length}/{prompt.checklist.length}
                    </span>
                  </div>
                  <p className="mt-2 font-bold text-slate-900">{prompt.title}</p>
                </div>
                <span className="mt-3 text-xs font-semibold text-brand-700">
                  Mở viết tiếp →
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Sao lưu & Khôi phục JSON */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          Sao lưu &amp; Khôi phục tiến độ (JSON)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Vì website không yêu cầu tài khoản đăng nhập, bạn nên xuất file JSON định kỳ để lưu
          trữ an toàn hoặc mang tiến độ sang trình duyệt khác.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Xuất tiến độ (.json)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Nhập tiến độ từ file (.json)</span>
          </button>
        </div>
      </section>

      {/* Vùng nguy hiểm: Xóa dữ liệu có xác nhận */}
      <section className="rounded-2xl border border-red-200 bg-red-50/40 p-6">
        <h2 className="text-base font-bold text-red-900">Xóa toàn bộ tiến độ học tập</h2>
        <p className="mt-1 text-xs leading-relaxed text-red-800 sm:text-sm">
          Thao tác này sẽ xóa toàn bộ lịch sử bài học, kết quả đầu vào, từ vựng đã lưu, lịch
          ôn tập, bản nháp bài viết và điểm kiểm tra trên trình duyệt hiện tại.
        </p>

        {!confirmingReset ? (
          <button
            type="button"
            onClick={() => setConfirmingReset(true)}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Xóa toàn bộ tiến độ...</span>
          </button>
        ) : (
          <div
            role="alertdialog"
            aria-label="Xác nhận xóa toàn bộ tiến độ"
            className="mt-4 rounded-xl border border-red-300 bg-white p-4"
          >
            <div className="flex items-start gap-2.5 text-sm text-red-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <p className="font-medium">
                Bạn có chắc chắn muốn xóa vĩnh viễn toàn bộ dữ liệu học tập không? Hành động
                này không thể hoàn tác nếu bạn chưa xuất file sao lưu.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleConfirmReset}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Xác nhận xóa hết
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

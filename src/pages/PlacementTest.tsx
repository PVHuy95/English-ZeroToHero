import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  HelpCircle,
  PlayCircle,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { ProgressBar } from '../components/common/ProgressBar';
import { useProgress } from '../hooks/useProgress';
import {
  getLessonsByLevel,
  getLevelById,
  getLevels,
  getPlacementQuestions,
} from '../services/contentService';
import type { LevelId, PlacementQuestion } from '../types/content';
import type { PlacementTestResult } from '../types/progress';

const ORDERED_LEVELS: LevelId[] = ['pre-a1', 'a1', 'a2', 'b1', 'b2', 'c1'];

const LEVEL_ADVICE: Record<LevelId, { headline: string; detail: string }> = {
  'pre-a1': {
    headline: 'Khởi đầu vững chắc từ nền tảng Pre-A1',
    detail:
      'Bạn nên bắt đầu từ cấp độ Pre-A1 để nắm thật chắc quy tắc mạo từ a/an, danh từ số ít/số nhiều, động từ To Be và khung câu đơn S + V + O trước khi học các thì.',
  },
  a1: {
    headline: 'Bạn đã có gốc cơ bản — Hãy bắt đầu từ Cấp độ A1',
    detail:
      'Bạn đã nắm được câu đơn và động từ To Be cơ bản. Lộ trình phù hợp nhất lúc này là A1 để làm chủ thì Hiện tại đơn, Hiện tại tiếp diễn, giới từ IN/ON/AT và luyện đọc đoạn văn ngắn.',
  },
  a2: {
    headline: 'Nền tảng Sơ cấp tốt — Hãy bắt đầu từ Cấp độ A2',
    detail:
      'Bạn xử lý tốt các cấu trúc hiện tại cơ bản. Hãy vào học ngay cấp độ A2 để mở rộng sang Quá khứ đơn, Quá khứ tiếp diễn, kế hoạch tương lai, phép so sánh và kỹ thuật nối câu mạch lạc.',
  },
  b1: {
    headline: 'Sẵn sàng bước vào Trung cấp B1 (100% Tiếng Anh)',
    detail:
      'Bạn đã nắm vững ngữ pháp sơ cấp (Pre-A1 → A2). Từ cấp độ B1, bạn sẽ học hoàn toàn bằng Tiếng Anh để làm chủ các thì Hoàn thành (Present/Past Perfect), Câu bị động và viết đoạn văn học thuật.',
  },
  b2: {
    headline: 'Năng lực Trung Cao cấp — Khuyến nghị học từ Cấp độ B2 (100% English)',
    detail:
      'Bạn kiểm soát rất tốt các thì hoàn thành và mệnh đề quan hệ ở B1. Hãy bắt đầu tại B2 để rèn luyện Future Perfect, Câu điều kiện hỗn hợp (Mixed Conditionals) và kỹ thuật lập luận (Hedging) trong bài luận.',
  },
  c1: {
    headline: 'Trình độ Cao cấp ấn tượng — Chinh phục ngay Cấp độ C1 (100% English)',
    detail:
      'Bạn có nền tảng ngữ pháp và từ vựng học thuật rất vững chắc từ A1 đến B2. Bạn có thể học thẳng các chuyên đề C1 về Đảo ngữ (Negative Inversion), Câu chẻ, Danh hóa (Nominalization) và văn phong nghiên cứu.',
  },
};

/**
 * Thuật toán chẩn đoán cấp độ khởi đầu phù hợp dựa trên điểm từng bậc từ gốc lên ngọn
 * (tránh việc đoán trúng câu khó nhưng hổng kiến thức nền).
 */
function diagnoseRecommendedLevel(
  questions: PlacementQuestion[],
  selectedAnswers: Record<string, number | 'skip'>,
): PlacementTestResult {
  const breakdown: Record<LevelId, number> = {
    'pre-a1': 0,
    a1: 0,
    a2: 0,
    b1: 0,
    b2: 0,
    c1: 0,
  };

  let totalScore = 0;

  for (const q of questions) {
    const picked = selectedAnswers[q.id];
    if (typeof picked === 'number' && picked === q.correctOptionIndex) {
      breakdown[q.levelId] += 1;
      totalScore += 1;
    }
  }

  let recommendedLevel: LevelId = 'pre-a1';

  if (breakdown['pre-a1'] < 2 || totalScore <= 3) {
    recommendedLevel = 'pre-a1';
  } else if (breakdown.a1 < 2 || totalScore <= 6) {
    recommendedLevel = 'a1';
  } else if (breakdown.a2 < 2 || totalScore <= 9) {
    recommendedLevel = 'a2';
  } else if (breakdown.b1 < 2 || totalScore <= 12) {
    recommendedLevel = 'b1';
  } else if (breakdown.b2 < 2 || totalScore <= 15) {
    recommendedLevel = 'b2';
  } else {
    recommendedLevel = 'c1';
  }

  return {
    recommendedLevel,
    score: totalScore,
    total: questions.length,
    levelBreakdown: breakdown,
    completedAt: new Date().toISOString(),
  };
}

/**
 * Trang Kiểm tra Xác định Trình độ Đầu vào (/placement-test):
 * Đánh giá nhanh năng lực qua 18 câu hỏi từ Pre-A1 → C1, vẽ biểu đồ điểm mạnh/yếu từng cấp và gợi ý điểm bắt đầu học.
 */
export function PlacementTest() {
  const { progress, savePlacementResult } = useProgress();
  const questions = getPlacementQuestions();
  const levels = getLevels();

  const [stage, setStage] = useState<'intro' | 'testing' | 'result'>(() =>
    progress.placementResult ? 'result' : 'intro',
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number | 'skip'>>({});
  const [latestResult, setLatestResult] = useState<PlacementTestResult | null>(
    progress.placementResult,
  );
  const [showReviewAnswers, setShowReviewAnswers] = useState(false);

  const startFreshTest = () => {
    setAnswers({});
    setCurrentIndex(0);
    setShowReviewAnswers(false);
    setStage('testing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChooseAnswer = (questionId: string, choice: number | 'skip') => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: choice,
    }));
  };

  const handleFinishTest = () => {
    const evaluated = diagnoseRecommendedLevel(questions, answers);
    savePlacementResult(evaluated);
    setLatestResult(evaluated);
    setStage('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const answeredCount = Object.keys(answers).length;
  const currentQuestion = questions[currentIndex];

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: '/' },
          { label: 'Kiểm tra trình độ đầu vào' },
        ]}
      />

      {/* MÀN 1: GIỚI THIỆU */}
      {stage === 'intro' && (
        <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3.5 py-1 text-xs font-bold text-brand-700">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Đánh giá năng lực trước khi học • 5–7 phút
          </span>

          <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
            Bài Kiểm tra Xác định Cấp độ Tiếng Anh (Pre-A1 → C1)
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            Chưa chắc mình nên bắt đầu học từ đâu? Bài kiểm tra gồm{' '}
            <strong>18 câu hỏi ngắn tăng dần độ khó</strong> qua cả 6 cấp độ CEFR để giúp bạn
            tìm đúng điểm xuất phát vừa sức nhất, tránh học lại phần quá dễ hoặc bị ngợp ở
            phần quá khó.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase text-brand-700">Phần 1 (Câu 1–9)</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                Pre-A1 • A1 • A2
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Kiểm tra nền tảng từ loại, các thì cơ bản, giới từ &amp; liên kết câu.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase text-indigo-700">
                Phần 2 (Câu 10–18)
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                B1 • B2 • C1 (100% English)
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Đánh giá các thì hoàn thành, câu điều kiện, đảo ngữ &amp; văn phong học thuật.
              </p>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
              <p className="text-xs font-bold uppercase text-amber-800">Lưu ý quan trọng</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                Không nên đoán mò
              </p>
              <p className="mt-0.5 text-xs text-slate-700">
                Câu nào chưa biết, hãy bấm <strong>“Chưa chắc chắn / Bỏ qua”</strong> để kết
                quả chính xác nhất.
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={startFreshTest}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-700"
            >
              <PlayCircle className="h-4 w-4" aria-hidden="true" />
              <span>Bắt đầu làm bài đánh giá</span>
            </button>

            <Link
              to="/roadmap"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>Tự chọn cấp độ trên Lộ trình</span>
            </Link>
          </div>
        </section>
      )}

      {/* MÀN 2: LÀM BÀI TỪNG CÂU */}
      {stage === 'testing' && currentQuestion && (
        <div className="mx-auto max-w-3xl space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <ProgressBar
              value={answeredCount}
              max={questions.length}
              label="Tiến độ hoàn thành bài đánh giá"
            />

            {/* Dải chuyển nhanh câu 1 -> 18 */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isDone = answers[q.id] !== undefined;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Chuyển tới câu ${idx + 1}`}
                    className={`h-8 w-8 rounded-lg text-xs font-bold transition-colors ${
                      isCurrent
                        ? 'bg-brand-600 text-white ring-2 ring-brand-300'
                        : isDone
                          ? 'bg-brand-50 text-brand-800 border border-brand-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Thẻ câu hỏi hiện tại */}
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-700">
                  Câu {currentIndex + 1} / {questions.length}
                </span>
                <LevelBadge levelId={currentQuestion.levelId} />
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-medium text-slate-600">
                {currentQuestion.skillTag}
              </span>
            </div>

            <h2 className="text-base font-bold leading-relaxed text-slate-900 sm:text-lg">
              {currentQuestion.question}
            </h2>

            <div className="mt-5 space-y-2.5">
              {currentQuestion.options.map((option, optIdx) => {
                const isPicked = answers[currentQuestion.id] === optIdx;
                return (
                  <button
                    key={`${currentQuestion.id}-${optIdx}`}
                    type="button"
                    onClick={() => handleChooseAnswer(currentQuestion.id, optIdx)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                      isPicked
                        ? 'border-brand-600 bg-brand-50 font-semibold text-brand-950'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-brand-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                        isPicked
                          ? 'border-brand-600 bg-brand-600 text-white'
                          : 'border-slate-300 text-slate-500'
                      }`}
                    >
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span>{option}</span>
                  </button>
                );
              })}

              {/* Nút Chưa biết / Bỏ qua không đoán mò */}
              <button
                type="button"
                onClick={() => handleChooseAnswer(currentQuestion.id, 'skip')}
                className={`flex w-full items-center gap-3 rounded-xl border border-dashed px-4 py-2.5 text-left text-xs font-semibold transition-colors sm:text-sm ${
                  answers[currentQuestion.id] === 'skip'
                    ? 'border-amber-400 bg-amber-50 text-amber-900'
                    : 'border-slate-300 bg-slate-50/60 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <HelpCircle className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <span>Chưa chắc chắn / Bỏ qua câu này (Không đoán mò)</span>
              </button>
            </div>

            {/* Điều hướng Câu trước / Tiếp theo / Nộp bài */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Câu trước</span>
              </button>

              <div className="flex items-center gap-2.5">
                {currentIndex < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                  >
                    <span>Câu tiếp theo</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleFinishTest}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>Xem kết quả đánh giá cấp độ</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {answeredCount > 0 && currentIndex < questions.length - 1 && (
            <div className="text-right">
              <button
                type="button"
                onClick={handleFinishTest}
                className="text-xs font-semibold text-slate-500 underline hover:text-brand-700"
              >
                Các câu sau quá khó? Nộp bài sớm để xem cấp độ ngay ({answeredCount}/
                {questions.length} câu đã chọn)
              </button>
            </div>
          )}
        </div>
      )}

      {/* MÀN 3: BÁO CÁO CHẨN ĐOÁN TRÌNH ĐỘ & GỢI Ý LỘ TRÌNH */}
      {stage === 'result' && latestResult && (
        <div className="mx-auto max-w-3xl space-y-6">
          {(() => {
            const recLevel = getLevelById(latestResult.recommendedLevel);
            const recLessons = getLessonsByLevel(latestResult.recommendedLevel);
            const starterLesson = recLessons[0];
            const advice = LEVEL_ADVICE[latestResult.recommendedLevel];

            return (
              <section className="rounded-3xl border-2 border-brand-300 bg-white p-6 shadow-sm sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3.5 py-1 text-xs font-bold text-brand-800">
                    <Award className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    Kết quả chẩn đoán năng lực của bạn
                  </span>
                  <span className="text-xs text-slate-500">
                    Điểm tổng: <strong>{latestResult.score}/{latestResult.total}</strong> câu
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <LevelBadge levelId={latestResult.recommendedLevel} size="md" />
                  <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
                    {advice.headline}
                  </h1>
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-slate-700 sm:text-base">
                  {advice.detail}
                </p>

                {/* Biểu đồ chi tiết 6 bậc CEFR */}
                <div className="mt-6 rounded-2xl border border-slate-100 bg-slate-50 p-5">
                  <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                    Mức độ nắm vững theo từng bậc CEFR
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {ORDERED_LEVELS.map((lvlId) => {
                      const bandScore = latestResult.levelBreakdown[lvlId] ?? 0;
                      const lvlMeta = levels.find((l) => l.id === lvlId);
                      const isRecommended = lvlId === latestResult.recommendedLevel;

                      return (
                        <div
                          key={lvlId}
                          className={`rounded-xl border p-3 ${
                            isRecommended
                              ? 'border-brand-400 bg-brand-50/60 ring-1 ring-brand-300'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          <div className="mb-1.5 flex items-center justify-between text-xs">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-900">
                                {lvlMeta?.code ?? lvlId.toUpperCase()}
                              </span>
                              {isRecommended && (
                                <span className="rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                  Điểm bắt đầu gợi ý
                                </span>
                              )}
                            </div>
                            <span className="font-semibold text-slate-700">
                              {bandScore}/3 câu
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                            <div
                              className={`h-full rounded-full ${
                                bandScore === 3
                                  ? 'bg-emerald-600'
                                  : bandScore === 2
                                    ? 'bg-teal-500'
                                    : bandScore === 1
                                      ? 'bg-amber-400'
                                      : 'bg-slate-300'
                              }`}
                              style={{ width: `${Math.round((bandScore / 3) * 100)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* CTA bắt đầu học ngay đúng cấp độ */}
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {starterLesson && (
                    <Link
                      to={`/lesson/${starterLesson.slug}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-700"
                    >
                      <PlayCircle className="h-4 w-4" aria-hidden="true" />
                      <span>
                        Học ngay Bài 1 của cấp {recLevel?.code ?? ''}: {starterLesson.title}
                      </span>
                    </Link>
                  )}

                  <Link
                    to={`/roadmap#level-${latestResult.recommendedLevel}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Compass className="h-4 w-4 text-brand-600" aria-hidden="true" />
                    <span>Xem Lộ trình {recLevel?.code}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={startFreshTest}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Làm đánh giá lại</span>
                  </button>
                </div>
              </section>
            );
          })()}

          {/* Xem lại đáp án & lời giải (nếu vừa mới nộp bài trong phiên hiện tại) */}
          {Object.keys(answers).length > 0 && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setShowReviewAnswers((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
              >
                {showReviewAnswers ? (
                  <>
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                    <span>Ẩn chi tiết đáp án 18 câu</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    <span>Xem chi tiết đáp án &amp; giải thích 18 câu</span>
                  </>
                )}
              </button>

              {showReviewAnswers && (
                <div className="space-y-3">
                  {questions.map((q, idx) => {
                    const userChoice = answers[q.id];
                    const isRight =
                      typeof userChoice === 'number' &&
                      userChoice === q.correctOptionIndex;
                    const isSkipped = userChoice === undefined || userChoice === 'skip';

                    return (
                      <div
                        key={q.id}
                        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-500">
                              Câu {idx + 1}
                            </span>
                            <LevelBadge levelId={q.levelId} />
                            <span className="text-xs text-slate-500">{q.skillTag}</span>
                          </div>

                          {isRight ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                              <CheckCircle2 className="h-4 w-4" />
                              Đúng
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700">
                              <XCircle className="h-4 w-4" />
                              {isSkipped ? 'Đã bỏ qua' : 'Chưa đúng'}
                            </span>
                          )}
                        </div>

                        <p className="mt-2 text-sm font-semibold text-slate-900">
                          {q.question}
                        </p>

                        <p className="mt-2 text-xs font-semibold text-emerald-800 sm:text-sm">
                          Đáp án chuẩn: {q.options[q.correctOptionIndex]}
                        </p>

                        <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                          <strong>Giải thích:</strong> {q.explanation}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

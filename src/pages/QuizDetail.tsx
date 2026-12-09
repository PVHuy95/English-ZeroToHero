import {
  CheckCircle2,
  Clock,
  Globe,
  RotateCcw,
  Trophy,
  Undo2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { ProgressBar } from '../components/common/ProgressBar';
import { useProgress } from '../hooks/useProgress';
import { getExercisesByIds, getQuizById } from '../services/contentService';
import { isEnglishImmersionLevel } from '../utils/immersion';
import {
  type UnifiedAnswerPayload,
  gradeExerciseAnswer,
  isAnswerComplete,
} from '../utils/scoring';
import { shuffleArray } from '../utils/shuffle';
import { NotFound } from './NotFound';

type QuizAnswerState = UnifiedAnswerPayload;

/**
 * Trang Làm Bài kiểm tra (/quiz/:id): Hỗ trợ đầy đủ 6 dạng bài tập, thanh tiến độ,
 * xác nhận trước khi nộp, lưu lịch sử điểm vào LocalStorage và 100% English cho cấp B1-C1.
 */
export function QuizDetail() {
  const { id } = useParams<{ id: string }>();
  const { saveQuizResult } = useProgress();

  const quiz = id ? getQuizById(id) : undefined;
  const questions = useMemo(
    () => (quiz ? getExercisesByIds(quiz.exerciseIds) : []),
    [quiz],
  );

  const [answers, setAnswers] = useState<Record<string, QuizAnswerState>>({});
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const matchingRightPools = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const q of questions) {
      if (q.type === 'matching') {
        map[q.id] = shuffleArray(q.pairs.map((p) => p.right));
      }
    }
    return map;
  }, [questions]);

  if (!quiz) {
    return <NotFound />;
  }

  const isEn = isEnglishImmersionLevel(quiz.levelId);
  const answeredCount = questions.filter((q) =>
    isAnswerComplete(q, answers[q.id]),
  ).length;

  const correctCount = submitted
    ? questions.filter((q) => gradeExerciseAnswer(q, answers[q.id])).length
    : 0;
  const scorePercent =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
  const passed = scorePercent >= quiz.passingScorePercent;

  const updateAnswer = (exerciseId: string, patch: Partial<QuizAnswerState>) => {
    setAnswers((prev) => ({
      ...prev,
      [exerciseId]: {
        ...prev[exerciseId],
        ...patch,
      },
    }));
  };

  const handleFinalSubmit = () => {
    const wrongIds: string[] = [];
    let rightTotal = 0;

    for (const q of questions) {
      if (gradeExerciseAnswer(q, answers[q.id])) {
        rightTotal += 1;
      } else {
        wrongIds.push(q.id);
      }
    }

    saveQuizResult(quiz.id, rightTotal, questions.length, wrongIds);
    setConfirmingSubmit(false);
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetake = () => {
    setAnswers({});
    setConfirmingSubmit(false);
    setSubmitted(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: isEn ? 'Home' : 'Trang chủ', to: '/' },
          { label: isEn ? 'Assessments' : 'Bài kiểm tra', to: '/quizzes' },
          { label: quiz.title },
        ]}
      />

      {/* Tiêu đề & Thanh tiến độ */}
      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge levelId={quiz.levelId} size="md" />
          {isEn && (
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              100% English Immersion
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {quiz.durationMinutes} {isEn ? 'min recommended' : 'phút gợi ý'}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{quiz.title}</h1>
        <p className="mt-1 text-sm text-slate-600">{quiz.description}</p>

        <div className="mt-5 max-w-lg">
          <ProgressBar
            value={answeredCount}
            max={questions.length}
            label={
              isEn
                ? 'Questions answered'
                : 'Tiến độ trả lời câu hỏi'
            }
          />
        </div>
      </header>

      {/* Khối Kết quả sau khi nộp */}
      {submitted && (
        <section
          className={`rounded-3xl border-2 p-6 shadow-sm sm:p-8 ${
            passed
              ? 'border-emerald-300 bg-emerald-50/70'
              : 'border-amber-300 bg-amber-50/70'
          }`}
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white text-brand-700 shadow-sm">
                <Trophy className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {isEn
                    ? `Result: ${correctCount}/${questions.length} (${scorePercent}%)`
                    : `Kết quả: Đúng ${correctCount}/${questions.length} câu (${scorePercent}%)`}
                </h2>
                <p className="mt-1 text-sm text-slate-700">
                  {passed
                    ? isEn
                      ? 'Excellent work! You exceeded the target proficiency threshold and your score has been saved.'
                      : 'Chúc mừng! Bạn đã vượt qua ngưỡng điểm yêu cầu. Kết quả đã được lưu vào Tiến độ.'
                    : isEn
                      ? `Target score is ${quiz.passingScorePercent}%. Review the explanations below and try again!`
                      : `Ngưỡng đạt là ${quiz.passingScorePercent}%. Hãy xem kỹ lời giải bên dưới rồi thử sức lại nhé!`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{isEn ? 'Retake Assessment' : 'Làm lại bài kiểm tra'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Danh sách câu hỏi */}
      <div className="space-y-4">
        {questions.map((exercise, index) => {
          const ans = answers[exercise.id];
          const isRight = submitted && gradeExerciseAnswer(exercise, ans);

          return (
            <section
              key={exercise.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <p className="mb-3 text-sm font-semibold text-slate-900 sm:text-base">
                <span className="mr-1.5 text-brand-700">
                  {isEn ? `Question ${index + 1}:` : `Câu ${index + 1}:`}
                </span>
                {exercise.prompt}
              </p>

              {/* Multiple choice */}
              {exercise.type === 'multiple-choice' && (
                <div className="space-y-2">
                  {exercise.options.map((opt, optIdx) => {
                    const chosen = ans?.optionIndex === optIdx;
                    const isAnswer = optIdx === exercise.correctOptionIndex;

                    let cls =
                      'border-slate-200 bg-white text-slate-800 hover:border-brand-300';
                    if (!submitted && chosen) {
                      cls = 'border-brand-600 bg-brand-50 text-brand-900';
                    } else if (submitted && isAnswer) {
                      cls = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                    } else if (submitted && chosen && !isAnswer) {
                      cls = 'border-red-400 bg-red-50 text-red-950';
                    }

                    return (
                      <label
                        key={`${exercise.id}-${optIdx}`}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm ${cls}`}
                      >
                        <input
                          type="radio"
                          name={`quiz-${exercise.id}`}
                          checked={chosen}
                          disabled={submitted}
                          onChange={() =>
                            updateAnswer(exercise.id, { optionIndex: optIdx })
                          }
                          className="h-4 w-4 accent-brand-600"
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {/* True / False */}
              {exercise.type === 'true-false' && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-slate-50 px-4 py-3 font-medium text-slate-900">
                    “{exercise.statement}”
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { val: true, label: isEn ? 'True' : 'Đúng (True)' },
                      { val: false, label: isEn ? 'False' : 'Sai (False)' },
                    ].map((choice) => {
                      const chosen = ans?.boolValue === choice.val;
                      return (
                        <button
                          key={String(choice.val)}
                          type="button"
                          disabled={submitted}
                          onClick={() =>
                            updateAnswer(exercise.id, { boolValue: choice.val })
                          }
                          className={`rounded-xl border py-2.5 text-sm font-semibold ${
                            chosen
                              ? 'border-brand-600 bg-brand-50 text-brand-800'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {choice.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Fill blank & Short answer */}
              {(exercise.type === 'fill-blank' || exercise.type === 'short-answer') && (
                <div className="space-y-2.5">
                  {exercise.type === 'fill-blank' && (
                    <p className="rounded-xl bg-slate-50 px-4 py-2.5 font-medium text-slate-900">
                      {exercise.sentenceTemplate}
                    </p>
                  )}
                  <input
                    type="text"
                    disabled={submitted}
                    value={ans?.textValue ?? ''}
                    onChange={(e) =>
                      updateAnswer(exercise.id, { textValue: e.target.value })
                    }
                    placeholder={
                      isEn ? 'Type your answer...' : 'Nhập đáp án tiếng Anh...'
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-500 disabled:bg-slate-100"
                  />
                </div>
              )}

              {/* Word ordering */}
              {exercise.type === 'word-ordering' && (
                <div className="space-y-3">
                  <div className="min-h-[48px] rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-3">
                    {(ans?.orderedIndices?.length ?? 0) === 0 ? (
                      <span className="text-xs text-slate-400">
                        {isEn
                          ? 'Click word chips below in order...'
                          : 'Nhấn chọn các từ bên dưới theo đúng thứ tự...'}
                      </span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {(ans?.orderedIndices ?? []).map((tokIdx, pos) => (
                          <button
                            key={`q-ord-${tokIdx}-${pos}`}
                            type="button"
                            disabled={submitted}
                            onClick={() =>
                              updateAnswer(exercise.id, {
                                orderedIndices: (ans?.orderedIndices ?? []).filter(
                                  (_, idx) => idx !== pos,
                                ),
                              })
                            }
                            className="rounded-lg border border-brand-300 bg-brand-50 px-2.5 py-1 text-sm font-semibold text-brand-900"
                          >
                            {exercise.tokens[tokIdx]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {exercise.tokens.map((tok, tokIdx) => {
                        const used = (ans?.orderedIndices ?? []).includes(tokIdx);
                        return (
                          <button
                            key={`q-pool-${tokIdx}`}
                            type="button"
                            disabled={used || submitted}
                            onClick={() =>
                              updateAnswer(exercise.id, {
                                orderedIndices: [...(ans?.orderedIndices ?? []), tokIdx],
                              })
                            }
                            className={`rounded-lg border px-2.5 py-1 text-sm font-medium ${
                              used
                                ? 'border-slate-100 bg-slate-100 text-slate-300'
                                : 'border-slate-200 bg-white text-slate-800 hover:border-brand-400'
                            }`}
                          >
                            {tok}
                          </button>
                        );
                      })}
                    </div>

                    {!submitted && (ans?.orderedIndices?.length ?? 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => updateAnswer(exercise.id, { orderedIndices: [] })}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500"
                      >
                        <Undo2 className="h-3.5 w-3.5" />
                        <span>{isEn ? 'Reset' : 'Xếp lại'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Matching */}
              {exercise.type === 'matching' && (
                <div className="space-y-2.5">
                  {exercise.pairs.map((pair) => {
                    const chosen = ans?.matchingMap?.[pair.id] ?? '';
                    return (
                      <div
                        key={pair.id}
                        className="grid items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-2"
                      >
                        <span className="text-sm font-semibold text-slate-900">
                          {pair.left}
                        </span>
                        <select
                          value={chosen}
                          disabled={submitted}
                          aria-label={pair.left}
                          onChange={(e) =>
                            updateAnswer(exercise.id, {
                              matchingMap: {
                                ...(ans?.matchingMap ?? {}),
                                [pair.id]: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
                        >
                          <option value="">
                            {isEn ? '— Select match —' : '— Chọn vế tương ứng —'}
                          </option>
                          {(matchingRightPools[exercise.id] ?? []).map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Giải thích sau khi nộp */}
              {submitted && (
                <div
                  className={`mt-4 rounded-xl border p-4 text-sm ${
                    isRight
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                      : 'border-red-200 bg-red-50 text-red-950'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold">
                    {isRight ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                        <span>{isEn ? 'Correct' : 'Chính xác'}</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 text-red-700" />
                        <span>{isEn ? 'Incorrect' : 'Chưa chính xác'}</span>
                      </>
                    )}
                  </div>
                  {!isRight &&
                    (exercise.type === 'fill-blank' ||
                      exercise.type === 'short-answer' ||
                      exercise.type === 'word-ordering') && (
                      <p className="mt-1 text-xs font-semibold">
                        {isEn ? 'Accepted answer: ' : 'Đáp án chuẩn: '}
                        {exercise.acceptedAnswers.join(' / ')}
                      </p>
                    )}
                  <p className="mt-1 text-xs leading-relaxed sm:text-sm">
                    <strong>{isEn ? 'Explanation: ' : 'Giải thích: '}</strong>
                    {exercise.explanation}
                  </p>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Khu vực Nộp bài có xác nhận */}
      {!submitted && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {!confirmingSubmit ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-slate-600">
                {isEn
                  ? `You have answered ${answeredCount} of ${questions.length} questions.`
                  : `Bạn đã trả lời ${answeredCount} / ${questions.length} câu hỏi.`}
              </span>
              <button
                type="button"
                onClick={() => setConfirmingSubmit(true)}
                className="rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                {isEn ? 'Submit Assessment' : 'Nộp bài kiểm tra'}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900">
                {answeredCount < questions.length
                  ? isEn
                    ? `You still have ${questions.length - answeredCount} unanswered question(s). Submit anyway?`
                    : `Bạn còn ${questions.length - answeredCount} câu chưa làm. Bạn vẫn muốn nộp bài chứ?`
                  : isEn
                    ? 'Ready to submit your answers and view your score?'
                    : 'Xác nhận nộp bài và xem điểm cùng lời giải chi tiết?'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleFinalSubmit}
                  className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  {isEn ? 'Confirm & Submit' : 'Xác nhận nộp bài'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingSubmit(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {isEn ? 'Cancel' : 'Kiểm tra lại'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <Link
          to="/quizzes"
          className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          {isEn ? '← Back to All Assessments' : '← Quay lại danh sách bài kiểm tra'}
        </Link>
      </div>
    </div>
  );
}

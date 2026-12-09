import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Languages,
  PlayCircle,
  RotateCcw,
  RotateCw,
  SkipForward,
  Trash2,
  Trophy,
  Undo2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { ProgressBar } from '../components/common/ProgressBar';
import { POS_LABELS } from '../components/vocabulary/VocabularyCard';
import { useProgress } from '../hooks/useProgress';
import { useSpeech } from '../hooks/useSpeech';
import { getAllExercises, getAllVocabulary } from '../services/contentService';
import type { ReviewMemoryRating } from '../services/progressService';
import type { Exercise, VocabularyWord } from '../types/content';
import type { ReviewIntervalDays } from '../types/progress';
import { isEnglishImmersionLevel } from '../utils/immersion';
import {
  type UnifiedAnswerPayload,
  gradeExerciseAnswer,
  isAnswerComplete,
} from '../utils/scoring';
import { shuffleArray } from '../utils/shuffle';

type UnifiedReviewItem =
  | {
      key: string;
      type: 'word';
      word: VocabularyWord;
      intervalDays: ReviewIntervalDays;
      nextReviewAt: string | null;
      isDue: boolean;
    }
  | {
      key: string;
      type: 'exercise';
      exercise: Exercise;
      intervalDays: ReviewIntervalDays;
      nextReviewAt: string | null;
      isDue: boolean;
    };

function formatDueStatus(nextReviewAt: string | null, isDue: boolean): string {
  if (isDue || !nextReviewAt) {
    return 'Đến hạn ôn ngay';
  }
  const diffMs = new Date(nextReviewAt).getTime() - Date.now();
  const hours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));
  if (hours < 24) {
    return `Còn khoảng ${hours} giờ`;
  }
  const days = Math.ceil(hours / 24);
  return `Hẹn ôn sau ${days} ngày`;
}

/**
 * Trang Ôn tập ngắt quãng (/review):
 * Quản lý và tổ chức phiên ôn tập theo lịch 1 → 3 → 7 → 14 ngày cho cả Từ vựng đã đánh dấu
 * lẫn các Câu bài tập người học từng làm sai.
 */
export function Review() {
  const { progress, rateReviewItem, dismissReviewItem } = useProgress();
  const { isSupported, speak } = useSpeech();

  const [listFilter, setListFilter] = useState<'all' | 'word' | 'exercise'>('all');
  const [sessionQueue, setSessionQueue] = useState<UnifiedReviewItem[] | null>(null);
  const [sessionIndex, setSessionIndex] = useState(0);
  const [reviewedCount, setReviewedCount] = useState(0);

  // State cho thẻ ôn hiện tại trong phiên
  const [cardFlipped, setCardFlipped] = useState(false);
  const [exerciseAnswer, setExerciseAnswer] = useState<UnifiedAnswerPayload>({});
  const [exerciseChecked, setExerciseChecked] = useState(false);
  const [exerciseCorrect, setExerciseCorrect] = useState(false);

  // Gom toàn bộ từ đã đánh dấu & câu bài tập từng sai cùng thông tin lịch ôn
  const allReviewItems = useMemo<UnifiedReviewItem[]>(() => {
    const nowMs = Date.now();
    const vocabPool = [...progress.customWords, ...getAllVocabulary()];
    const vocabMap = new Map<string, VocabularyWord>(
      vocabPool.map((w) => [w.id, w]),
    );
    const exerciseMap = new Map<string, Exercise>(
      getAllExercises().map((ex) => [ex.id, ex]),
    );

    const items: UnifiedReviewItem[] = [];
    const seenKeys = new Set<string>();

    // 1. Từ vựng đã đánh dấu
    for (const wordId of progress.bookmarkedWords) {
      const word = vocabMap.get(wordId);
      if (!word) continue;
      const key = `word:${wordId}`;
      seenKeys.add(key);
      const sched = progress.reviewSchedule[key];
      const nextAt = sched?.nextReviewAt ?? null;
      const isDue = !nextAt || new Date(nextAt).getTime() <= nowMs;

      items.push({
        key,
        type: 'word',
        word,
        intervalDays: sched?.intervalDays ?? 1,
        nextReviewAt: nextAt,
        isDue,
      });
    }

    // 2. Câu bài tập từng làm sai
    for (const exId of progress.wrongExercises) {
      const exercise = exerciseMap.get(exId);
      if (!exercise) continue;
      const key = `exercise:${exId}`;
      seenKeys.add(key);
      const sched = progress.reviewSchedule[key];
      const nextAt = sched?.nextReviewAt ?? null;
      const isDue = !nextAt || new Date(nextAt).getTime() <= nowMs;

      items.push({
        key,
        type: 'exercise',
        exercise,
        intervalDays: sched?.intervalDays ?? 1,
        nextReviewAt: nextAt,
        isDue,
      });
    }

    // 3. Bất kỳ mục hợp lệ nào khác nằm trong reviewSchedule
    for (const entry of Object.values(progress.reviewSchedule)) {
      if (seenKeys.has(entry.key)) continue;
      const isDue = new Date(entry.nextReviewAt).getTime() <= nowMs;

      if (entry.itemType === 'word') {
        const word = vocabMap.get(entry.itemId);
        if (word) {
          items.push({
            key: entry.key,
            type: 'word',
            word,
            intervalDays: entry.intervalDays,
            nextReviewAt: entry.nextReviewAt,
            isDue,
          });
        }
      } else {
        const exercise = exerciseMap.get(entry.itemId);
        if (exercise) {
          items.push({
            key: entry.key,
            type: 'exercise',
            exercise,
            intervalDays: entry.intervalDays,
            nextReviewAt: entry.nextReviewAt,
            isDue,
          });
        }
      }
    }

    // Ưu tiên mục đến hạn lên đầu
    return items.sort((a, b) => Number(b.isDue) - Number(a.isDue));
  }, [
    progress.bookmarkedWords,
    progress.customWords,
    progress.reviewSchedule,
    progress.wrongExercises,
  ]);

  const dueItems = useMemo(
    () => allReviewItems.filter((item) => item.isDue),
    [allReviewItems],
  );
  const wordItems = useMemo(
    () => allReviewItems.filter((item) => item.type === 'word'),
    [allReviewItems],
  );
  const exerciseItems = useMemo(
    () => allReviewItems.filter((item) => item.type === 'exercise'),
    [allReviewItems],
  );
  const masteredCount = useMemo(
    () => allReviewItems.filter((item) => item.intervalDays >= 7).length,
    [allReviewItems],
  );

  const visibleListItems = useMemo(() => {
    if (listFilter === 'word') return wordItems;
    if (listFilter === 'exercise') return exerciseItems;
    return allReviewItems;
  }, [allReviewItems, exerciseItems, listFilter, wordItems]);

  const resetCardInteraction = () => {
    setCardFlipped(false);
    setExerciseAnswer({});
    setExerciseChecked(false);
    setExerciseCorrect(false);
  };

  const startSession = (itemsToReview: UnifiedReviewItem[]) => {
    if (itemsToReview.length === 0) {
      return;
    }
    setSessionQueue(itemsToReview);
    setSessionIndex(0);
    setReviewedCount(0);
    resetCardInteraction();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const advanceSession = () => {
    if (!sessionQueue) return;
    resetCardInteraction();
    setSessionIndex((prev) => prev + 1);
  };

  const handleRateCurrent = (rating: ReviewMemoryRating) => {
    if (!sessionQueue) return;
    const current = sessionQueue[sessionIndex];
    if (!current) return;

    const itemId = current.type === 'word' ? current.word.id : current.exercise.id;
    rateReviewItem(itemId, current.type, rating);
    setReviewedCount((prev) => prev + 1);
    advanceSession();
  };

  const handleRemoveCurrentFromSession = () => {
    if (!sessionQueue) return;
    const current = sessionQueue[sessionIndex];
    if (!current) return;

    const itemId = current.type === 'word' ? current.word.id : current.exercise.id;
    dismissReviewItem(itemId, current.type);
    setReviewedCount((prev) => prev + 1);
    advanceSession();
  };

  const activeSessionItem =
    sessionQueue && sessionIndex < sessionQueue.length
      ? sessionQueue[sessionIndex]
      : null;

  const shuffledMatchingRight = useMemo(() => {
    if (!activeSessionItem || activeSessionItem.type !== 'exercise') {
      return [];
    }
    if (activeSessionItem.exercise.type !== 'matching') {
      return [];
    }
    return shuffleArray(activeSessionItem.exercise.pairs.map((p) => p.right));
  }, [activeSessionItem]);

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Ôn tập' }]} />
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Ôn tập Ngắt quãng (Chu kỳ 1 – 3 – 7 – 14 ngày)
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Hệ thống tự động gom các từ vựng bạn đánh dấu và những câu bài tập từng làm sai để
          nhắc ôn đúng thời điểm sắp quên.
        </p>
      </div>

      {/* CHẾ ĐỘ 1: ĐANG TRONG PHIÊN ÔN TẬP */}
      {sessionQueue !== null ? (
        activeSessionItem ? (
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex-1">
                <ProgressBar
                  value={sessionIndex}
                  max={sessionQueue.length}
                  label={`Tiến độ phiên ôn tập (Mục ${sessionIndex + 1}/${sessionQueue.length})`}
                />
              </div>
              <button
                type="button"
                onClick={() => setSessionQueue(null)}
                className="shrink-0 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Kết thúc sớm
              </button>
            </div>

            {/* A. Ôn Từ vựng dạng Flashcard */}
            {activeSessionItem.type === 'word' && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-teal-50 px-3 py-0.5 text-xs font-bold text-teal-800">
                      Từ vựng
                    </span>
                    <LevelBadge levelId={activeSessionItem.word.levelId} />
                    <span className="text-xs text-slate-500">
                      Chu kỳ hiện tại: {activeSessionItem.intervalDays} ngày
                    </span>
                  </div>

                  {(isSupported || Boolean(activeSessionItem.word.audioUrl)) && (
                    <button
                      type="button"
                      onClick={() =>
                        speak(
                          activeSessionItem.word.word,
                          activeSessionItem.word.audioUrl,
                        )
                      }
                      aria-label={`Nghe từ ${activeSessionItem.word.word}`}
                      className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:border-brand-300 hover:text-brand-700"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="my-8 text-center">
                  <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-medium text-slate-600">
                    {POS_LABELS[activeSessionItem.word.partOfSpeech]}
                  </span>
                  <h2 className="mt-3 text-3xl font-bold text-slate-900 sm:text-4xl">
                    {activeSessionItem.word.word}
                  </h2>
                  <p className="mt-1.5 text-base text-slate-500">
                    {activeSessionItem.word.ipa}
                  </p>

                  {cardFlipped && (
                    <div className="mt-6 rounded-2xl border border-brand-200 bg-brand-50/50 p-5 text-left">
                      <p className="text-center text-xl font-bold text-brand-800">
                        {activeSessionItem.word.meaning}
                      </p>
                      <p className="mt-3 text-sm font-semibold text-slate-900">
                        “{activeSessionItem.word.example}”
                      </p>
                      {activeSessionItem.word.exampleMeaning && (
                        <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                          → {activeSessionItem.word.exampleMeaning}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {!cardFlipped ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={advanceSession}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:text-sm"
                    >
                      <SkipForward className="h-4 w-4" aria-hidden="true" />
                      <span>Bỏ qua từ này</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCardFlipped(true)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
                    >
                      <RotateCw className="h-4 w-4" aria-hidden="true" />
                      <span>Lật xem nghĩa &amp; tự đánh giá mức nhớ</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3 border-t border-slate-100 pt-5">
                    <p className="text-center text-xs font-semibold text-slate-500">
                      Bạn nhớ từ này ở mức nào? Chọn để hệ thống đặt lịch hẹn tiếp theo:
                    </p>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <button
                        type="button"
                        onClick={() => handleRateCurrent('wrong')}
                        className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-800 hover:bg-red-100"
                      >
                        Chưa nhớ
                        <span className="mt-0.5 block font-normal text-red-700">
                          Ôn lại sau 1 ngày
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRateCurrent('unsure')}
                        className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                      >
                        Hơi phân vân
                        <span className="mt-0.5 block font-normal text-amber-800">
                          Ôn lại sau 3 ngày
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRateCurrent('good')}
                        className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                      >
                        Nhớ rất tốt
                        <span className="mt-0.5 block font-normal text-emerald-800">
                          Ôn sau {activeSessionItem.intervalDays >= 7 ? 14 : 7} ngày
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* B. Ôn lại Câu hỏi bài tập từng làm sai */}
            {activeSessionItem.type === 'exercise' && (() => {
              const ex = activeSessionItem.exercise;
              const isEn = isEnglishImmersionLevel(ex.levelId);
              const ready = isAnswerComplete(ex, exerciseAnswer);

              return (
                <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-900">
                        Câu từng làm sai
                      </span>
                      <LevelBadge levelId={ex.levelId} />
                    </div>
                    <span className="text-xs text-slate-500">
                      Chu kỳ: {activeSessionItem.intervalDays} ngày
                    </span>
                  </div>

                  <p className="mb-4 text-base font-bold text-slate-900">{ex.prompt}</p>

                  {/* Render 6 dạng câu hỏi */}
                  {ex.type === 'multiple-choice' && (
                    <div className="space-y-2">
                      {ex.options.map((opt, optIdx) => {
                        const chosen = exerciseAnswer.optionIndex === optIdx;
                        const isAns = optIdx === ex.correctOptionIndex;
                        let cls = 'border-slate-200 bg-white text-slate-800';
                        if (!exerciseChecked && chosen) {
                          cls = 'border-brand-600 bg-brand-50 text-brand-900';
                        } else if (exerciseChecked && isAns) {
                          cls = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                        } else if (exerciseChecked && chosen && !isAns) {
                          cls = 'border-red-400 bg-red-50 text-red-950';
                        }

                        return (
                          <label
                            key={`${ex.id}-${optIdx}`}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm ${cls}`}
                          >
                            <input
                              type="radio"
                              name={`rev-${ex.id}`}
                              checked={chosen}
                              disabled={exerciseChecked}
                              onChange={() =>
                                setExerciseAnswer({ optionIndex: optIdx })
                              }
                              className="h-4 w-4 accent-brand-600"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {ex.type === 'true-false' && (
                    <div className="space-y-3">
                      <div className="rounded-xl bg-slate-50 px-4 py-3 font-medium text-slate-900">
                        “{ex.statement}”
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {[
                          { val: true, label: isEn ? 'True' : 'Đúng (True)' },
                          { val: false, label: isEn ? 'False' : 'Sai (False)' },
                        ].map((choice) => (
                          <button
                            key={String(choice.val)}
                            type="button"
                            disabled={exerciseChecked}
                            onClick={() => setExerciseAnswer({ boolValue: choice.val })}
                            className={`rounded-xl border py-2.5 text-sm font-semibold ${
                              exerciseAnswer.boolValue === choice.val
                                ? 'border-brand-600 bg-brand-50 text-brand-800'
                                : 'border-slate-200 bg-white text-slate-700'
                            }`}
                          >
                            {choice.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {(ex.type === 'fill-blank' || ex.type === 'short-answer') && (
                    <div className="space-y-2.5">
                      {ex.type === 'fill-blank' && (
                        <p className="rounded-xl bg-slate-50 px-4 py-2.5 font-medium text-slate-900">
                          {ex.sentenceTemplate}
                        </p>
                      )}
                      <input
                        type="text"
                        disabled={exerciseChecked}
                        value={exerciseAnswer.textValue ?? ''}
                        onChange={(e) =>
                          setExerciseAnswer({ textValue: e.target.value })
                        }
                        placeholder="Nhập đáp án..."
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-500 disabled:bg-slate-100"
                      />
                    </div>
                  )}

                  {ex.type === 'word-ordering' && (
                    <div className="space-y-3">
                      <div className="min-h-[48px] rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-3">
                        <div className="flex flex-wrap gap-1.5">
                          {(exerciseAnswer.orderedIndices ?? []).map((tokIdx, pos) => (
                            <button
                              key={`rev-ord-${tokIdx}-${pos}`}
                              type="button"
                              disabled={exerciseChecked}
                              onClick={() =>
                                setExerciseAnswer({
                                  orderedIndices: (
                                    exerciseAnswer.orderedIndices ?? []
                                  ).filter((_, idx) => idx !== pos),
                                })
                              }
                              className="rounded-lg border border-brand-300 bg-brand-50 px-2.5 py-1 text-sm font-semibold text-brand-900"
                            >
                              {ex.tokens[tokIdx]}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {ex.tokens.map((tok, tokIdx) => {
                            const used = (
                              exerciseAnswer.orderedIndices ?? []
                            ).includes(tokIdx);
                            return (
                              <button
                                key={`rev-pool-${tokIdx}`}
                                type="button"
                                disabled={used || exerciseChecked}
                                onClick={() =>
                                  setExerciseAnswer({
                                    orderedIndices: [
                                      ...(exerciseAnswer.orderedIndices ?? []),
                                      tokIdx,
                                    ],
                                  })
                                }
                                className={`rounded-lg border px-2.5 py-1 text-sm font-medium ${
                                  used
                                    ? 'border-slate-100 bg-slate-100 text-slate-300'
                                    : 'border-slate-200 bg-white text-slate-800'
                                }`}
                              >
                                {tok}
                              </button>
                            );
                          })}
                        </div>
                        {!exerciseChecked &&
                          (exerciseAnswer.orderedIndices?.length ?? 0) > 0 && (
                            <button
                              type="button"
                              onClick={() => setExerciseAnswer({ orderedIndices: [] })}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500"
                            >
                              <Undo2 className="h-3.5 w-3.5" />
                              <span>Xếp lại</span>
                            </button>
                          )}
                      </div>
                    </div>
                  )}

                  {ex.type === 'matching' && (
                    <div className="space-y-2.5">
                      {ex.pairs.map((pair) => (
                        <div
                          key={pair.id}
                          className="grid items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 sm:grid-cols-2"
                        >
                          <span className="text-sm font-semibold text-slate-900">
                            {pair.left}
                          </span>
                          <select
                            value={exerciseAnswer.matchingMap?.[pair.id] ?? ''}
                            disabled={exerciseChecked}
                            onChange={(e) =>
                              setExerciseAnswer({
                                matchingMap: {
                                  ...(exerciseAnswer.matchingMap ?? {}),
                                  [pair.id]: e.target.value,
                                },
                              })
                            }
                            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800"
                          >
                            <option value="">— Chọn vế tương ứng —</option>
                            {shuffledMatchingRight.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  )}

                  {!exerciseChecked ? (
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={advanceSession}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:text-sm"
                      >
                        <SkipForward className="h-4 w-4" aria-hidden="true" />
                        <span>Bỏ qua câu này</span>
                      </button>

                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => {
                          const ok = gradeExerciseAnswer(ex, exerciseAnswer);
                          setExerciseCorrect(ok);
                          setExerciseChecked(true);
                        }}
                        className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        Kiểm tra đáp án
                      </button>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-4">
                      <div
                        className={`rounded-xl border p-4 text-sm ${
                          exerciseCorrect
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                            : 'border-red-200 bg-red-50 text-red-950'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold">
                          {exerciseCorrect ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                              <span>Chính xác! Bạn đã sửa được lỗi câu này.</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 text-red-700" />
                              <span>Vẫn chưa đúng — Cần ôn lại sau 1 ngày</span>
                            </>
                          )}
                        </div>
                        {!exerciseCorrect &&
                          (ex.type === 'fill-blank' ||
                            ex.type === 'short-answer' ||
                            ex.type === 'word-ordering') && (
                            <p className="mt-1 text-xs font-semibold">
                              Đáp án chuẩn: {ex.acceptedAnswers.join(' / ')}
                            </p>
                          )}
                        <p className="mt-1.5 text-xs leading-relaxed sm:text-sm">
                          <strong>Giải thích:</strong> {ex.explanation}
                        </p>
                      </div>

                      {!exerciseCorrect ? (
                        <button
                          type="button"
                          onClick={() => handleRateCurrent('wrong')}
                          className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                        >
                          Đặt lịch ôn lại sau 1 ngày →
                        </button>
                      ) : (
                        <div className="grid gap-2.5 sm:grid-cols-3">
                          <button
                            type="button"
                            onClick={() => handleRateCurrent('unsure')}
                            className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                          >
                            Ôn lại sau 3 ngày
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRateCurrent('good')}
                            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                          >
                            Ôn sau {activeSessionItem.intervalDays >= 7 ? 14 : 7} ngày
                          </button>

                          <button
                            type="button"
                            onClick={handleRemoveCurrentFromSession}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                          >
                            Đã hiểu kỹ (Xóa khỏi lịch)
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })()}
          </div>
        ) : (
          /* Hoàn thành phiên ôn tập */
          <section className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Trophy className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-slate-900">
              Hoàn thành phiên ôn tập!
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Bạn vừa cập nhật chu kỳ ghi nhớ cho <strong>{reviewedCount}</strong> mục trong
              phiên này.
            </p>
            <button
              type="button"
              onClick={() => setSessionQueue(null)}
              className="mt-6 rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Quay về Bảng lịch ôn tập
            </button>
          </section>
        )
      ) : (
        /* CHẾ ĐỘ 2: TỔNG QUAN & DANH SÁCH LỊCH ÔN TẬP */
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-brand-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Đến hạn cần ôn hôm nay</p>
              <p className="mt-1 text-2xl font-bold text-brand-700">{dueItems.length}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Từ vựng đã đánh dấu</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{wordItems.length}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Câu bài tập từng làm sai</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {exerciseItems.length}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Đã nhớ tốt (chu kỳ 7–14 ngày)
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{masteredCount}</p>
            </div>
          </div>

          {allReviewItems.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <RotateCcw className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Danh sách ôn tập của bạn hiện đang trống
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
                Khi bạn nhấn biểu tượng đánh dấu ở mục <strong>Từ vựng</strong> hoặc trả lời
                sai bất kỳ câu hỏi nào trong <strong>Bài học, Ngữ pháp, Đọc hiểu, Đề kiểm tra</strong>,
                mục đó sẽ tự động xuất hiện tại đây để nhắc bạn ôn tập.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  to="/vocabulary"
                  className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Đánh dấu từ vựng cần học
                </Link>
                <Link
                  to="/quizzes"
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Làm đề kiểm tra cấp độ
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Khung khởi động phiên ôn tập */}
              <section className="flex flex-col justify-between gap-4 rounded-3xl border border-brand-200 bg-brand-50/50 p-6 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {dueItems.length > 0
                      ? `Bạn có ${dueItems.length} mục đã đến hạn cần ôn tập ngay!`
                      : 'Tuyệt vời! Bạn đã hoàn thành hết các mục đến hạn hôm nay.'}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                    Quy tắc lặp lại: Sai → 1 ngày • Chưa chắc → 3 ngày • Nhớ tốt → 7 ngày •
                    Tiếp tục nhớ tốt → 14 ngày.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {dueItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => startSession(dueItems)}
                      className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700"
                    >
                      <PlayCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Ôn mục đến hạn ({dueItems.length})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => startSession(allReviewItems)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Ôn ngay toàn bộ ({allReviewItems.length})</span>
                  </button>
                </div>
              </section>

              {/* Bộ lọc danh sách & Ôn riêng từng nhóm */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setListFilter('all')}
                    className={`rounded-lg px-3 py-1.5 ${
                      listFilter === 'all'
                        ? 'bg-brand-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Tất cả ({allReviewItems.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setListFilter('word')}
                    className={`rounded-lg px-3 py-1.5 ${
                      listFilter === 'word'
                        ? 'bg-brand-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Từ vựng ({wordItems.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setListFilter('exercise')}
                    className={`rounded-lg px-3 py-1.5 ${
                      listFilter === 'exercise'
                        ? 'bg-brand-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Câu từng sai ({exerciseItems.length})
                  </button>
                </div>

                {listFilter !== 'all' && visibleListItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => startSession(visibleListItems)}
                    className="text-xs font-bold text-brand-700 hover:underline"
                  >
                    Ôn riêng nhóm đang lọc ({visibleListItems.length} mục) →
                  </button>
                )}
              </div>

              {/* Danh sách chi tiết từng mục trong lịch */}
              <div className="space-y-2.5">
                {visibleListItems.map((item) => {
                  const itemId =
                    item.type === 'word' ? item.word.id : item.exercise.id;
                  const levelId =
                    item.type === 'word' ? item.word.levelId : item.exercise.levelId;

                  return (
                    <div
                      key={item.key}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {item.type === 'word' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                              <Languages className="h-3 w-3" />
                              Từ vựng
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                              <BookOpen className="h-3 w-3" />
                              Bài tập
                            </span>
                          )}

                          <LevelBadge levelId={levelId} />

                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                            Chu kỳ {item.intervalDays} ngày
                          </span>

                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              item.isDue ? 'text-brand-700' : 'text-slate-400'
                            }`}
                          >
                            <CalendarClock className="h-3.5 w-3.5" />
                            {formatDueStatus(item.nextReviewAt, item.isDue)}
                          </span>
                        </div>

                        {item.type === 'word' ? (
                          <p className="text-sm text-slate-900">
                            <strong className="font-bold">{item.word.word}</strong>{' '}
                            <span className="text-slate-500">{item.word.ipa}</span> —{' '}
                            <span className="font-medium text-brand-800">
                              {item.word.meaning}
                            </span>
                          </p>
                        ) : (
                          <p className="truncate text-sm font-medium text-slate-800">
                            {item.exercise.prompt}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => dismissReviewItem(itemId, item.type)}
                        aria-label="Xóa khỏi danh sách ôn tập"
                        title="Xóa khỏi lịch ôn tập"
                        className="inline-flex shrink-0 items-center gap-1 self-end rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 sm:self-center"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Bỏ ôn</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

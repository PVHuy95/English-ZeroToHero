import { CheckCircle2, HelpCircle, RotateCcw, Undo2, XCircle } from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import type { Exercise } from '../../types/content';
import { recordExerciseOutcome } from '../../services/progressService';
import { isEnglishImmersionLevel } from '../../utils/immersion';
import { gradeExerciseAnswer, isAnswerComplete } from '../../utils/scoring';
import { shuffleArray } from '../../utils/shuffle';

interface InlineExerciseCardProps {
  exercise: Exercise;
  index: number;
  englishOnly?: boolean;
}

/**
 * Thẻ bài tập tương tác hỗ trợ đầy đủ cả 6 dạng câu hỏi:
 * multiple-choice, true-false, fill-blank, short-answer, word-ordering, matching.
 * Tự động chuyển giao diện sang 100% Tiếng Anh ở các cấp độ B1, B2, C1.
 */
export function InlineExerciseCard({
  exercise,
  index,
  englishOnly,
}: InlineExerciseCardProps) {
  const isEn = englishOnly ?? isEnglishImmersionLevel(exercise.levelId);

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedBoolean, setSelectedBoolean] = useState<boolean | null>(null);
  const [textInput, setTextInput] = useState('');
  const [orderedTokenIndices, setOrderedTokenIndices] = useState<number[]>([]);
  const [matchingSelections, setMatchingSelections] = useState<Record<string, string>>(
    {},
  );
  const [showHint, setShowHint] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const shuffledRightOptions = useMemo(() => {
    if (exercise.type !== 'matching') {
      return [];
    }
    return shuffleArray(exercise.pairs.map((p) => p.right));
  }, [exercise]);

  const currentPayload = {
    optionIndex: selectedOption ?? undefined,
    boolValue: selectedBoolean ?? undefined,
    textValue: textInput,
    orderedIndices: orderedTokenIndices,
    matchingMap: matchingSelections,
  };

  const canSubmit = isAnswerComplete(exercise, currentPayload);

  const handleCheckAnswer = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit || submitted) {
      return;
    }

    const correct = gradeExerciseAnswer(exercise, currentPayload);
    recordExerciseOutcome(exercise.id, correct);

    setIsCorrect(correct);
    setSubmitted(true);
  };

  const handleRetry = () => {
    setSelectedOption(null);
    setSelectedBoolean(null);
    setTextInput('');
    setOrderedTokenIndices([]);
    setMatchingSelections({});
    setSubmitted(false);
    setIsCorrect(false);
  };

  return (
    <form
      onSubmit={handleCheckAnswer}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <p className="text-sm font-semibold text-slate-900 sm:text-base">
          <span className="mr-1.5 text-brand-700">
            {isEn ? `Question ${index + 1}:` : `Câu ${index + 1}:`}
          </span>
          {exercise.prompt}
        </p>

        {'hint' in exercise && exercise.hint && !submitted && (
          <button
            type="button"
            onClick={() => setShowHint((prev) => !prev)}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
          >
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isEn ? 'Hint' : 'Gợi ý'}</span>
          </button>
        )}
      </div>

      {showHint && 'hint' in exercise && exercise.hint && !submitted && (
        <p className="mb-3 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs text-sky-900">
          {isEn ? 'Hint: ' : 'Gợi ý: '}
          {exercise.hint}
        </p>
      )}

      {/* 1. Multiple Choice */}
      {exercise.type === 'multiple-choice' && (
        <div className="space-y-2" role="radiogroup" aria-label={exercise.prompt}>
          {exercise.options.map((option, optIdx) => {
            const isChosen = selectedOption === optIdx;
            const isAnswerOption = optIdx === exercise.correctOptionIndex;

            let optionClasses =
              'border-slate-200 bg-white text-slate-800 hover:border-brand-300 hover:bg-slate-50';
            if (!submitted && isChosen) {
              optionClasses = 'border-brand-600 bg-brand-50 text-brand-900';
            } else if (submitted && isAnswerOption) {
              optionClasses = 'border-emerald-500 bg-emerald-50 text-emerald-950';
            } else if (submitted && isChosen && !isAnswerOption) {
              optionClasses = 'border-red-400 bg-red-50 text-red-950';
            }

            return (
              <label
                key={`${exercise.id}-opt-${optIdx}`}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${optionClasses}`}
              >
                <input
                  type="radio"
                  name={exercise.id}
                  checked={isChosen}
                  disabled={submitted}
                  onChange={() => setSelectedOption(optIdx)}
                  className="h-4 w-4 accent-brand-600"
                />
                <span>{option}</span>
              </label>
            );
          })}
        </div>
      )}

      {/* 2. True / False */}
      {exercise.type === 'true-false' && (
        <div className="space-y-3">
          <div className="rounded-xl bg-slate-50 px-4 py-3 font-medium text-slate-900">
            “{exercise.statement}”
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { value: true, label: isEn ? 'True' : 'Đúng (True)' },
              { value: false, label: isEn ? 'False' : 'Sai (False)' },
            ].map((choice) => {
              const isChosen = selectedBoolean === choice.value;
              return (
                <button
                  key={String(choice.value)}
                  type="button"
                  disabled={submitted}
                  onClick={() => setSelectedBoolean(choice.value)}
                  className={`rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                    isChosen
                      ? 'border-brand-600 bg-brand-50 text-brand-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {choice.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3 & 4. Fill Blank / Short Answer */}
      {(exercise.type === 'fill-blank' || exercise.type === 'short-answer') && (
        <div className="space-y-2.5">
          {exercise.type === 'fill-blank' && (
            <p className="rounded-xl bg-slate-50 px-4 py-2.5 font-medium text-slate-900">
              {exercise.sentenceTemplate}
            </p>
          )}
          <div>
            <label htmlFor={`input-${exercise.id}`} className="sr-only">
              {isEn ? `Answer for question ${index + 1}` : `Nhập đáp án câu ${index + 1}`}
            </label>
            <input
              id={`input-${exercise.id}`}
              type="text"
              value={textInput}
              disabled={submitted}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={
                isEn
                  ? 'Type your English answer here...'
                  : 'Nhập từ hoặc cụm từ tiếng Anh vào đây...'
              }
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 disabled:bg-slate-100"
            />
          </div>
        </div>
      )}

      {/* 5. Word Ordering (Sắp xếp từ thành câu) */}
      {exercise.type === 'word-ordering' && (
        <div className="space-y-3">
          <div className="min-h-[52px] rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-3">
            {orderedTokenIndices.length === 0 ? (
              <span className="text-xs text-slate-400">
                {isEn
                  ? 'Click the word chips below in order to build your sentence...'
                  : 'Nhấn vào các thẻ từ bên dưới theo đúng thứ tự để ghép thành câu...'}
              </span>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {orderedTokenIndices.map((tokenIdx, pos) => (
                  <button
                    key={`picked-${tokenIdx}-${pos}`}
                    type="button"
                    disabled={submitted}
                    onClick={() =>
                      setOrderedTokenIndices((prev) =>
                        prev.filter((_, idx) => idx !== pos),
                      )
                    }
                    className="rounded-lg border border-brand-300 bg-brand-50 px-2.5 py-1 text-sm font-semibold text-brand-900 hover:bg-brand-100 disabled:opacity-80"
                  >
                    {exercise.tokens[tokenIdx]}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {exercise.tokens.map((token, tokenIdx) => {
                const isUsed = orderedTokenIndices.includes(tokenIdx);
                return (
                  <button
                    key={`pool-${tokenIdx}`}
                    type="button"
                    disabled={isUsed || submitted}
                    onClick={() =>
                      setOrderedTokenIndices((prev) => [...prev, tokenIdx])
                    }
                    className={`rounded-lg border px-2.5 py-1 text-sm font-medium transition-colors ${
                      isUsed
                        ? 'border-slate-100 bg-slate-100 text-slate-300'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-brand-400 hover:bg-brand-50/40'
                    }`}
                  >
                    {token}
                  </button>
                );
              })}
            </div>

            {!submitted && orderedTokenIndices.length > 0 && (
              <button
                type="button"
                onClick={() => setOrderedTokenIndices([])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEn ? 'Reset words' : 'Xếp lại'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 6. Matching (Nối cặp tương ứng) */}
      {exercise.type === 'matching' && (
        <div className="space-y-2.5">
          {exercise.pairs.map((pair) => {
            const chosenRight = matchingSelections[pair.id] ?? '';
            const pairRight = submitted && chosenRight === pair.right;
            const pairWrong = submitted && chosenRight !== pair.right;

            return (
              <div
                key={pair.id}
                className={`grid items-center gap-2 rounded-xl border p-3 sm:grid-cols-2 ${
                  pairRight
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : pairWrong
                      ? 'border-red-300 bg-red-50/50'
                      : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <span className="text-sm font-semibold text-slate-900">{pair.left}</span>
                <select
                  value={chosenRight}
                  disabled={submitted}
                  aria-label={pair.left}
                  onChange={(e) =>
                    setMatchingSelections((prev) => ({
                      ...prev,
                      [pair.id]: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 focus:border-brand-500 disabled:bg-slate-100"
                >
                  <option value="">
                    {isEn ? '— Select matching item —' : '— Chọn vế tương ứng —'}
                  </option>
                  {shuffledRightOptions.map((opt) => (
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

      {/* Hành động Kiểm tra / Làm lại */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        {!submitted ? (
          <button
            type="submit"
            disabled={!canSubmit}
            className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:text-sm"
          >
            {isEn ? 'Check Answer' : 'Kiểm tra đáp án'}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isEn ? 'Try Again' : 'Làm lại câu này'}</span>
          </button>
        )}
      </div>

      {/* Kết quả & Giải thích */}
      {submitted && (
        <div
          role="status"
          className={`mt-4 rounded-xl border p-4 text-sm ${
            isCorrect
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
              : 'border-red-200 bg-red-50 text-red-950'
          }`}
        >
          <div className="flex items-center gap-2 font-bold">
            {isCorrect ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>{isEn ? 'Correct!' : 'Chính xác!'}</span>
              </>
            ) : (
              <>
                <XCircle className="h-4 w-4 text-red-700" aria-hidden="true" />
                <span>{isEn ? 'Not quite right' : 'Chưa chính xác'}</span>
              </>
            )}
          </div>

          {!isCorrect &&
            (exercise.type === 'fill-blank' ||
              exercise.type === 'short-answer' ||
              exercise.type === 'word-ordering') && (
              <p className="mt-1 text-xs font-semibold">
                {isEn ? 'Accepted answer: ' : 'Đáp án đúng được chấp nhận: '}
                {exercise.acceptedAnswers.join(' / ')}
              </p>
            )}

          <p className="mt-1.5 text-xs leading-relaxed sm:text-sm">
            <strong>{isEn ? 'Explanation: ' : 'Giải thích: '}</strong>
            {exercise.explanation}
          </p>
        </div>
      )}
    </form>
  );
}

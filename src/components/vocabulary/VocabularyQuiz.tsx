import { BookmarkPlus, CheckCircle2, RefreshCw, Trophy, Volume2, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { VocabularyWord } from '../../types/content';
import { shuffleArray } from '../../utils/shuffle';
import { POS_LABELS } from './VocabularyCard';

type QuizDirection = 'en-to-vi' | 'vi-to-en';

interface GeneratedVocabQuestion {
  target: VocabularyWord;
  options: VocabularyWord[];
  correctIndex: number;
}

function buildVocabQuiz(
  sourceWords: VocabularyWord[],
  allWordsPool: VocabularyWord[],
  maxQuestions = 10,
): GeneratedVocabQuestion[] {
  if (sourceWords.length === 0 || allWordsPool.length < 4) {
    return [];
  }

  const pickedTargets = shuffleArray(sourceWords).slice(0, maxQuestions);

  return pickedTargets.map((target) => {
    const distractorsPool = allWordsPool.filter((item) => item.id !== target.id);
    const samePosPool = distractorsPool.filter(
      (item) => item.partOfSpeech === target.partOfSpeech,
    );
    const preferredPool = samePosPool.length >= 3 ? samePosPool : distractorsPool;
    const distractors = shuffleArray(preferredPool).slice(0, 3);
    const options = shuffleArray([target, ...distractors]);
    const correctIndex = options.findIndex((opt) => opt.id === target.id);

    return {
      target,
      options,
      correctIndex,
    };
  });
}

interface VocabularyQuizProps {
  filteredWords: VocabularyWord[];
  allWords: VocabularyWord[];
  bookmarkedWordIds: string[];
  isSpeechSupported: boolean;
  onSpeak: (text: string, audioUrl?: string) => void;
  onToggleBookmark: (wordId: string) => void;
}

/**
 * Chế độ Quiz trắc nghiệm từ vựng nhanh (Anh → Việt hoặc Việt → Anh) sinh từ bộ lọc hiện tại.
 */
export function VocabularyQuiz({
  filteredWords,
  allWords,
  bookmarkedWordIds,
  isSpeechSupported,
  onSpeak,
  onToggleBookmark,
}: VocabularyQuizProps) {
  const [direction, setDirection] = useState<QuizDirection>('en-to-vi');
  const [seed, setSeed] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [wrongWords, setWrongWords] = useState<VocabularyWord[]>([]);
  const [finished, setFinished] = useState(false);

  const questions = useMemo(() => {
    void seed;
    return buildVocabQuiz(filteredWords, allWords, 10);
  }, [allWords, filteredWords, seed]);

  const restartQuiz = (nextDirection: QuizDirection = direction) => {
    setDirection(nextDirection);
    setSeed((prev) => prev + 1);
    setCurrentIndex(0);
    setSelectedIndex(null);
    setScore(0);
    setWrongWords([]);
    setFinished(false);
  };

  if (filteredWords.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="font-semibold text-slate-800">Không có từ nào trong danh sách lọc</p>
        <p className="mt-1 text-sm text-slate-500">
          Hãy điều chỉnh bộ lọc phía trên để bắt đầu làm Quiz từ vựng.
        </p>
      </div>
    );
  }

  if (finished) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <Trophy className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-3 text-2xl font-bold text-slate-900">
            Hoàn thành lượt Quiz từ vựng!
          </h2>
          <p className="mt-1 text-base text-slate-600">
            Bạn trả lời đúng{' '}
            <strong className="text-brand-700">
              {score} / {questions.length}
            </strong>{' '}
            từ ({Math.round((score / Math.max(questions.length, 1)) * 100)}%).
          </p>
        </div>

        {wrongWords.length > 0 && (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
            <p className="text-sm font-bold text-amber-950">
              Các từ bạn chọn nhầm trong lượt này ({wrongWords.length}):
            </p>
            <ul className="mt-3 space-y-2">
              {wrongWords.map((word) => {
                const isSaved = bookmarkedWordIds.includes(word.id);
                return (
                  <li
                    key={word.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white p-3 text-sm"
                  >
                    <div>
                      <span className="font-bold text-slate-900">{word.word}</span>{' '}
                      <span className="text-xs text-slate-500">{word.ipa}</span> —{' '}
                      <span className="text-brand-800">{word.meaning}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(word.id)}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        isSaved
                          ? 'bg-amber-100 text-amber-900'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isSaved ? 'Đã đánh dấu' : 'Lưu ôn tập'}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => restartQuiz()}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Tạo lượt Quiz mới</span>
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  if (!currentQuestion) {
    return null;
  }

  const { target, options, correctIndex } = currentQuestion;
  const hasAnswered = selectedIndex !== null;

  const handleChooseOption = (idx: number) => {
    if (hasAnswered) {
      return;
    }
    setSelectedIndex(idx);
    if (idx === correctIndex) {
      setScore((prev) => prev + 1);
    } else {
      setWrongWords((prev) =>
        prev.some((w) => w.id === target.id) ? prev : [...prev, target],
      );
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      setFinished(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedIndex(null);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => restartQuiz('en-to-vi')}
            className={`rounded-lg px-3 py-1.5 transition-colors ${
              direction === 'en-to-vi'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Anh → Việt
          </button>
          <button
            type="button"
            onClick={() => restartQuiz('vi-to-en')}
            className={`rounded-lg px-3 py-1.5 transition-colors ${
              direction === 'vi-to-en'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Việt → Anh
          </button>
        </div>

        <span className="text-xs font-semibold text-slate-600">
          Câu {currentIndex + 1} / {questions.length} • Đúng: {score}
        </span>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-medium text-slate-600">
            {POS_LABELS[target.partOfSpeech]}
          </span>

          {direction === 'en-to-vi' ? (
            <div className="mt-3">
              <div className="flex items-center justify-center gap-2">
                <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {target.word}
                </h2>
                {isSpeechSupported && (
                  <button
                    type="button"
                    onClick={() => onSpeak(target.word, target.audioUrl)}
                    aria-label={`Nghe phát âm ${target.word}`}
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:text-brand-700"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-500">{target.ipa}</p>
            </div>
          ) : (
            <div className="mt-3">
              <p className="text-xs text-slate-500">Chọn từ tiếng Anh có nghĩa là:</p>
              <h2 className="mt-1 text-2xl font-bold text-brand-800">{target.meaning}</h2>
            </div>
          )}
        </div>

        <div className="grid gap-2.5">
          {options.map((option, idx) => {
            const isChosen = selectedIndex === idx;
            const isRightOption = idx === correctIndex;

            let btnClass =
              'border-slate-200 bg-white text-slate-800 hover:border-brand-300 hover:bg-slate-50';
            if (hasAnswered && isRightOption) {
              btnClass = 'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
            } else if (hasAnswered && isChosen && !isRightOption) {
              btnClass = 'border-red-400 bg-red-50 text-red-950';
            }

            return (
              <button
                key={option.id}
                type="button"
                disabled={hasAnswered}
                onClick={() => handleChooseOption(idx)}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors ${btnClass}`}
              >
                <span>
                  {direction === 'en-to-vi'
                    ? option.meaning
                    : `${option.word} (${option.ipa})`}
                </span>
                {hasAnswered && isRightOption && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                )}
                {hasAnswered && isChosen && !isRightOption && (
                  <XCircle className="h-4 w-4 shrink-0 text-red-600" />
                )}
              </button>
            );
          })}
        </div>

        {hasAnswered && (
          <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
            <div className="rounded-xl bg-slate-50 p-3.5 text-xs sm:text-sm">
              <p className="font-semibold text-slate-900">Ví dụ: “{target.example}”</p>
              <p className="mt-0.5 text-slate-600">→ {target.exampleMeaning}</p>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                {currentIndex + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

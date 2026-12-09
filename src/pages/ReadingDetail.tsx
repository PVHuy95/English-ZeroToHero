import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  RotateCcw,
  Square,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { POS_LABELS, TOPIC_LABELS } from '../components/vocabulary/VocabularyCard';
import { useProgress } from '../hooks/useProgress';
import { useSpeech } from '../hooks/useSpeech';
import {
  getExercisesByIds,
  getReadingBySlug,
  getVocabularyByIds,
} from '../services/contentService';
import { recordExerciseOutcome } from '../services/progressService';
import type { Exercise, VocabularyWord } from '../types/content';
import { isAcceptedTextAnswer } from '../utils/normalizeAnswer';
import { NotFound } from './NotFound';

/**
 * Khớp một token tiếng Anh trong đoạn văn với từ gốc trong danh sách từ vựng trọng tâm
 * (hỗ trợ cả dạng số nhiều -s/-es/-ies hoặc chia thì -ed cơ bản).
 */
function findMatchingKeyword(
  rawToken: string,
  keyWords: VocabularyWord[],
): VocabularyWord | undefined {
  const clean = rawToken.toLowerCase().replace(/[^a-z'-]/g, '');
  if (!clean) {
    return undefined;
  }

  return keyWords.find((item) => {
    const base = item.word.toLowerCase();
    if (clean === base || clean === `${base}s` || clean === `${base}es` || clean === `${base}d` || clean === `${base}ed`) {
      return true;
    }
    if (base.endsWith('y') && clean === `${base.slice(0, -1)}ies`) {
      return true;
    }
    return false;
  });
}

function renderHighlightedParagraph(
  paragraph: string,
  keyWords: VocabularyWord[],
  selectedWordId: string | null,
  onSelectWord: (word: VocabularyWord) => void,
): ReactNode[] {
  const tokens = paragraph.split(/(\s+)/);

  return tokens.map((token, idx) => {
    if (/^\s+$/.test(token)) {
      return token;
    }

    const match = token.match(/^([^A-Za-z]*)([A-Za-z'-]+)([^A-Za-z]*)$/);
    if (!match) {
      return token;
    }

    const [, prefix, coreWord, suffix] = match;
    const matchedVocab = findMatchingKeyword(coreWord, keyWords);

    if (!matchedVocab) {
      return token;
    }

    const isSelected = selectedWordId === matchedVocab.id;

    return (
      <span key={`${matchedVocab.id}-${idx}`}>
        {prefix}
        <button
          type="button"
          onClick={() => onSelectWord(matchedVocab)}
          title={`Xem nghĩa từ "${matchedVocab.word}"`}
          className={`inline rounded px-1 py-0.5 font-medium underline decoration-brand-500 decoration-dashed underline-offset-4 transition-colors ${
            isSelected
              ? 'bg-brand-600 text-white decoration-white'
              : 'bg-brand-50/70 text-slate-900 hover:bg-brand-100'
          }`}
        >
          {coreWord}
        </button>
        {suffix}
      </span>
    );
  });
}

function isReadingQuestionCorrect(exercise: Exercise, userAnswer: unknown): boolean {
  if (exercise.type === 'multiple-choice') {
    return typeof userAnswer === 'number' && userAnswer === exercise.correctOptionIndex;
  }
  if (exercise.type === 'true-false') {
    return typeof userAnswer === 'boolean' && userAnswer === exercise.correctAnswer;
  }
  if (exercise.type === 'fill-blank' || exercise.type === 'short-answer') {
    return (
      typeof userAnswer === 'string' &&
      isAcceptedTextAnswer(userAnswer, exercise.acceptedAnswers)
    );
  }
  return false;
}

/**
 * Trang Chi tiết bài đọc (/reading/:slug):
 * - Bố cục Split-view 2 cột trên Desktop (Cột trái cố định bài đọc + tra từ highlight tại chỗ; Cột phải làm câu hỏi đọc hiểu).
 * - Chấm điểm sau khi nộp bài và mở giải thích tiếng Việt chi tiết cho từng câu.
 */
export function ReadingDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { progress, toggleBookmarkWord } = useProgress();
  const { isSupported, speakingText, speak, stop } = useSpeech();

  const passage = slug ? getReadingBySlug(slug) : undefined;
  const [selectedWord, setSelectedWord] = useState<VocabularyWord | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [submitted, setSubmitted] = useState(false);

  const keyWords = useMemo(
    () => (passage ? getVocabularyByIds(passage.vocabularyIds) : []),
    [passage],
  );

  const questions = useMemo(
    () => (passage ? getExercisesByIds(passage.questionIds) : []),
    [passage],
  );

  if (!passage) {
    return <NotFound />;
  }

  const fullAudioText = passage.paragraphs.join(' ');
  const isReadingAloud = speakingText === fullAudioText;

  const answeredCount = questions.filter((q) => {
    const val = answers[q.id];
    if (typeof val === 'string') {
      return val.trim().length > 0;
    }
    return val !== undefined;
  }).length;

  const correctCount = submitted
    ? questions.filter((q) => isReadingQuestionCorrect(q, answers[q.id])).length
    : 0;

  const handleSubmitQuestions = (event: FormEvent) => {
    event.preventDefault();
    if (questions.length === 0) {
      return;
    }
    for (const q of questions) {
      const ok = isReadingQuestionCorrect(q, answers[q.id]);
      recordExerciseOutcome(q.id, ok);
    }
    setSubmitted(true);
  };

  const handleRetry = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: '/' },
          { label: 'Luyện Đọc hiểu', to: '/reading' },
          { label: passage.title },
        ]}
      />

      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <LevelBadge levelId={passage.levelId} size="md" />
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              {TOPIC_LABELS[passage.topic] ?? passage.topic}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {passage.estimatedMinutes} phút đọc
            </span>
          </div>

          {isSupported && (
            <button
              type="button"
              onClick={() => (isReadingAloud ? stop() : speak(fullAudioText))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              {isReadingAloud ? (
                <>
                  <Square className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
                  <span>Dừng đọc</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
                  <span>Nghe toàn bài đọc</span>
                </>
              )}
            </button>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">
          {passage.title}
        </h1>
        <p className="mt-1 text-sm text-slate-600">{passage.summary}</p>
      </header>

      {/* Split-view 2 cột trên Desktop */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Cột trái: Văn bản bài đọc + Hộp giải nghĩa từ highlight */}
        <div className="space-y-4 lg:sticky lg:top-20 lg:col-span-7">
          <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Văn bản bài đọc
              </h2>
              <span className="text-xs text-brand-700">
                Nhấn vào các từ gạch chân để xem nhanh nghĩa &amp; IPA
              </span>
            </div>

            <div className="space-y-4 text-base leading-8 text-slate-800">
              {passage.paragraphs.map((paragraph) => (
                <p key={paragraph}>
                  {renderHighlightedParagraph(
                    paragraph,
                    keyWords,
                    selectedWord?.id ?? null,
                    (word) => setSelectedWord(word),
                  )}
                </p>
              ))}
            </div>
          </article>

          {/* Hộp tra nhanh từ vựng đang chọn */}
          {selectedWord && (
            <div
              role="region"
              aria-label={`Giải nghĩa từ ${selectedWord.word}`}
              className="rounded-2xl border-2 border-brand-300 bg-brand-50/60 p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">
                      {selectedWord.word}
                    </h3>
                    <span className="text-sm text-slate-500">{selectedWord.ipa}</span>
                    <span className="rounded bg-white px-2 py-0.5 text-xs font-medium text-slate-600 border border-slate-200">
                      {POS_LABELS[selectedWord.partOfSpeech]}
                    </span>
                  </div>
                  <p className="mt-1 font-bold text-brand-800">{selectedWord.meaning}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  {isSupported && (
                    <button
                      type="button"
                      onClick={() => speak(selectedWord.word, selectedWord.audioUrl)}
                      aria-label={`Nghe phát âm ${selectedWord.word}`}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:text-brand-700"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleBookmarkWord(selectedWord.id)}
                    aria-label="Đánh dấu từ vựng này"
                    className={`rounded-lg border p-1.5 ${
                      progress.bookmarkedWords.includes(selectedWord.id)
                        ? 'border-amber-300 bg-amber-50 text-amber-700'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {progress.bookmarkedWords.includes(selectedWord.id) ? (
                      <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Bookmark className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedWord(null)}
                    aria-label="Đóng hộp tra từ"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-slate-700"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <p className="mt-2.5 text-xs text-slate-700 sm:text-sm">
                <strong>Ví dụ:</strong> “{selectedWord.example}” —{' '}
                <span className="text-slate-600">{selectedWord.exampleMeaning}</span>
              </p>
            </div>
          )}

          {/* Danh sách chip từ vựng trọng tâm của bài */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">
              Từ vựng trọng tâm trong bài ({keyWords.length})
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {keyWords.map((word) => {
                const active = selectedWord?.id === word.id;
                return (
                  <button
                    key={word.id}
                    type="button"
                    onClick={() => setSelectedWord(word)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-brand-600 bg-brand-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-300 hover:bg-white'
                    }`}
                  >
                    {word.word}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Cột phải: Câu hỏi đọc hiểu */}
        <form
          onSubmit={handleSubmitQuestions}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Câu hỏi đọc hiểu</h2>
              <p className="text-xs text-slate-500">
                Đã trả lời {answeredCount}/{questions.length} câu
              </p>
            </div>
            {submitted && (
              <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">
                Đạt {correctCount}/{questions.length}
              </span>
            )}
          </div>

          <div className="space-y-5">
            {questions.map((question, idx) => {
              const userVal = answers[question.id];
              const isRight = submitted && isReadingQuestionCorrect(question, userVal);

              return (
                <div
                  key={question.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                >
                  <p className="text-sm font-semibold text-slate-900">
                    <span className="mr-1 text-brand-700">Câu {idx + 1}:</span>
                    {question.prompt}
                  </p>

                  {question.type === 'multiple-choice' && (
                    <div className="mt-3 space-y-2">
                      {question.options.map((opt, optIdx) => {
                        const chosen = userVal === optIdx;
                        const isAnswer = optIdx === question.correctOptionIndex;

                        let cls = 'border-slate-200 bg-white text-slate-800';
                        if (!submitted && chosen) {
                          cls = 'border-brand-600 bg-brand-50 text-brand-900';
                        } else if (submitted && isAnswer) {
                          cls = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                        } else if (submitted && chosen && !isAnswer) {
                          cls = 'border-red-400 bg-red-50 text-red-950';
                        }

                        return (
                          <label
                            key={`${question.id}-${optIdx}`}
                            className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs sm:text-sm ${cls}`}
                          >
                            <input
                              type="radio"
                              name={question.id}
                              checked={chosen}
                              disabled={submitted}
                              onChange={() =>
                                setAnswers((prev) => ({ ...prev, [question.id]: optIdx }))
                              }
                              className="h-4 w-4 accent-brand-600"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {question.type === 'true-false' && (
                    <div className="mt-3 space-y-2.5">
                      <p className="rounded-lg bg-white px-3 py-2 text-xs font-medium text-slate-800 border border-slate-200 sm:text-sm">
                        “{question.statement}”
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { val: true, label: 'Đúng (True)' },
                          { val: false, label: 'Sai (False)' },
                        ].map((item) => {
                          const chosen = userVal === item.val;
                          return (
                            <button
                              key={String(item.val)}
                              type="button"
                              disabled={submitted}
                              onClick={() =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [question.id]: item.val,
                                }))
                              }
                              className={`rounded-xl border py-2 text-xs font-semibold sm:text-sm ${
                                chosen
                                  ? 'border-brand-600 bg-brand-50 text-brand-800'
                                  : 'border-slate-200 bg-white text-slate-700'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {(question.type === 'fill-blank' ||
                    question.type === 'short-answer') && (
                    <div className="mt-3 space-y-2">
                      {question.type === 'fill-blank' && (
                        <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 sm:text-sm">
                          {question.sentenceTemplate}
                        </p>
                      )}
                      <input
                        type="text"
                        disabled={submitted}
                        value={typeof userVal === 'string' ? userVal : ''}
                        onChange={(e) =>
                          setAnswers((prev) => ({
                            ...prev,
                            [question.id]: e.target.value,
                          }))
                        }
                        placeholder="Nhập đáp án từ bài đọc..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 disabled:bg-slate-100"
                      />
                    </div>
                  )}

                  {submitted && (
                    <div
                      className={`mt-3 rounded-xl border p-3 text-xs leading-relaxed ${
                        isRight
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                          : 'border-red-200 bg-red-50 text-red-950'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 font-bold">
                        {isRight ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                            <span>Chính xác</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4 text-red-700" />
                            <span>Chưa đúng</span>
                          </>
                        )}
                      </div>
                      {!isRight &&
                        (question.type === 'fill-blank' ||
                          question.type === 'short-answer') && (
                          <p className="mt-1 font-semibold">
                            Đáp án đúng: {question.acceptedAnswers.join(' / ')}
                          </p>
                        )}
                      <p className="mt-1">
                        <strong>Giải thích:</strong> {question.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-100 pt-3">
            {!submitted ? (
              <button
                type="submit"
                disabled={answeredCount === 0}
                className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Nộp bài &amp; Xem giải thích
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Làm lại bộ câu hỏi</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

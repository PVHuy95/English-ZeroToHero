import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  RotateCw,
  Shuffle,
  Undo2,
  Volume2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { VocabularyWord } from '../../types/content';
import { shuffleArray } from '../../utils/shuffle';
import { LevelBadge } from '../common/LevelBadge';
import { POS_LABELS, TOPIC_LABELS } from './VocabularyCard';

interface FlashcardDeckProps {
  words: VocabularyWord[];
  bookmarkedWordIds: string[];
  isSpeechSupported: boolean;
  onSpeak: (text: string, audioUrl?: string) => void;
  onToggleBookmark: (wordId: string) => void;
}

/**
 * Bộ thẻ Flashcard lật mặt tương tác, hỗ trợ trộn ngẫu nhiên và điều khiển bằng bàn phím
 * (Phím Space để lật mặt, Mũi tên Trái/Phải để chuyển thẻ).
 */
export function FlashcardDeck({
  words,
  bookmarkedWordIds,
  isSpeechSupported,
  onSpeak,
  onToggleBookmark,
}: FlashcardDeckProps) {
  const [deck, setDeck] = useState<VocabularyWord[]>(words);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);

  useEffect(() => {
    setDeck(words);
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsShuffled(false);
  }, [words]);

  useEffect(() => {
    if (deck.length === 0) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (event.code === 'ArrowRight') {
        event.preventDefault();
        setIsFlipped(false);
        setCurrentIndex((prev) => (prev + 1) % deck.length);
      } else if (event.code === 'ArrowLeft') {
        event.preventDefault();
        setIsFlipped(false);
        setCurrentIndex((prev) => (prev - 1 + deck.length) % deck.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [deck.length]);

  if (deck.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <p className="font-semibold text-slate-800">Không có từ vựng nào để tạo Flashcard</p>
        <p className="mt-1 text-sm text-slate-500">
          Hãy mở rộng bộ lọc phía trên hoặc đánh dấu thêm từ mới.
        </p>
      </div>
    );
  }

  const currentWord = deck[currentIndex] ?? deck[0];
  const isBookmarked = bookmarkedWordIds.includes(currentWord.id);
  const canPlayWord = isSpeechSupported || Boolean(currentWord.audioUrl);

  const handleShuffle = () => {
    setDeck(shuffleArray(words));
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsShuffled(true);
  };

  const handleResetOrder = () => {
    setDeck(words);
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsShuffled(false);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Thanh điều khiển trên cùng */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span className="font-semibold text-slate-800">
          Thẻ {currentIndex + 1} / {deck.length}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Trộn ngẫu nhiên</span>
          </button>

          {isShuffled && (
            <button
              type="button"
              onClick={handleResetOrder}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Thứ tự gốc</span>
            </button>
          )}
        </div>
      </div>

      {/* Thẻ lật mặt chính */}
      <div
        className={`relative flex min-h-[300px] flex-col justify-between rounded-3xl border-2 p-6 shadow-sm transition-colors sm:p-8 ${
          isFlipped
            ? 'border-brand-300 bg-brand-50/40'
            : 'border-slate-200 bg-white'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <LevelBadge levelId={currentWord.levelId} size="md" />
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {POS_LABELS[currentWord.partOfSpeech]}
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs text-slate-500 border border-slate-200">
              {TOPIC_LABELS[currentWord.topic] ?? currentWord.topic}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {canPlayWord && (
              <button
                type="button"
                onClick={() => onSpeak(currentWord.word, currentWord.audioUrl)}
                aria-label={`Nghe phát âm từ ${currentWord.word}`}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:border-brand-300 hover:text-brand-700"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleBookmark(currentWord.id)}
              aria-label={
                isBookmarked
                  ? `Bỏ đánh dấu từ ${currentWord.word}`
                  : `Đánh dấu từ ${currentWord.word}`
              }
              className={`rounded-xl border p-2 transition-colors ${
                isBookmarked
                  ? 'border-amber-300 bg-amber-50 text-amber-700'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-amber-300'
              }`}
            >
              {isBookmarked ? (
                <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Bookmark className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Nội dung mặt trước / mặt sau */}
        <button
          type="button"
          onClick={() => setIsFlipped((prev) => !prev)}
          aria-label={isFlipped ? 'Lật lại mặt từ tiếng Anh' : 'Lật xem nghĩa tiếng Việt'}
          className="my-6 flex flex-1 flex-col items-center justify-center rounded-2xl p-4 text-center focus:outline-none"
        >
          {!isFlipped ? (
            <>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Mặt trước • Từ tiếng Anh
              </span>
              <h2 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">
                {currentWord.word}
              </h2>
              <p className="mt-2 text-base text-slate-500">{currentWord.ipa}</p>
            </>
          ) : (
            <>
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                Mặt sau • Nghĩa &amp; Ví dụ
              </span>
              <h2 className="mt-2 text-2xl font-bold text-brand-800 sm:text-3xl">
                {currentWord.meaning}
              </h2>
              <div className="mt-4 max-w-md rounded-2xl border border-brand-200 bg-white p-4 text-sm">
                <p className="font-semibold text-slate-900">“{currentWord.example}”</p>
                <p className="mt-1 text-slate-600">→ {currentWord.exampleMeaning}</p>
              </div>
            </>
          )}
        </button>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => setIsFlipped((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isFlipped ? 'Xem lại mặt trước' : 'Nhấn hoặc bấm phím Space để lật thẻ'}</span>
          </button>
        </div>
      </div>

      {/* Nút điều hướng Trước / Sau */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            setIsFlipped(false);
            setCurrentIndex((prev) => (prev - 1 + deck.length) % deck.length);
          }}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Thẻ trước (←)</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsFlipped(false);
            setCurrentIndex((prev) => (prev + 1) % deck.length);
          }}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
        >
          <span>Thẻ tiếp theo (→)</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

import { Bookmark, BookmarkCheck, Volume2 } from 'lucide-react';
import type { PartOfSpeech, VocabularyWord } from '../../types/content';
import { LevelBadge } from '../common/LevelBadge';

export const TOPIC_LABELS: Record<string, string> = {
  education: 'Học tập & Giáo dục',
  'daily-objects': 'Đồ vật hằng ngày',
  personality: 'Tính cách',
  food: 'Ẩm thực',
  'daily-life': 'Đời sống thường ngày',
  places: 'Địa điểm & Không gian',
  family: 'Gia đình & Quê hương',
  work: 'Công việc & Văn phòng',
  communication: 'Giao tiếp',
  travel: 'Du lịch & Trải nghiệm',
  plans: 'Kế hoạch & Dự định',
  'dictionary-saved': 'Đã lưu từ Từ điển Online',
};

export const POS_LABELS: Record<PartOfSpeech, string> = {
  noun: 'Danh từ (n)',
  verb: 'Động từ (v)',
  adjective: 'Tính từ (adj)',
  adverb: 'Trạng từ (adv)',
  pronoun: 'Đại từ (pron)',
  preposition: 'Giới từ (prep)',
  conjunction: 'Liên từ (conj)',
  phrase: 'Cụm từ',
};

interface VocabularyCardProps {
  word: VocabularyWord;
  isBookmarked: boolean;
  isSpeechSupported: boolean;
  isSpeaking: boolean;
  onSpeak: (text: string, audioUrl?: string) => void;
  onToggleBookmark: (wordId: string) => void;
}

/**
 * Thẻ hiển thị chi tiết một mục từ vựng với IPA, từ loại, chủ đề, câu ví dụ song ngữ, phát âm và đánh dấu ôn tập.
 */
export function VocabularyCard({
  word,
  isBookmarked,
  isSpeechSupported,
  isSpeaking,
  onSpeak,
  onToggleBookmark,
}: VocabularyCardProps) {
  const canPlayWord = isSpeechSupported || Boolean(word.audioUrl);

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-brand-300">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">{word.word}</h2>
              <span className="text-sm text-slate-500">{word.ipa}</span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <LevelBadge levelId={word.levelId} />
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                {POS_LABELS[word.partOfSpeech]}
              </span>
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                {TOPIC_LABELS[word.topic] ?? word.topic}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {canPlayWord && (
              <button
                type="button"
                onClick={() => onSpeak(word.word, word.audioUrl)}
                aria-label={`Nghe phát âm từ ${word.word}`}
                title="Nghe phát âm từ"
                className={`rounded-xl border p-2 transition-colors ${
                  isSpeaking
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300 hover:text-brand-700'
                }`}
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleBookmark(word.id)}
              aria-label={
                isBookmarked
                  ? `Bỏ đánh dấu từ ${word.word}`
                  : `Đánh dấu từ ${word.word} để ôn tập`
              }
              title={isBookmarked ? 'Đã đánh dấu ôn tập' : 'Đánh dấu cần ôn'}
              className={`rounded-xl border p-2 transition-colors ${
                isBookmarked
                  ? 'border-amber-300 bg-amber-50 text-amber-700'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-amber-300 hover:text-amber-700'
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

        <p className="mt-3 text-base font-bold text-brand-800">{word.meaning}</p>
      </div>

      <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs sm:text-sm">
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium text-slate-800">“{word.example}”</p>
          {isSpeechSupported && (
            <button
              type="button"
              onClick={() => onSpeak(word.example)}
              aria-label={`Nghe câu ví dụ của từ ${word.word}`}
              title="Nghe câu ví dụ"
              className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-white hover:text-brand-700"
            >
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <p className="mt-1 text-slate-600">→ {word.exampleMeaning}</p>
      </div>
    </article>
  );
}

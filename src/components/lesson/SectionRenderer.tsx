import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Eye,
  EyeOff,
  Info,
  Lightbulb,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import { useSpeech } from '../../hooks/useSpeech';
import { getExercisesByIds, getVocabularyByIds } from '../../services/contentService';
import type { LessonSection } from '../../types/content';
import { InlineExerciseCard } from './InlineExerciseCard';

interface SectionRendererProps {
  section: LessonSection;
  bookmarkedWordIds: string[];
  onToggleBookmarkWord: (wordId: string) => void;
  onSectionInteract?: (sectionId: string) => void;
  englishOnly?: boolean;
}

/**
 * Component trung tâm render toàn bộ 7 loại section của một bài học từ JSON:
 * theory, example, note, image, vocabulary, reading, exercise.
 */
export function SectionRenderer({
  section,
  bookmarkedWordIds,
  onToggleBookmarkWord,
  onSectionInteract,
  englishOnly = false,
}: SectionRendererProps) {
  const [showTranslation, setShowTranslation] = useState(false);
  const { isSupported: canSpeak, speak } = useSpeech();

  const notifyInteract = () => {
    onSectionInteract?.(section.id);
  };

  if (section.type === 'theory') {
    return (
      <section
        id={section.id}
        onClick={notifyInteract}
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-bold text-slate-900">{section.title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-700 sm:text-base">
          {section.content}
        </p>
        {section.bulletPoints && section.bulletPoints.length > 0 && (
          <ul className="mt-4 space-y-2.5">
            {section.bulletPoints.map((point) => (
              <li
                key={point}
                className="flex items-start gap-2.5 text-sm leading-relaxed text-slate-700"
              >
                <span
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600"
                  aria-hidden="true"
                />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }

  if (section.type === 'example') {
    return (
      <section
        id={section.id}
        onClick={notifyInteract}
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {section.title && (
          <h2 className="mb-4 text-lg font-bold text-slate-900">{section.title}</h2>
        )}
        <div className="space-y-3">
          {section.items.map((item) => (
            <div
              key={item.english}
              className="rounded-xl border border-slate-100 bg-slate-50 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold text-slate-900">{item.english}</p>
                {canSpeak && (
                  <button
                    type="button"
                    onClick={() => speak(item.english)}
                    aria-label={`Nghe câu ví dụ: ${item.english}`}
                    title="Nghe phát âm"
                    className="shrink-0 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:border-brand-300 hover:text-brand-700"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              {item.vietnamese && (
                <p className="mt-1 text-sm font-medium text-brand-800">
                  → {item.vietnamese}
                </p>
              )}
              {item.note && (
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  {englishOnly ? `Note: ${item.note}` : `Giải thích: ${item.note}`}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (section.type === 'note') {
    const variant = section.variant ?? 'tip';

    const variantStyles = {
      tip: {
        container: 'border-teal-200 bg-teal-50/70 text-teal-950',
        iconColor: 'text-teal-700',
        badge: englishOnly ? 'Key Tip' : 'Mẹo ghi nhớ',
        Icon: Lightbulb,
      },
      warning: {
        container: 'border-amber-200 bg-amber-50/80 text-amber-950',
        iconColor: 'text-amber-600',
        badge: englishOnly ? 'Common Pitfall' : 'Lưu ý tránh sai',
        Icon: AlertTriangle,
      },
      info: {
        container: 'border-sky-200 bg-sky-50/80 text-sky-950',
        iconColor: 'text-sky-700',
        badge: englishOnly ? 'Further Context' : 'Thông tin bổ sung',
        Icon: Info,
      },
    }[variant];

    const NoteIcon = variantStyles.Icon;

    return (
      <section
        id={section.id}
        onClick={notifyInteract}
        className={`scroll-mt-24 flex items-start gap-3.5 rounded-2xl border p-5 ${variantStyles.container}`}
      >
        <NoteIcon
          className={`mt-0.5 h-5 w-5 shrink-0 ${variantStyles.iconColor}`}
          aria-hidden="true"
        />
        <div className="space-y-1">
          <span className="inline-block text-xs font-bold uppercase tracking-wider opacity-75">
            {variantStyles.badge}
          </span>
          <h2 className="text-base font-bold">{section.title}</h2>
          <p className="text-sm leading-relaxed">{section.content}</p>
        </div>
      </section>
    );
  }

  if (section.type === 'image') {
    return (
      <section
        id={section.id}
        onClick={notifyInteract}
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        {section.title && (
          <h2 className="mb-4 text-lg font-bold text-slate-900">{section.title}</h2>
        )}
        <figure className="overflow-hidden rounded-xl border border-slate-100 bg-slate-50 p-3">
          <img
            src={section.imageUrl}
            alt={section.alt}
            loading="lazy"
            className="mx-auto max-h-72 w-full object-contain"
          />
          {section.caption && (
            <figcaption className="mt-3 text-center text-xs leading-relaxed text-slate-600">
              {section.caption}
            </figcaption>
          )}
        </figure>
      </section>
    );
  }

  if (section.type === 'vocabulary') {
    const words = getVocabularyByIds(section.wordIds);

    return (
      <section
        id={section.id}
        onClick={notifyInteract}
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900">
            {section.title ?? 'Từ vựng trọng tâm trong bài'}
          </h2>
          <span className="text-xs text-slate-500">
            Nhấn biểu tượng đánh dấu để đưa từ vào danh sách Ôn tập
          </span>
        </div>

        {words.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
            Danh sách từ vựng của mục này đang được cập nhật.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {words.map((word) => {
              const isBookmarked = bookmarkedWordIds.includes(word.id);
              return (
                <div
                  key={word.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-base font-bold text-slate-900">
                            {word.word}
                          </span>
                          <span className="text-xs text-slate-500">{word.ipa}</span>
                          <span className="rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-600 border border-slate-200">
                            {word.partOfSpeech}
                          </span>
                        </div>
                        <p className="mt-1 text-sm font-semibold text-brand-700">
                          {word.meaning}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {canSpeak && (
                          <button
                            type="button"
                            onClick={() => speak(word.word, word.audioUrl)}
                            aria-label={`Nghe phát âm từ ${word.word}`}
                            title="Nghe phát âm"
                            className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-brand-300 hover:text-brand-700"
                          >
                            <Volume2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onToggleBookmarkWord(word.id)}
                          aria-label={
                            isBookmarked
                              ? `Bỏ đánh dấu từ ${word.word}`
                              : `Đánh dấu từ ${word.word} để ôn tập`
                          }
                          title={isBookmarked ? 'Đã lưu ôn tập' : 'Đánh dấu cần ôn'}
                          className={`rounded-lg border p-1.5 transition-colors ${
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

                    <div className="mt-2.5 border-t border-slate-200/70 pt-2 text-xs">
                      <p className="font-medium text-slate-800">“{word.example}”</p>
                      <p className="mt-0.5 text-slate-600">→ {word.exampleMeaning}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  if (section.type === 'reading') {
    return (
      <section
        id={section.id}
        onClick={notifyInteract}
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">
              {section.title ?? 'Đoạn văn đọc hiểu ứng dụng'}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {canSpeak && (
              <button
                type="button"
                onClick={() => speak(section.passage)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{englishOnly ? 'Listen to Passage' : 'Nghe đoạn văn'}</span>
              </button>
            )}

            {section.translation && (
              <button
                type="button"
                onClick={() => setShowTranslation((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100"
              >
                {showTranslation ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ẩn bản dịch</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Xem bản dịch tiếng Việt</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm leading-7 text-slate-900 sm:text-base">
          {section.passage}
        </div>

        {showTranslation && section.translation && (
          <div className="mt-3 rounded-xl border border-brand-100 bg-brand-50/40 p-4 text-sm leading-relaxed text-slate-700">
            <strong className="font-semibold text-brand-900">Bản dịch tham khảo: </strong>
            {section.translation}
          </div>
        )}
      </section>
    );
  }

  if (section.type === 'exercise') {
    const sectionExercises = getExercisesByIds(section.exerciseIds);

    return (
      <section
        id={section.id}
        onClick={notifyInteract}
        className="scroll-mt-24 rounded-2xl border border-brand-200 bg-brand-50/40 p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {section.title ??
                (englishOnly ? 'Practice Exercises' : 'Bài tập vận dụng')}
            </h2>
            <p className="text-xs text-slate-600">
              {englishOnly
                ? 'Complete the tasks below and submit each answer to view detailed explanations.'
                : 'Hãy tự chọn hoặc điền đáp án rồi bấm Kiểm tra để xem lời giải tiếng Việt.'}
            </p>
          </div>
          <span className="rounded-full bg-brand-100 px-3 py-0.5 text-xs font-semibold text-brand-800">
            {sectionExercises.length} {englishOnly ? 'items' : 'câu hỏi'}
          </span>
        </div>

        {sectionExercises.length === 0 ? (
          <p className="rounded-xl bg-white p-4 text-sm text-slate-500">
            {englishOnly
              ? 'No exercises in this section yet.'
              : 'Chưa có bài tập nào trong mục này.'}
          </p>
        ) : (
          <div className="space-y-4">
            {sectionExercises.map((exercise, idx) => (
              <InlineExerciseCard
                key={exercise.id}
                exercise={exercise}
                index={idx}
                englishOnly={englishOnly}
              />
            ))}
          </div>
        )}
      </section>
    );
  }

  return null;
}

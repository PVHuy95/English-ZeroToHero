import {
  BookmarkCheck,
  BookmarkPlus,
  ExternalLink,
  Globe,
  Loader2,
  Search,
  Volume2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { useProgress } from '../../hooks/useProgress';
import { useSpeech } from '../../hooks/useSpeech';
import {
  type DictionaryLookupResult,
  fetchWordSuggestions,
  lookupOnlineDictionary,
} from '../../services/dictionaryApiService';
import type { PartOfSpeech, VocabularyWord } from '../../types/content';

function mapApiPosToInternal(pos: string): PartOfSpeech {
  const normalized = pos.toLowerCase();
  if (normalized.includes('noun')) return 'noun';
  if (normalized.includes('verb') && !normalized.includes('adverb')) return 'verb';
  if (normalized.includes('adjective')) return 'adjective';
  if (normalized.includes('adverb')) return 'adverb';
  if (normalized.includes('pronoun')) return 'pronoun';
  if (normalized.includes('preposition')) return 'preposition';
  if (normalized.includes('conjunction')) return 'conjunction';
  return 'phrase';
}

interface OnlineDictionaryPanelProps {
  compact?: boolean;
  initialQuery?: string;
}

/**
 * Khung tra cứu Từ điển Tiếng Anh Online thời gian thực (Free Dictionary API + Datamuse Autocomplete).
 * Hỗ trợ nghe audio người bản xứ, tra từ đồng nghĩa/trái nghĩa, bật/tắt gợi ý tiếng Việt và lưu vào sổ từ cá nhân.
 */
export function OnlineDictionaryPanel({
  compact = false,
  initialQuery = '',
}: OnlineDictionaryPanelProps) {
  const { progress, addCustomWord } = useProgress();
  const { isSupported, speak } = useSpeech();

  const [inputWord, setInputWord] = useState(initialQuery);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [englishOnlyMode, setEnglishOnlyMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<DictionaryLookupResult | null>(null);

  const lookupAbortRef = useRef<AbortController | null>(null);

  // Tự động lấy gợi ý từ qua Datamuse API khi người dùng gõ
  useEffect(() => {
    const trimmed = inputWord.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void fetchWordSuggestions(trimmed, controller.signal).then((items) => {
        setSuggestions(items);
      });
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [inputWord]);

  const executeLookup = async (wordToSearch: string) => {
    const cleaned = wordToSearch.trim();
    if (!cleaned) {
      return;
    }

    lookupAbortRef.current?.abort();
    const controller = new AbortController();
    lookupAbortRef.current = controller;

    setInputWord(cleaned);
    setSuggestions([]);
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const data = await lookupOnlineDictionary(cleaned, {
        includeVietnamese: !englishOnlyMode,
        signal: controller.signal,
      });
      setResult(data);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setResult(null);
      setErrorMessage(
        err instanceof Error ? err.message : 'Đã xảy ra lỗi khi tra từ điển.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void executeLookup(inputWord);
  };

  const isSavedInCustom = result
    ? progress.customWords.some(
        (item) => item.word.toLowerCase() === result.word.toLowerCase(),
      )
    : false;

  const handleSaveToVocabulary = () => {
    if (!result) {
      return;
    }

    const firstMeaning = result.meanings[0];
    const firstDef = firstMeaning?.definitions[0];

    const newVocabItem: VocabularyWord = {
      id: `custom-${result.word.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      word: result.word,
      meaning:
        result.vietnameseHint ||
        firstDef?.definition ||
        'Từ vựng lưu từ Từ điển Online',
      ipa: result.ipa || '/.../',
      partOfSpeech: mapApiPosToInternal(firstMeaning?.partOfSpeech ?? 'noun'),
      levelId: 'b1',
      topic: 'dictionary-saved',
      example:
        firstDef?.example ||
        `Look up the definition of "${result.word}" in context.`,
      exampleMeaning: firstDef?.definition || '',
      audioUrl: result.audioUrl,
    };

    addCustomWord(newVocabItem);
  };

  const quickStarterWords = [
    'resilient',
    'perspective',
    'sustainable',
    'collaborate',
    'articulate',
  ];

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${
          compact ? 'p-4' : 'p-5 sm:p-6'
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <span className="text-sm font-bold text-slate-900">
              Tra Từ Điển Tiếng Anh Trực Tuyến
            </span>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
            <input
              type="checkbox"
              checked={englishOnlyMode}
              onChange={(e) => setEnglishOnlyMode(e.target.checked)}
              className="h-3.5 w-3.5 accent-brand-600"
            />
            <span>Chế độ 100% English (Ẩn dịch Việt)</span>
          </label>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={inputWord}
              onChange={(e) => setInputWord(e.target.value)}
              placeholder="Nhập bất kỳ từ tiếng Anh nào (ví dụ: accomplish, ubiquitous...)"
              aria-label="Nhập từ tiếng Anh cần tra từ điển"
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || inputWord.trim().length === 0}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Đang tra...</span>
              </>
            ) : (
              <span>Tra cứu</span>
            )}
          </button>
        </div>

        {/* Gợi ý từ tự động từ Datamuse API */}
        {suggestions.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-400">Gợi ý nhanh:</span>
            {suggestions.map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => void executeLookup(sug)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
              >
                {sug}
              </button>
            ))}
          </div>
        )}

        {!result && !isLoading && !errorMessage && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span>Thử tra từ học thuật:</span>
            {quickStarterWords.map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => void executeLookup(word)}
                className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700"
              >
                {word}
              </button>
            ))}
          </div>
        )}
      </form>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          {errorMessage}
        </div>
      )}

      {/* Hiển thị kết quả tra cứu */}
      {result && (
        <article className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-2xl font-bold text-slate-900">{result.word}</h3>
                {result.ipa && (
                  <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 font-mono text-sm text-slate-700">
                    {result.ipa}
                  </span>
                )}
                {(isSupported || Boolean(result.audioUrl)) && (
                  <button
                    type="button"
                    onClick={() => speak(result.word, result.audioUrl)}
                    aria-label={`Nghe phát âm chuẩn từ ${result.word}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{result.audioUrl ? 'Audio Bản xứ' : 'Phát âm'}</span>
                  </button>
                )}
              </div>

              {!englishOnlyMode && result.vietnameseHint && (
                <p className="mt-2 text-base font-bold text-brand-700">
                  Nghĩa gợi ý: {result.vietnameseHint}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleSaveToVocabulary}
              disabled={isSavedInCustom}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                isSavedInCustom
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'bg-brand-600 text-white hover:bg-brand-700'
              }`}
            >
              {isSavedInCustom ? (
                <>
                  <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Đã lưu vào kho từ của tôi</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Lưu vào Flashcard &amp; Ôn tập</span>
                </>
              )}
            </button>
          </div>

          {/* Danh sách nghĩa theo từng từ loại */}
          <div className="space-y-5">
            {result.meanings.map((group) => (
              <div key={group.partOfSpeech} className="space-y-2.5">
                <span className="inline-block rounded-full bg-slate-900 px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-white">
                  {group.partOfSpeech}
                </span>

                <ol className="list-inside list-decimal space-y-3 text-sm text-slate-800">
                  {group.definitions.map((def, idx) => (
                    <li
                      key={`${group.partOfSpeech}-${idx}`}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 leading-relaxed"
                    >
                      <span className="font-medium text-slate-900">{def.definition}</span>
                      {def.example && (
                        <div className="mt-1.5 flex items-start justify-between gap-2 border-l-2 border-brand-400 pl-3 text-xs italic text-slate-600 sm:text-sm">
                          <span>“{def.example}”</span>
                          {isSupported && (
                            <button
                              type="button"
                              onClick={() => speak(def.example!)}
                              aria-label="Nghe câu ví dụ"
                              className="shrink-0 rounded p-1 text-slate-400 hover:bg-white hover:text-brand-700"
                            >
                              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  ))}
                </ol>

                {group.synonyms.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                    <span className="font-semibold text-slate-500">Synonyms:</span>
                    {group.synonyms.map((syn) => (
                      <button
                        key={syn}
                        type="button"
                        onClick={() => void executeLookup(syn)}
                        className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-800 hover:bg-emerald-100"
                      >
                        {syn}
                      </button>
                    ))}
                  </div>
                )}

                {group.antonyms.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-semibold text-slate-500">Antonyms:</span>
                    {group.antonyms.map((ant) => (
                      <button
                        key={ant}
                        type="button"
                        onClick={() => void executeLookup(ant)}
                        className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-medium text-amber-900 hover:bg-amber-100"
                      >
                        {ant}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {result.sourceUrl && (
            <div className="border-t border-slate-100 pt-3 text-right">
              <a
                href={result.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-brand-700 hover:underline"
              >
                <span>Nguồn Wiktionary</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          )}
        </article>
      )}
    </div>
  );
}

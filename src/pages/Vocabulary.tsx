import { Bookmark, Globe, HelpCircle, Layers, List, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { FlashcardDeck } from '../components/vocabulary/FlashcardDeck';
import { OnlineDictionaryPanel } from '../components/vocabulary/OnlineDictionaryPanel';
import {
  POS_LABELS,
  TOPIC_LABELS,
  VocabularyCard,
} from '../components/vocabulary/VocabularyCard';
import { VocabularyQuiz } from '../components/vocabulary/VocabularyQuiz';
import { useProgress } from '../hooks/useProgress';
import { useSpeech } from '../hooks/useSpeech';
import { getAllVocabulary, getLevels } from '../services/contentService';
import type { LevelId, PartOfSpeech } from '../types/content';

type VocabTab = 'list' | 'dictionary' | 'flashcard' | 'quiz';

/**
 * Trang Từ vựng (/vocabulary): Tìm kiếm song ngữ, lọc theo cấp độ/chủ đề/từ loại/đánh dấu,
 * học bằng Flashcard lật mặt và tự kiểm tra với Quiz từ vựng.
 */
export function Vocabulary() {
  const { progress, toggleBookmarkWord } = useProgress();
  const { isSupported, speakingText, speak } = useSpeech();
  const staticWords = getAllVocabulary();
  const allWords = useMemo(
    () => [...progress.customWords, ...staticWords],
    [progress.customWords, staticWords],
  );
  const levels = getLevels();

  const [activeTab, setActiveTab] = useState<VocabTab>('list');
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<LevelId | 'all'>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [posFilter, setPosFilter] = useState<PartOfSpeech | 'all'>('all');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const availableTopics = useMemo(() => {
    return Array.from(new Set(allWords.map((word) => word.topic))).sort();
  }, [allWords]);

  const availablePos = useMemo(() => {
    return Array.from(new Set(allWords.map((word) => word.partOfSpeech)));
  }, [allWords]);

  const filteredWords = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return allWords.filter((item) => {
      if (levelFilter !== 'all' && item.levelId !== levelFilter) {
        return false;
      }
      if (topicFilter !== 'all' && item.topic !== topicFilter) {
        return false;
      }
      if (posFilter !== 'all' && item.partOfSpeech !== posFilter) {
        return false;
      }
      if (bookmarkedOnly && !progress.bookmarkedWords.includes(item.id)) {
        return false;
      }
      if (!normalized) {
        return true;
      }

      return (
        item.word.toLowerCase().includes(normalized) ||
        item.meaning.toLowerCase().includes(normalized) ||
        item.example.toLowerCase().includes(normalized)
      );
    });
  }, [
    allWords,
    bookmarkedOnly,
    levelFilter,
    posFilter,
    progress.bookmarkedWords,
    query,
    topicFilter,
  ]);

  const resetFilters = () => {
    setQuery('');
    setLevelFilter('all');
    setTopicFilter('all');
    setPosFilter('all');
    setBookmarkedOnly(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Từ vựng' }]} />
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Kho Từ vựng &amp; Flashcard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tra cứu {allWords.length} từ vựng cốt lõi kèm IPA, ví dụ song ngữ, lật thẻ ghi
            nhớ và làm Quiz nhanh.
          </p>
        </div>

        {/* 3 chế độ học */}
        <div
          role="tablist"
          aria-label="Chế độ học từ vựng"
          className="flex flex-wrap gap-1 self-start rounded-2xl border border-slate-200 bg-white p-1 shadow-sm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'list'}
            onClick={() => setActiveTab('list')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === 'list'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
            <span>Danh sách ({filteredWords.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dictionary'}
            onClick={() => setActiveTab('dictionary')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === 'dictionary'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            <span>Từ điển Online</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'flashcard'}
            onClick={() => setActiveTab('flashcard')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === 'flashcard'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>Flashcard</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'quiz'}
            onClick={() => setActiveTab('quiz')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              activeTab === 'quiz'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            <span>Quiz từ vựng</span>
          </button>
        </div>
      </div>

      {!isSupported && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          Trình duyệt hiện tại chưa hỗ trợ đọc giọng nói tự động nên nút nghe sẽ được ẩn
          ở những từ chưa có sẵn file âm thanh.
        </div>
      )}

      {/* Khung Tìm kiếm & Lọc kho từ (ẩn khi đang ở tab Từ điển Online riêng) */}
      {activeTab === 'dictionary' ? (
        <OnlineDictionaryPanel />
      ) : (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="vocab-search"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Tìm theo từ hoặc nghĩa tiếng Việt
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="vocab-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="schedule, lịch trình, thư viện..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="vocab-level"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Cấp độ CEFR
            </label>
            <select
              id="vocab-level"
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as LevelId | 'all')}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500"
            >
              <option value="all">Tất cả cấp độ</option>
              {levels.map((lvl) => (
                <option key={lvl.id} value={lvl.id}>
                  {lvl.code} — {lvl.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="vocab-topic"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Chủ đề
            </label>
            <select
              id="vocab-topic"
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500"
            >
              <option value="all">Tất cả chủ đề</option>
              {availableTopics.map((topic) => (
                <option key={topic} value={topic}>
                  {TOPIC_LABELS[topic] ?? topic}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="vocab-pos"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Từ loại
            </label>
            <select
              id="vocab-pos"
              value={posFilter}
              onChange={(e) => setPosFilter(e.target.value as PartOfSpeech | 'all')}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500"
            >
              <option value="all">Tất cả từ loại</option>
              {availablePos.map((pos) => (
                <option key={pos} value={pos}>
                  {POS_LABELS[pos]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setBookmarkedOnly((prev) => !prev)}
            aria-pressed={bookmarkedOnly}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
              bookmarkedOnly
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Chỉ xem từ đã đánh dấu ({progress.bookmarkedWords.length})</span>
          </button>

          {(query ||
            levelFilter !== 'all' ||
            topicFilter !== 'all' ||
            posFilter !== 'all' ||
            bookmarkedOnly) && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              Đặt lại bộ lọc
            </button>
          )}
        </div>
      </div>
      )}

      {/* Nội dung theo Tab */}
      {activeTab === 'list' &&
        (filteredWords.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="font-semibold text-slate-800">Không tìm thấy từ vựng phù hợp</p>
            <p className="mt-1 text-sm text-slate-500">
              Hãy thử đổi từ khóa hoặc tắt lọc chỉ xem từ đã đánh dấu.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-xl bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100"
            >
              Xem toàn bộ từ vựng
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filteredWords.map((item) => (
              <VocabularyCard
                key={item.id}
                word={item}
                isBookmarked={progress.bookmarkedWords.includes(item.id)}
                isSpeechSupported={isSupported}
                isSpeaking={speakingText === item.word}
                onSpeak={speak}
                onToggleBookmark={toggleBookmarkWord}
              />
            ))}
          </div>
        ))}

      {activeTab === 'flashcard' && (
        <FlashcardDeck
          words={filteredWords}
          bookmarkedWordIds={progress.bookmarkedWords}
          isSpeechSupported={isSupported}
          onSpeak={speak}
          onToggleBookmark={toggleBookmarkWord}
        />
      )}

      {activeTab === 'quiz' && (
        <VocabularyQuiz
          filteredWords={filteredWords}
          allWords={allWords}
          bookmarkedWordIds={progress.bookmarkedWords}
          isSpeechSupported={isSupported}
          onSpeak={speak}
          onToggleBookmark={toggleBookmarkWord}
        />
      )}
    </div>
  );
}

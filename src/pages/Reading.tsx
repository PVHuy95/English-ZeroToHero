import { ArrowRight, BookOpen, Clock, HelpCircle, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { TOPIC_LABELS } from '../components/vocabulary/VocabularyCard';
import { getAllReadingPassages, getLevels } from '../services/contentService';
import type { LevelId } from '../types/content';

/**
 * Trang Danh sách bài Đọc hiểu (/reading): Lọc bài đọc theo cấp độ CEFR, chủ đề và từ khóa.
 */
export function Reading() {
  const passages = getAllReadingPassages();
  const levels = getLevels().filter((lvl) => lvl.isMvpAvailable);

  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<LevelId | 'all'>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');

  const topics = useMemo(
    () => Array.from(new Set(passages.map((item) => item.topic))),
    [passages],
  );

  const filteredPassages = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return passages.filter((item) => {
      if (levelFilter !== 'all' && item.levelId !== levelFilter) {
        return false;
      }
      if (topicFilter !== 'all' && item.topic !== topicFilter) {
        return false;
      }
      if (!normalized) {
        return true;
      }

      return (
        item.title.toLowerCase().includes(normalized) ||
        item.summary.toLowerCase().includes(normalized)
      );
    });
  }, [levelFilter, passages, query, topicFilter]);

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Luyện Đọc hiểu' }]} />
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Luyện Đọc hiểu tiếng Anh
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {passages.length} bài đọc theo cấp độ từ ngắn đến dài, hỗ trợ bấm vào từ mới để xem
          nghĩa ngay tại chỗ và trả lời câu hỏi đọc hiểu có giải thích.
        </p>
      </div>

      {/* Bộ lọc */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div>
          <label
            htmlFor="reading-search"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Tìm kiếm bài đọc
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="reading-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="email, library, train..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="reading-level"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Cấp độ CEFR
          </label>
          <select
            id="reading-level"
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
            htmlFor="reading-topic"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Chủ đề bài đọc
          </label>
          <select
            id="reading-topic"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500"
          >
            <option value="all">Tất cả chủ đề</option>
            {topics.map((topic) => (
              <option key={topic} value={topic}>
                {TOPIC_LABELS[topic] ?? topic}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredPassages.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="font-semibold text-slate-800">Không tìm thấy bài đọc phù hợp</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setLevelFilter('all');
              setTopicFilter('all');
            }}
            className="mt-3 rounded-xl bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredPassages.map((passage) => (
            <article
              key={passage.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-brand-300 hover:shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <LevelBadge levelId={passage.levelId} />
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                      {TOPIC_LABELS[passage.topic] ?? passage.topic}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {passage.estimatedMinutes} phút đọc
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-brand-700">
                  <Link to={`/reading/${passage.slug}`}>{passage.title}</Link>
                </h2>

                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {passage.summary}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {passage.vocabularyIds.length} từ mới
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {passage.questionIds.length} câu hỏi
                  </span>
                </div>

                <Link
                  to={`/reading/${passage.slug}`}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
                >
                  <span>Đọc bài</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

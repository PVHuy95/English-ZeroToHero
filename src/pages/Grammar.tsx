import { ArrowRight, BookMarked, Grid3X3, Search, Table2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { getAllGrammarTopics, getLevels } from '../services/contentService';
import type { LevelId } from '../types/content';
import { isEnglishImmersionLevel } from '../utils/immersion';

export const GRAMMAR_CATEGORY_LABELS: Record<string, string> = {
  'parts-of-speech': 'Từ loại cơ bản',
  'pronouns-verbs': 'Đại từ & Động từ To Be',
  articles: 'Mạo từ (a / an / the)',
  tenses: 'Hệ thống 12 Thì Tiếng Anh',
  'prepositions-conjunctions': 'Giới từ chỉ thời gian & nơi chốn',
  'modals-conjunctions': 'Động từ khuyết thiếu & Liên từ',
  'advanced-structures': 'Cấu trúc nâng cao (Passive, Conditionals, Inversion)',
};

interface TenseCell {
  name: string;
  formula: string;
  slug: string;
  levelId: LevelId;
}

const TWELVE_TENSES_MATRIX: Array<{
  timeLabel: string;
  cells: [TenseCell, TenseCell, TenseCell, TenseCell];
}> = [
  {
    timeLabel: 'PRESENT (Hiện tại)',
    cells: [
      {
        name: 'Present Simple',
        formula: 'S + V(s/es)',
        slug: 'thi-hien-tai-don',
        levelId: 'a1',
      },
      {
        name: 'Present Continuous',
        formula: 'S + am/is/are + V-ing',
        slug: 'thi-hien-tai-tiep-dien',
        levelId: 'a1',
      },
      {
        name: 'Present Perfect',
        formula: 'S + have/has + V3',
        slug: 'present-perfect-tense',
        levelId: 'b1',
      },
      {
        name: 'Present Perfect Cont.',
        formula: 'S + have/has + been + V-ing',
        slug: 'present-perfect-continuous-tense',
        levelId: 'b1',
      },
    ],
  },
  {
    timeLabel: 'PAST (Quá khứ)',
    cells: [
      {
        name: 'Past Simple',
        formula: 'S + V-ed / V2',
        slug: 'thi-qua-khu-don',
        levelId: 'a2',
      },
      {
        name: 'Past Continuous',
        formula: 'S + was/were + V-ing',
        slug: 'thi-qua-khu-tiep-dien',
        levelId: 'a2',
      },
      {
        name: 'Past Perfect',
        formula: 'S + had + V3',
        slug: 'past-perfect-tense',
        levelId: 'b1',
      },
      {
        name: 'Past Perfect Cont.',
        formula: 'S + had + been + V-ing',
        slug: 'past-perfect-continuous-tense',
        levelId: 'b2',
      },
    ],
  },
  {
    timeLabel: 'FUTURE (Tương lai)',
    cells: [
      {
        name: 'Future Simple / Going to',
        formula: 'S + will + V / be going to + V',
        slug: 'dien-dat-tuong-lai-be-going-to-va-will',
        levelId: 'a2',
      },
      {
        name: 'Future Continuous',
        formula: 'S + will + be + V-ing',
        slug: 'future-continuous-tense',
        levelId: 'b1',
      },
      {
        name: 'Future Perfect',
        formula: 'S + will + have + V3',
        slug: 'future-perfect-tense',
        levelId: 'b2',
      },
      {
        name: 'Future Perfect Cont.',
        formula: 'S + will + have + been + V-ing',
        slug: 'future-perfect-continuous-tense',
        levelId: 'c1',
      },
    ],
  },
];

/**
 * Trang Danh sách Ngữ pháp (/grammar): Tích hợp Bảng tổng hợp 12 Thì, lối tắt Động từ bất quy tắc,
 * và nhãn 100% English cho các chủ điểm từ B1 → C1.
 */
export function Grammar() {
  const topics = getAllGrammarTopics();
  const levels = getLevels();

  const [showMatrix, setShowMatrix] = useState(true);
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<LevelId | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const categories = useMemo(
    () => Array.from(new Set(topics.map((topic) => topic.category))),
    [topics],
  );

  const filteredTopics = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return topics.filter((topic) => {
      if (levelFilter !== 'all' && topic.levelId !== levelFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && topic.category !== categoryFilter) {
        return false;
      }
      if (!normalized) {
        return true;
      }

      return (
        topic.title.toLowerCase().includes(normalized) ||
        topic.summary.toLowerCase().includes(normalized) ||
        (topic.formula?.toLowerCase().includes(normalized) ?? false)
      );
    });
  }, [categoryFilter, levelFilter, query, topics]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Ngữ pháp' }]} />
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Hệ thống 12 Thì &amp; Chủ điểm Ngữ pháp (Pre-A1 → C1)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Cấp độ sơ cấp giải thích bằng tiếng Việt; từ cấp độ <strong>B1 – C1</strong> sử
            dụng <strong>100% English</strong> để rèn tư duy học thuật trực tiếp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMatrix((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <Grid3X3 className="h-4 w-4 text-brand-600" aria-hidden="true" />
            <span>{showMatrix ? 'Ẩn Bảng 12 Thì' : 'Hiện Bảng 12 Thì'}</span>
          </button>

          <Link
            to="/irregular-verbs"
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700"
          >
            <Table2 className="h-4 w-4" aria-hidden="true" />
            <span>Bảng 75 Động từ bất quy tắc</span>
          </Link>
        </div>
      </div>

      {/* Bảng Ma trận tổng hợp đủ 12 Thì */}
      {showMatrix && (
        <section
          aria-label="Bảng tổng hợp 12 thì tiếng Anh"
          className="overflow-hidden rounded-3xl border border-brand-200 bg-white shadow-sm"
        >
          <div className="border-b border-slate-100 bg-brand-50/60 px-5 py-3.5">
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Sơ đồ Ma trận trọn bộ 12 Thì Tiếng Anh (Nhấn vào từng ô để học chi tiết)
            </h2>
          </div>

          <div className="overflow-x-auto p-4">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3 font-bold uppercase">Thời gian \ Thể</th>
                  <th className="px-2 py-2 font-bold uppercase">1. Simple (Đơn)</th>
                  <th className="px-2 py-2 font-bold uppercase">
                    2. Continuous (Tiếp diễn)
                  </th>
                  <th className="px-2 py-2 font-bold uppercase">
                    3. Perfect (Hoàn thành)
                  </th>
                  <th className="px-2 py-2 font-bold uppercase">
                    4. Perfect Continuous
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {TWELVE_TENSES_MATRIX.map((row) => (
                  <tr key={row.timeLabel}>
                    <td className="py-3 pr-3 font-bold text-slate-800">
                      {row.timeLabel}
                    </td>
                    {row.cells.map((cell) => (
                      <td key={cell.slug} className="p-1.5">
                        <Link
                          to={`/grammar/${cell.slug}`}
                          className="block rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 transition-all hover:border-brand-400 hover:bg-brand-50/50"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-slate-900">{cell.name}</span>
                            <LevelBadge levelId={cell.levelId} />
                          </div>
                          <p className="mt-1 font-mono text-[11px] text-brand-800">
                            {cell.formula}
                          </p>
                        </Link>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Bộ lọc */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div>
          <label
            htmlFor="grammar-search"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Tìm chủ điểm hoặc công thức
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="grammar-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Present Perfect, had + V3, inversion..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="grammar-level"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Cấp độ CEFR
          </label>
          <select
            id="grammar-level"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as LevelId | 'all')}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500"
          >
            <option value="all">Tất cả cấp độ (Pre-A1 → C1)</option>
            {levels.map((lvl) => (
              <option key={lvl.id} value={lvl.id}>
                {lvl.code} — {lvl.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="grammar-category"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Nhóm kiến thức
          </label>
          <select
            id="grammar-category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500"
          >
            <option value="all">Tất cả nhóm ngữ pháp</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {GRAMMAR_CATEGORY_LABELS[cat] ?? cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredTopics.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="font-semibold text-slate-800">Không tìm thấy chủ điểm ngữ pháp</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setLevelFilter('all');
              setCategoryFilter('all');
            }}
            className="mt-3 rounded-xl bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-100"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredTopics.map((topic) => {
            const englishOnly = isEnglishImmersionLevel(topic.levelId);
            return (
              <article
                key={topic.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-brand-300 hover:shadow-md"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <LevelBadge levelId={topic.levelId} />
                      {englishOnly && (
                        <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
                          100% English
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
                      {topic.exerciseIds.length} {englishOnly ? 'exercises' : 'bài tập'}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-brand-700">
                    <Link to={`/grammar/${topic.slug}`}>{topic.title}</Link>
                  </h2>

                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {topic.summary}
                  </p>

                  {topic.formula && (
                    <p className="mt-3 truncate rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">
                      {topic.formula}
                    </p>
                  )}
                </div>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <Link
                    to={`/grammar/${topic.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
                  >
                    <span>
                      {englishOnly
                        ? 'Study Grammar & Practice'
                        : 'Học lý thuyết & làm bài tập'}
                    </span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

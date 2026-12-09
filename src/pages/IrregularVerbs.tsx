import {
  CheckCircle2,
  Keyboard,
  RefreshCw,
  Search,
  Table2,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { useSpeech } from '../hooks/useSpeech';
import { getAllIrregularVerbs, getLevels } from '../services/contentService';
import type {
  IrregularVerbGroup,
  IrregularVerbItem,
  LevelId,
} from '../types/content';
import { isAcceptedTextAnswer } from '../utils/normalizeAnswer';
import { shuffleArray } from '../utils/shuffle';

const GROUP_LABELS: Record<
  IrregularVerbGroup,
  { title: string; badgeClass: string; tip: string }
> = {
  aaa: {
    title: 'Nhóm A–A–A (3 cột giống nhau)',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
    tip: 'Cả 3 cột V1, V2, V3 viết giống hệt nhau (cut - cut - cut, put - put - put).',
  },
  abb: {
    title: 'Nhóm A–B–B (V2 giống V3)',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    tip: 'Chỉ cần nhớ 1 lần dạng quá khứ dùng chung cho cả V2 và V3 (buy - bought - bought).',
  },
  iau: {
    title: 'Nhóm Nguyên âm i – a – u',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    tip: 'Đổi nguyên âm ở giữa từ theo nhịp i → a → u (begin - began - begun, drink - drank - drunk).',
  },
  en: {
    title: 'Nhóm V3 đuôi -en / -n',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    tip: 'Cột 3 (Past Participle) kết thúc bằng -en hoặc -n (write - wrote - written, know - knew - known).',
  },
  core: {
    title: 'Nhóm Cốt lõi đặc biệt',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-200',
    tip: 'Các động từ tần suất cao nhất có biến đổi riêng (be - was/were - been, go - went - gone).',
  },
};

function expandAcceptedVerbForms(expected: string): string[] {
  if (expected.includes('/')) {
    const parts = expected.split('/').map((s) => s.trim());
    return [expected, parts.join(' '), parts.join('/'), ...parts];
  }
  return [expected];
}

/**
 * Trang Bảng Động từ bất quy tắc (/irregular-verbs):
 * - Tra cứu V1 / V2 / V3 / Nghĩa tiếng Việt
 * - Phân nhóm theo 5 quy luật ghi nhớ siêu tốc + lọc cấp độ A1 → C1
 * - Nghe phát âm chuẩn cả 3 cột V1, V2, V3
 * - Chế độ Luyện gõ nhanh V2 & V3 chấm điểm tức thì
 */
export function IrregularVerbs() {
  const allVerbs = getAllIrregularVerbs();
  const levels = getLevels();
  const { isSupported, speak } = useSpeech();

  const [mode, setMode] = useState<'table' | 'drill'>('table');
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<IrregularVerbGroup | 'all'>('all');
  const [levelFilter, setLevelFilter] = useState<LevelId | 'all'>('all');

  // State cho chế độ Luyện gõ V2 - V3
  const [drillSeed, setDrillSeed] = useState(0);
  const [drillIndex, setDrillIndex] = useState(0);
  const [v2Input, setV2Input] = useState('');
  const [v3Input, setV3Input] = useState('');
  const [drillSubmitted, setDrillSubmitted] = useState(false);
  const [drillScore, setDrillScore] = useState(0);

  const filteredVerbs = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    return allVerbs.filter((verb) => {
      if (groupFilter !== 'all' && verb.group !== groupFilter) {
        return false;
      }
      if (levelFilter !== 'all' && verb.levelId !== levelFilter) {
        return false;
      }
      if (!normalized) {
        return true;
      }

      return (
        verb.base.toLowerCase().includes(normalized) ||
        verb.past.toLowerCase().includes(normalized) ||
        verb.participle.toLowerCase().includes(normalized) ||
        verb.meaning.toLowerCase().includes(normalized)
      );
    });
  }, [allVerbs, groupFilter, levelFilter, query]);

  const drillDeck: IrregularVerbItem[] = useMemo(() => {
    void drillSeed;
    const pool = filteredVerbs.length > 0 ? filteredVerbs : allVerbs;
    return shuffleArray(pool).slice(0, 10);
  }, [allVerbs, drillSeed, filteredVerbs]);

  const currentDrillVerb = drillDeck[drillIndex];

  const resetDrill = () => {
    setDrillSeed((prev) => prev + 1);
    setDrillIndex(0);
    setV2Input('');
    setV3Input('');
    setDrillSubmitted(false);
    setDrillScore(0);
  };

  const handleCheckDrill = (event: FormEvent) => {
    event.preventDefault();
    if (!currentDrillVerb || drillSubmitted) {
      return;
    }

    const v2Ok = isAcceptedTextAnswer(
      v2Input,
      expandAcceptedVerbForms(currentDrillVerb.past),
    );
    const v3Ok = isAcceptedTextAnswer(
      v3Input,
      expandAcceptedVerbForms(currentDrillVerb.participle),
    );

    if (v2Ok && v3Ok) {
      setDrillScore((prev) => prev + 1);
    }
    setDrillSubmitted(true);
  };

  const handleNextDrill = () => {
    if (drillIndex + 1 < drillDeck.length) {
      setDrillIndex((prev) => prev + 1);
      setV2Input('');
      setV3Input('');
      setDrillSubmitted(false);
    } else {
      resetDrill();
    }
  };

  const speakThreeForms = (verb: IrregularVerbItem) => {
    const pastSpoken = verb.base === 'read' ? 'red' : verb.past;
    const partSpoken = verb.base === 'read' ? 'red' : verb.participle;
    speak(`${verb.base}, ${pastSpoken}, ${partSpoken}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Breadcrumb
            items={[
              { label: 'Trang chủ', to: '/' },
              { label: 'Ngữ pháp', to: '/grammar' },
              { label: 'Bảng Động từ bất quy tắc' },
            ]}
          />
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Bảng 75 Động từ bất quy tắc cốt lõi (V1 – V2 – V3)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Phân nhóm theo 5 quy luật biến đổi âm giúp nhớ nhanh gấp 3 lần cách học theo thứ
            tự A–Z truyền thống.
          </p>
        </div>

        <div className="inline-flex self-start rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setMode('table')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              mode === 'table'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Table2 className="h-4 w-4" aria-hidden="true" />
            <span>Bảng tra cứu ({filteredVerbs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('drill');
              resetDrill();
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              mode === 'drill'
                ? 'bg-brand-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            <span>Luyện gõ V2 – V3</span>
          </button>
        </div>
      </div>

      {/* Bộ lọc tìm kiếm & nhóm quy luật */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div>
          <label
            htmlFor="irr-search"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Tìm V1, V2, V3 hoặc nghĩa tiếng Việt
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="irr-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="write, wrote, written, viết..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="irr-group"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Nhóm quy luật ghi nhớ
          </label>
          <select
            id="irr-group"
            value={groupFilter}
            onChange={(e) =>
              setGroupFilter(e.target.value as IrregularVerbGroup | 'all')
            }
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500"
          >
            <option value="all">Tất cả 5 nhóm quy luật</option>
            {(Object.keys(GROUP_LABELS) as IrregularVerbGroup[]).map((key) => (
              <option key={key} value={key}>
                {GROUP_LABELS[key].title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="irr-level"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Cấp độ CEFR
          </label>
          <select
            id="irr-level"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value as LevelId | 'all')}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500"
          >
            <option value="all">Tất cả cấp độ (A1 → C1)</option>
            {levels
              .filter((l) => l.id !== 'pre-a1')
              .map((lvl) => (
                <option key={lvl.id} value={lvl.id}>
                  {lvl.code} — {lvl.title}
                </option>
              ))}
          </select>
        </div>
      </div>

      {groupFilter !== 'all' && (
        <div className="rounded-2xl border border-brand-200 bg-brand-50/60 px-4 py-3 text-xs text-brand-950 sm:text-sm">
          <strong>Mẹo nhớ nhóm này:</strong> {GROUP_LABELS[groupFilter].tip}
        </div>
      )}

      {mode === 'table' ? (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-3.5">V1 (Nguyên mẫu)</th>
                  <th className="px-4 py-3.5">V2 (Quá khứ đơn)</th>
                  <th className="px-4 py-3.5">V3 (Quá khứ phân từ)</th>
                  <th className="px-4 py-3.5">Nghĩa &amp; Ví dụ</th>
                  <th className="px-4 py-3.5 text-center">Cấp / Nhóm</th>
                  {isSupported && <th className="px-4 py-3.5 text-right">Nghe</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredVerbs.map((verb) => (
                  <tr key={verb.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-bold text-slate-900">{verb.base}</td>
                    <td className="px-4 py-3 font-semibold text-brand-800">
                      {verb.past}
                    </td>
                    <td className="px-4 py-3 font-semibold text-indigo-800">
                      {verb.participle}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{verb.meaning}</p>
                      <p className="mt-0.5 text-xs italic text-slate-500">
                        “{verb.example}”
                      </p>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <LevelBadge levelId={verb.levelId} />
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            GROUP_LABELS[verb.group].badgeClass
                          }`}
                        >
                          {verb.group.toUpperCase()}
                        </span>
                      </div>
                    </td>
                    {isSupported && (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => speakThreeForms(verb)}
                          aria-label={`Nghe 3 cột của động từ ${verb.base}`}
                          title="Nghe đọc cả 3 cột V1 - V2 - V3"
                          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:border-brand-300 hover:text-brand-700"
                        >
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredVerbs.length === 0 && (
            <div className="p-10 text-center text-sm text-slate-500">
              Không tìm thấy động từ bất quy tắc nào khớp bộ lọc.
            </div>
          )}
        </div>
      ) : (
        /* Chế độ Luyện gõ V2 - V3 */
        currentDrillVerb && (
          <form
            onSubmit={handleCheckDrill}
            className="mx-auto max-w-xl space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>
                Lượt luyện {drillIndex + 1} / {drillDeck.length}
              </span>
              <span className="text-brand-700">Đúng cả 2 cột: {drillScore}</span>
            </div>

            <div className="rounded-2xl bg-slate-50 p-5 text-center">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Động từ nguyên mẫu (V1)
              </span>
              <h2 className="mt-1 text-3xl font-bold text-slate-900">
                {currentDrillVerb.base}
              </h2>
              <p className="mt-1 text-sm font-medium text-brand-700">
                Nghĩa: {currentDrillVerb.meaning}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="drill-v2"
                  className="mb-1 block text-xs font-bold text-slate-700"
                >
                  Nhập V2 (Past Simple)
                </label>
                <input
                  id="drill-v2"
                  type="text"
                  value={v2Input}
                  disabled={drillSubmitted}
                  onChange={(e) => setV2Input(e.target.value)}
                  placeholder="Ví dụ: wrote"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-brand-500 disabled:bg-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="drill-v3"
                  className="mb-1 block text-xs font-bold text-slate-700"
                >
                  Nhập V3 (Past Participle)
                </label>
                <input
                  id="drill-v3"
                  type="text"
                  value={v3Input}
                  disabled={drillSubmitted}
                  onChange={(e) => setV3Input(e.target.value)}
                  placeholder="Ví dụ: written"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-brand-500 disabled:bg-slate-100"
                />
              </div>
            </div>

            {drillSubmitted && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="flex items-center gap-2">
                    {isAcceptedTextAnswer(
                      v2Input,
                      expandAcceptedVerbForms(currentDrillVerb.past),
                    ) ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    <span>
                      V2 chuẩn: <strong>{currentDrillVerb.past}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isAcceptedTextAnswer(
                      v3Input,
                      expandAcceptedVerbForms(currentDrillVerb.participle),
                    ) ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    <span>
                      V3 chuẩn: <strong>{currentDrillVerb.participle}</strong>
                    </span>
                  </div>
                </div>
                <p className="mt-2.5 text-xs italic text-slate-600">
                  Ví dụ: “{currentDrillVerb.example}”
                </p>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={resetDrill}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Đổi bộ 10 từ khác</span>
              </button>

              {!drillSubmitted ? (
                <button
                  type="submit"
                  disabled={!v2Input.trim() || !v3Input.trim()}
                  className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  Kiểm tra V2 &amp; V3
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNextDrill}
                  className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  {drillIndex + 1 < drillDeck.length
                    ? 'Động từ tiếp theo →'
                    : 'Làm lượt mới'}
                </button>
              )}
            </div>
          </form>
        )
      )}
    </div>
  );
}

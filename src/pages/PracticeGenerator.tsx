import {
  Database,
  Globe,
  Loader2,
  RefreshCw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { InlineExerciseCard } from '../components/lesson/InlineExerciseCard';
import { useProgress } from '../hooks/useProgress';
import { getLevels } from '../services/contentService';
import {
  type ApiTopicDomain,
  type GeneratedExerciseItem,
  type PracticeCategory,
  generateSmartPracticeSet,
} from '../services/exerciseGeneratorService';
import type { LevelId } from '../types/content';
import { isEnglishImmersionLevel } from '../utils/immersion';

/**
 * Trang Phòng Luyện tập Tự sinh (/practice):
 * Tự sinh bộ bài tập mới mỗi lượt từ Kho dữ liệu giáo trình + Free Dictionary API & Datamuse API.
 * Tự động chuyển giao diện và câu hỏi sang 100% Tiếng Anh khi chọn cấp độ B1, B2, C1.
 */
export function PracticeGenerator() {
  const { progress } = useProgress();
  const levels = getLevels();

  const [levelId, setLevelId] = useState<LevelId>('a2');
  const [category, setCategory] = useState<PracticeCategory>('mixed');
  const [domain, setDomain] = useState<ApiTopicDomain>('general');
  const [questionCount, setQuestionCount] = useState<number>(6);

  const [items, setItems] = useState<GeneratedExerciseItem[]>([]);
  const [usedLiveApi, setUsedLiveApi] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const isEn = isEnglishImmersionLevel(levelId);

  const runGenerator = useCallback(
    async (
      targetLevel: LevelId,
      targetCategory: PracticeCategory,
      targetDomain: ApiTopicDomain,
      targetCount: number,
    ) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsGenerating(true);
      try {
        const result = await generateSmartPracticeSet({
          levelId: targetLevel,
          category: targetCategory,
          domain: targetDomain,
          count: targetCount,
          customWords: progress.customWords,
          signal: controller.signal,
        });

        if (!controller.signal.aborted) {
          setItems(result.items);
          setUsedLiveApi(result.usedLiveApi);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsGenerating(false);
        }
      }
    },
    [progress.customWords],
  );

  // Tự sinh đề khởi đầu ngay lần đầu mở trang
  useEffect(() => {
    void runGenerator('a2', 'mixed', 'general', 6);
    return () => {
      abortRef.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const liveApiCount = items.filter((i) => i.source === 'live-api').length;
  const corpusCount = items.length - liveApiCount;

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb
          items={[
            { label: isEn ? 'Home' : 'Trang chủ', to: '/' },
            {
              label: isEn ? 'Practice' : 'Luyện tập',
            },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            {isEn ? 'Interactive Practice Room' : 'Phòng Luyện tập Tổng hợp'}
          </h1>
          {isEn && (
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              100% English Immersion
            </span>
          )}
        </div>

        <p className="mt-1 text-sm text-slate-600">
          {isEn
            ? 'Practise contextual vocabulary, irregular verb forms, and sentence structures tailored to your level.'
            : 'Rèn luyện điền từ theo ngữ cảnh thực tế, chia 75 động từ bất quy tắc, 12 thì và sắp xếp câu theo từng cấp độ.'}
        </p>
      </div>

      {/* Bảng cấu hình sinh đề */}
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* 1. Chọn Cấp độ */}
          <div>
            <label
              htmlFor="gen-level"
              className="mb-1 block text-xs font-bold text-slate-700"
            >
              {isEn ? '1. Target CEFR Level' : '1. Cấp độ CEFR'}
            </label>
            <select
              id="gen-level"
              value={levelId}
              onChange={(e) => {
                const nextLvl = e.target.value as LevelId;
                setLevelId(nextLvl);
                void runGenerator(nextLvl, category, domain, questionCount);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-brand-500"
            >
              {levels.map((lvl) => (
                <option key={lvl.id} value={lvl.id}>
                  {lvl.code} — {lvl.title}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Chọn Kỹ năng sinh bài */}
          <div>
            <label
              htmlFor="gen-category"
              className="mb-1 block text-xs font-bold text-slate-700"
            >
              {isEn ? '2. Exercise Focus' : '2. Chế độ bài tập'}
            </label>
            <select
              id="gen-category"
              value={category}
              onChange={(e) => {
                const nextCat = e.target.value as PracticeCategory;
                setCategory(nextCat);
                void runGenerator(levelId, nextCat, domain, questionCount);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-brand-500"
            >
              <option value="mixed">
                {isEn
                  ? 'Smart Mix (Vocabulary + Verbs + Syntax)'
                  : 'Tổng hợp (Từ vựng + Động từ + Xếp câu)'}
              </option>
              <option value="api-vocab">
                {isEn
                  ? 'Vocabulary in Context'
                  : 'Từ vựng & Ngữ cảnh thực tế'}
              </option>
              <option value="tenses-verbs">
                {isEn
                  ? 'Irregular Verbs & Tense Forms'
                  : 'Chia Động từ bất quy tắc & 12 Thì'}
              </option>
              <option value="sentence-order">
                {isEn
                  ? 'Sentence Structure (Word Ordering)'
                  : 'Sắp xếp cấu trúc câu (Word Ordering)'}
              </option>
            </select>
          </div>

          {/* 3. Chủ đề API */}
          <div>
            <label
              htmlFor="gen-domain"
              className="mb-1 block text-xs font-bold text-slate-700"
            >
              {isEn ? '3. Vocabulary Topic' : '3. Chủ đề từ vựng'}
            </label>
            <select
              id="gen-domain"
              value={domain}
              disabled={category === 'tenses-verbs' || category === 'sentence-order'}
              onChange={(e) => {
                const nextDom = e.target.value as ApiTopicDomain;
                setDomain(nextDom);
                void runGenerator(levelId, category, nextDom, questionCount);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-brand-500 disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="general">
                {isEn ? 'General Core Vocabulary' : 'Tổng hợp thông dụng'}
              </option>
              <option value="education">
                {isEn ? 'Education & Academic Research' : 'Giáo dục & Học thuật'}
              </option>
              <option value="work">
                {isEn ? 'Workplace & Business' : 'Công việc & Kinh doanh'}
              </option>
              <option value="technology">
                {isEn ? 'Technology & Digital Systems' : 'Công nghệ & Kỹ thuật số'}
              </option>
              <option value="travel">
                {isEn ? 'Travel, Culture & Society' : 'Du lịch & Văn hóa'}
              </option>
              <option value="environment">
                {isEn ? 'Environment & Sustainability' : 'Môi trường & Tự nhiên'}
              </option>
            </select>
          </div>

          {/* 4. Số lượng câu */}
          <div>
            <label
              htmlFor="gen-count"
              className="mb-1 block text-xs font-bold text-slate-700"
            >
              {isEn ? '4. Questions per Set' : '4. Số câu mỗi lượt'}
            </label>
            <select
              id="gen-count"
              value={questionCount}
              onChange={(e) => {
                const nextCount = Number(e.target.value);
                setQuestionCount(nextCount);
                void runGenerator(levelId, category, domain, nextCount);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-brand-500"
            >
              <option value={5}>{isEn ? '5 Questions (Quick)' : '5 câu (Nhanh)'}</option>
              <option value={6}>
                {isEn ? '6 Questions (Balanced)' : '6 câu (Cân bằng)'}
              </option>
              <option value={10}>
                {isEn ? '10 Questions (Deep Practice)' : '10 câu (Chuyên sâu)'}
              </option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <LevelBadge levelId={levelId} />
            {!isGenerating && items.length > 0 && (
              <>
                {liveApiCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 font-semibold text-sky-800">
                    <Globe className="h-3 w-3" aria-hidden="true" />
                    {liveApiCount}{' '}
                    {isEn ? 'dictionary context items' : 'câu ngữ cảnh từ điển'}
                  </span>
                )}
                {corpusCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
                    <Database className="h-3 w-3" aria-hidden="true" />
                    {corpusCount}{' '}
                    {isEn ? 'grammar & sentence items' : 'câu ngữ pháp & cấu trúc'}
                  </span>
                )}
              </>
            )}
            {!isGenerating &&
              (category === 'mixed' || category === 'api-vocab') &&
              !usedLiveApi &&
              items.length > 0 && (
                <span className="text-amber-700">
                  {isEn
                    ? '(Offline mode — using built-in vocabulary)'
                    : '(Chế độ ngoại tuyến — sử dụng kho bài học có sẵn)'}
                </span>
              )}
          </div>

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void runGenerator(levelId, category, domain, questionCount)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-brand-400"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>
                  {isEn ? 'Loading...' : 'Đang tải bài tập...'}
                </span>
              </>
            ) : (
              <>
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isEn ? 'New Practice Set' : 'Đổi bộ bài tập khác'}
                </span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Danh sách câu hỏi đã sinh */}
      {isGenerating ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white py-16 text-center shadow-sm">
          <Loader2 className="h-8 w-8 animate-spin text-brand-600" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            {isEn
              ? 'Preparing a fresh set of contextual examples and grammar tasks...'
              : 'Đang tạo bộ câu hỏi và ví dụ thực hành mới cho bạn...'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item, idx) => (
            <div key={item.exercise.id} className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    item.source === 'live-api'
                      ? 'bg-sky-100 text-sky-900'
                      : 'bg-emerald-100 text-emerald-900'
                  }`}
                >
                  {item.source === 'live-api' ? (
                    <Globe className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                  )}
                  {item.sourceLabel}
                </span>
              </div>

              <InlineExerciseCard
                exercise={item.exercise}
                index={idx}
                englishOnly={isEn}
              />
            </div>
          ))}

          {items.length > 0 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  void runGenerator(levelId, category, domain, questionCount);
                }}
                className="inline-flex items-center gap-2 rounded-2xl border border-brand-300 bg-white px-6 py-3 text-sm font-bold text-brand-700 shadow-sm transition-colors hover:bg-brand-50"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isEn
                    ? 'Done? Practise Another Set'
                    : 'Làm xong rồi? Luyện tiếp bộ câu hỏi khác'}
                </span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

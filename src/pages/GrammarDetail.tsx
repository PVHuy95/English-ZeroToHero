import { AlertCircle, ArrowLeft, ArrowRight, Globe, Table2, Volume2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { InlineExerciseCard } from '../components/lesson/InlineExerciseCard';
import { useSpeech } from '../hooks/useSpeech';
import {
  getAllGrammarTopics,
  getExercisesByIds,
  getGrammarBySlug,
} from '../services/contentService';
import { isEnglishImmersionLevel } from '../utils/immersion';
import { GRAMMAR_CATEGORY_LABELS } from './Grammar';
import { NotFound } from './NotFound';

/**
 * Trang Chi tiết Ngữ pháp (/grammar/:slug):
 * Tự động chuyển toàn bộ nhãn giao diện sang 100% Tiếng Anh cho các chủ điểm cấp độ B1, B2, C1.
 */
export function GrammarDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { isSupported, speak } = useSpeech();

  const allTopics = getAllGrammarTopics();
  const topic = slug ? getGrammarBySlug(slug) : undefined;

  if (!topic) {
    return <NotFound />;
  }

  const englishOnly = isEnglishImmersionLevel(topic.levelId);
  const currentIdx = allTopics.findIndex((item) => item.id === topic.id);
  const prevTopic = currentIdx > 0 ? allTopics[currentIdx - 1] : null;
  const nextTopic =
    currentIdx >= 0 && currentIdx < allTopics.length - 1 ? allTopics[currentIdx + 1] : null;
  const exercises = getExercisesByIds(topic.exerciseIds);

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: englishOnly ? 'Home' : 'Trang chủ', to: '/' },
          { label: englishOnly ? 'Grammar' : 'Ngữ pháp', to: '/grammar' },
          { label: topic.title },
        ]}
      />

      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <LevelBadge levelId={topic.levelId} size="md" />
            {englishOnly ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                100% English Immersion
              </span>
            ) : (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                {GRAMMAR_CATEGORY_LABELS[topic.category] ?? topic.category}
              </span>
            )}
          </div>

          {topic.category === 'tenses' && (
            <Link
              to="/irregular-verbs"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-300 hover:text-brand-700"
            >
              <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {englishOnly ? 'Irregular Verbs (V1-V2-V3)' : 'Bảng Động từ bất quy tắc'}
              </span>
            </Link>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{topic.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-700 sm:text-base">
          {topic.explanation}
        </p>

        {topic.formula && (
          <div className="mt-5 rounded-2xl border border-brand-200 bg-brand-50 p-4">
            <span className="block text-xs font-bold uppercase tracking-wider text-brand-700">
              {englishOnly ? 'Core Structure & Formula' : 'Công thức ghi nhớ'}
            </span>
            <p className="mt-1 font-mono text-sm font-semibold text-brand-950 sm:text-base">
              {topic.formula}
            </p>
          </div>
        )}
      </header>

      {/* Cách dùng */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">
          {englishOnly ? '1. Core Usages & Contexts' : '1. Khi nào sử dụng?'}
        </h2>
        <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-700 sm:text-base">
          {topic.usages.map((usage) => (
            <li key={usage} className="flex items-start gap-2.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
              <span>{usage}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Ví dụ */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          {englishOnly ? '2. Examples in Context' : '2. Ví dụ song ngữ'}
        </h2>
        <div className="space-y-3">
          {topic.examples.map((ex) => (
            <div
              key={ex.english}
              className="rounded-xl border border-slate-100 bg-slate-50 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold text-slate-900">{ex.english}</p>
                {isSupported && (
                  <button
                    type="button"
                    onClick={() => speak(ex.english)}
                    aria-label={
                      englishOnly
                        ? `Listen to example: ${ex.english}`
                        : `Nghe câu ví dụ: ${ex.english}`
                    }
                    className="shrink-0 rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-brand-300 hover:text-brand-700"
                  >
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              {ex.vietnamese && (
                <p className="mt-1 text-sm font-medium text-brand-800">
                  → {ex.vietnamese}
                </p>
              )}
              {ex.note && (
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {englishOnly ? `Note: ${ex.note}` : `Giải thích: ${ex.note}`}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Lỗi thường gặp */}
      {topic.commonMistakes.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6">
          <div className="mb-3 flex items-center gap-2 text-amber-950">
            <AlertCircle className="h-5 w-5 text-amber-600" aria-hidden="true" />
            <h2 className="text-lg font-bold">
              {englishOnly
                ? '3. Common Pitfalls & Error Analysis'
                : '3. Lỗi sai người Việt thường gặp'}
            </h2>
          </div>
          <div className="space-y-3">
            {topic.commonMistakes.map((mistake) => (
              <div
                key={mistake.wrong}
                className="rounded-xl border border-amber-200 bg-white p-4 text-sm"
              >
                <p className="font-medium text-red-700 line-through">
                  {englishOnly ? 'Incorrect: ' : 'Sai: '}
                  {mistake.wrong}
                </p>
                <p className="mt-1 font-bold text-emerald-800">
                  {englishOnly ? 'Correct: ' : 'Đúng: '}
                  {mistake.correct}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  <strong>{englishOnly ? 'Why: ' : 'Giải thích: '}</strong>
                  {mistake.reason}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bài tập thực hành gắn trực tiếp với chủ điểm */}
      {exercises.length > 0 && (
        <section className="rounded-2xl border border-brand-200 bg-brand-50/40 p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {englishOnly
                  ? '4. Practice Exercises'
                  : '4. Bài tập vận dụng chủ điểm này'}
              </h2>
              <p className="text-xs text-slate-600">
                {englishOnly
                  ? 'Complete each item below and check your answer for detailed feedback.'
                  : 'Kiểm tra ngay mức độ hiểu công thức và cách dùng của bạn.'}
              </p>
            </div>
            <span className="rounded-full bg-brand-100 px-3 py-0.5 text-xs font-semibold text-brand-800">
              {exercises.length} {englishOnly ? 'items' : 'câu hỏi'}
            </span>
          </div>

          <div className="space-y-4">
            {exercises.map((exercise, idx) => (
              <InlineExerciseCard
                key={exercise.id}
                exercise={exercise}
                index={idx}
                englishOnly={englishOnly}
              />
            ))}
          </div>
        </section>
      )}

      {/* Điều hướng chủ điểm trước / tiếp theo */}
      <nav aria-label="Grammar navigation" className="grid gap-3 sm:grid-cols-2">
        {prevTopic ? (
          <Link
            to={`/grammar/${prevTopic.slug}`}
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-brand-300 hover:bg-brand-50/30"
          >
            <ArrowLeft className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <div className="min-w-0">
              <span className="block text-xs text-slate-500">
                {englishOnly ? 'Previous Topic' : 'Chủ điểm trước'}
              </span>
              <span className="block truncate text-sm font-semibold text-slate-900">
                {prevTopic.title}
              </span>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextTopic && (
          <Link
            to={`/grammar/${nextTopic.slug}`}
            className="flex items-center justify-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right transition-colors hover:border-brand-300 hover:bg-brand-50/30"
          >
            <div className="min-w-0">
              <span className="block text-xs text-slate-500">
                {englishOnly ? 'Next Topic' : 'Chủ điểm tiếp theo'}
              </span>
              <span className="block truncate text-sm font-semibold text-slate-900">
                {nextTopic.title}
              </span>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
          </Link>
        )}
      </nav>
    </div>
  );
}

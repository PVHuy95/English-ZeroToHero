import { ArrowRight, FileEdit, PenTool } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { useProgress } from '../hooks/useProgress';
import { getAllWritingPrompts, getLevels } from '../services/contentService';
import type { LevelId, WritingType } from '../types/content';

export const WRITING_TYPE_LABELS: Record<WritingType, string> = {
  word: 'Chính tả & Từ vựng',
  sentence: 'Viết câu đơn',
  paragraph: 'Viết đoạn văn',
  email: 'Email thực tế',
  essay: 'Bài viết 3 đoạn',
};

function countWordsSimple(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * Trang Danh sách đề Luyện viết (/writing): Lọc theo cấp độ & dạng bài viết, hiển thị trạng thái bản nháp đã lưu.
 */
export function Writing() {
  const { progress } = useProgress();
  const prompts = getAllWritingPrompts();
  const levels = getLevels().filter((lvl) => lvl.isMvpAvailable);

  const [levelFilter, setLevelFilter] = useState<LevelId | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<WritingType | 'all'>('all');

  const availableTypes = useMemo(
    () => Array.from(new Set(prompts.map((item) => item.type))),
    [prompts],
  );

  const filteredPrompts = useMemo(() => {
    return prompts.filter((item) => {
      if (levelFilter !== 'all' && item.levelId !== levelFilter) {
        return false;
      }
      if (typeFilter !== 'all' && item.type !== typeFilter) {
        return false;
      }
      return true;
    });
  }, [levelFilter, prompts, typeFilter]);

  return (
    <div className="space-y-6">
      <div>
        <Breadcrumb items={[{ label: 'Trang chủ', to: '/' }, { label: 'Luyện Viết' }]} />
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Thực hành Luyện viết tiếng Anh
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Lộ trình thực hành từ viết câu đơn đến đoạn văn, email công việc và bài luận ngắn —
          tự động lưu nháp trên trình duyệt, đối chiếu bài mẫu và tự chấm qua checklist.
        </p>
      </div>

      {/* Bộ lọc */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
        <div>
          <label
            htmlFor="writing-level"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Cấp độ CEFR
          </label>
          <select
            id="writing-level"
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
            htmlFor="writing-type"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            Bậc luyện viết
          </label>
          <select
            id="writing-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as WritingType | 'all')}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500"
          >
            <option value="all">Tất cả dạng bài viết</option>
            {availableTypes.map((type) => (
              <option key={type} value={type}>
                {WRITING_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {filteredPrompts.map((item) => {
          const savedDraft = progress.writingDrafts[item.id];
          const draftWords = savedDraft ? countWordsSimple(savedDraft.content) : 0;

          return (
            <article
              key={item.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-brand-300 hover:shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <LevelBadge levelId={item.levelId} />
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                      {WRITING_TYPE_LABELS[item.type]}
                    </span>
                  </div>

                  {draftWords > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
                      <FileEdit className="h-3 w-3" aria-hidden="true" />
                      Nháp: {draftWords} từ
                    </span>
                  )}
                </div>

                <h2 className="mt-3 text-lg font-bold text-slate-900 group-hover:text-brand-700">
                  <Link to={`/writing/${item.slug}`}>{item.title}</Link>
                </h2>

                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                  {item.prompt}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
                  Mục tiêu: {item.minWords} – {item.maxWords} từ
                </span>

                <Link
                  to={`/writing/${item.slug}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
                >
                  <span>{draftWords > 0 ? 'Viết tiếp bản nháp' : 'Thực hành viết'}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

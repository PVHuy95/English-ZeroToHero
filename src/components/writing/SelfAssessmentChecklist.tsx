import { CheckSquare } from 'lucide-react';

interface SelfAssessmentChecklistProps {
  items: string[];
  checkedIndices: number[];
  onToggleIndex: (index: number) => void;
}

/**
 * Bảng Checklist tự đánh giá bài viết theo từng tiêu chí ngữ pháp, dấu câu và bố cục.
 */
export function SelfAssessmentChecklist({
  items,
  checkedIndices,
  onToggleIndex,
}: SelfAssessmentChecklistProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CheckSquare className="h-5 w-5 text-brand-600" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900">Checklist tự đánh giá</h2>
        </div>
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
          Đã đạt {checkedIndices.length}/{items.length} tiêu chí
        </span>
      </div>

      <p className="mb-3 text-xs text-slate-500">
        Hãy tự rà soát lại bài viết của bạn theo từng mục dưới đây (lựa chọn của bạn được tự
        động lưu lại):
      </p>

      <ul className="space-y-2.5">
        {items.map((criteria, idx) => {
          const isChecked = checkedIndices.includes(idx);
          return (
            <li key={criteria}>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition-colors ${
                  isChecked
                    ? 'border-emerald-300 bg-emerald-50/60 text-emerald-950'
                    : 'border-slate-200 bg-slate-50/50 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleIndex(idx)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600"
                />
                <span className="leading-relaxed">{criteria}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

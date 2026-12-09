import { CheckCircle2, Circle, Clock } from 'lucide-react';
import type { LearningStatus } from '../../types/progress';

interface StatusBadgeProps {
  status: LearningStatus;
}

/**
 * Huy hiệu trạng thái học tập (kết hợp icon + chữ + màu để đảm bảo accessibility).
 */
export function StatusBadge({ status }: StatusBadgeProps) {
  if (status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Đã hoàn thành
      </span>
    );
  }

  if (status === 'in-progress') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        Đang học
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
      <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Chưa học
    </span>
  );
}

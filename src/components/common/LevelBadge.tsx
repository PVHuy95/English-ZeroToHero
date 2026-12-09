import type { LevelId } from '../../types/content';

const LEVEL_STYLES: Record<LevelId, { label: string; classes: string }> = {
  'pre-a1': {
    label: 'Pre-A1',
    classes: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  a1: {
    label: 'A1',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  a2: {
    label: 'A2',
    classes: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  b1: {
    label: 'B1',
    classes: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  b2: {
    label: 'B2',
    classes: 'bg-violet-50 text-violet-800 border-violet-200',
  },
  c1: {
    label: 'C1',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

interface LevelBadgeProps {
  levelId: LevelId;
  size?: 'sm' | 'md';
}

/**
 * Huy hiệu hiển thị cấp độ tham chiếu CEFR với màu sắc phân biệt rõ ràng.
 */
export function LevelBadge({ levelId, size = 'sm' }: LevelBadgeProps) {
  const config = LEVEL_STYLES[levelId];
  const sizeClass =
    size === 'md' ? 'px-3 py-1 text-xs font-bold' : 'px-2.5 py-0.5 text-xs font-semibold';

  return (
    <span
      className={`inline-flex items-center rounded-full border ${sizeClass} ${config.classes}`}
    >
      {config.label}
    </span>
  );
}

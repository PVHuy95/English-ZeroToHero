import type { UserProgress } from '../types/progress';

export const CURRENT_PROGRESS_VERSION = 1;

/**
 * Khởi tạo dữ liệu tiến độ rỗng mặc định cho người dùng mới (không chứa dữ liệu giả).
 */
export function createDefaultProgress(): UserProgress {
  return {
    version: CURRENT_PROGRESS_VERSION,
    lastActiveLessonSlug: null,
    placementResult: null,
    completedLessons: [],
    lessonProgress: {},
    bookmarkedWords: [],
    customWords: [],
    wrongExercises: [],
    quizHistory: [],
    reviewSchedule: {},
    writingDrafts: {},
    settings: {
      dailyGoalMinutes: 20,
      theme: 'light',
    },
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

/**
 * Kiểm tra và chuẩn hóa dữ liệu tiến độ từ LocalStorage hoặc file JSON backup.
 * Trả về null nếu dữ liệu không đúng cấu trúc an toàn.
 */
export function validateAndMigrateProgress(raw: unknown): UserProgress | null {
  if (!isPlainObject(raw)) {
    return null;
  }

  if (typeof raw.version !== 'number' || raw.version < 1) {
    return null;
  }

  if (!isStringArray(raw.completedLessons) || !isStringArray(raw.bookmarkedWords)) {
    return null;
  }

  if (!isPlainObject(raw.lessonProgress) || !Array.isArray(raw.quizHistory)) {
    return null;
  }

  const defaults = createDefaultProgress();

  return {
    version: CURRENT_PROGRESS_VERSION,
    lastActiveLessonSlug:
      typeof raw.lastActiveLessonSlug === 'string' ? raw.lastActiveLessonSlug : null,
    placementResult: isPlainObject(raw.placementResult)
      ? (raw.placementResult as unknown as UserProgress['placementResult'])
      : null,
    completedLessons: Array.from(new Set(raw.completedLessons)),
    lessonProgress: raw.lessonProgress as UserProgress['lessonProgress'],
    bookmarkedWords: Array.from(new Set(raw.bookmarkedWords)),
    customWords: Array.isArray(raw.customWords)
      ? (raw.customWords as UserProgress['customWords'])
      : [],
    wrongExercises: isStringArray(raw.wrongExercises)
      ? Array.from(new Set(raw.wrongExercises))
      : [],
    quizHistory: raw.quizHistory as UserProgress['quizHistory'],
    reviewSchedule: isPlainObject(raw.reviewSchedule)
      ? (raw.reviewSchedule as UserProgress['reviewSchedule'])
      : {},
    writingDrafts: isPlainObject(raw.writingDrafts)
      ? (raw.writingDrafts as UserProgress['writingDrafts'])
      : {},
    settings: isPlainObject(raw.settings)
      ? {
          dailyGoalMinutes:
            typeof raw.settings.dailyGoalMinutes === 'number' &&
            raw.settings.dailyGoalMinutes > 0
              ? raw.settings.dailyGoalMinutes
              : defaults.settings.dailyGoalMinutes,
          theme: raw.settings.theme === 'dark' ? 'dark' : 'light',
        }
      : defaults.settings,
  };
}

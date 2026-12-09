import type { VocabularyWord } from '../types/content';
import type {
  LearningStatus,
  PlacementTestResult,
  ReviewEntry,
  ReviewIntervalDays,
  ThemeMode,
  UserProgress,
} from '../types/progress';
import {
  createDefaultProgress,
  validateAndMigrateProgress,
} from '../utils/backupValidator';

export const PROGRESS_STORAGE_KEY = 'ezth_progress_v1';
export const PROGRESS_UPDATED_EVENT = 'ezth:progress-updated';

function emitProgressChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PROGRESS_UPDATED_EVENT));
  }
}

/**
 * Đọc tiến độ người dùng từ LocalStorage một cách an toàn.
 */
export function loadUserProgress(): UserProgress {
  if (typeof window === 'undefined') {
    return createDefaultProgress();
  }

  try {
    const rawText = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!rawText) {
      return createDefaultProgress();
    }

    const parsed: unknown = JSON.parse(rawText);
    const validated = validateAndMigrateProgress(parsed);
    if (!validated) {
      return createDefaultProgress();
    }

    return validated;
  } catch {
    return createDefaultProgress();
  }
}

/**
 * Ghi dữ liệu tiến độ vào LocalStorage và phát sự kiện đồng bộ UI.
 */
export function saveUserProgress(progress: UserProgress): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    emitProgressChange();
    return true;
  } catch {
    return false;
  }
}

/**
 * Kiểm tra xem người dùng đã có bất kỳ hoạt động học tập nào chưa.
 */
export function hasAnyLearningActivity(progress: UserProgress): boolean {
  return (
    progress.placementResult !== null ||
    progress.completedLessons.length > 0 ||
    Object.keys(progress.lessonProgress).length > 0 ||
    progress.bookmarkedWords.length > 0 ||
    progress.quizHistory.length > 0 ||
    Object.keys(progress.writingDrafts).length > 0
  );
}

/**
 * Xác định trạng thái học của một bài học ('not-started' | 'in-progress' | 'completed').
 */
export function getLessonStatus(
  progress: UserProgress,
  lessonId: string,
): LearningStatus {
  if (progress.completedLessons.includes(lessonId)) {
    return 'completed';
  }

  const entry = progress.lessonProgress[lessonId];
  if (entry) {
    return entry.completed ? 'completed' : 'in-progress';
  }

  return 'not-started';
}

/**
 * Ghi nhận người dùng mở học một bài. Giữ nguyên lastSectionId cũ nếu không truyền sectionId mới.
 */
export function recordLessonVisit(
  lessonId: string,
  lessonSlug: string,
  sectionId: string | null = null,
): UserProgress {
  const current = loadUserProgress();
  const existing = current.lessonProgress[lessonId];
  const isCompleted = current.completedLessons.includes(lessonId);
  const resolvedSectionId = sectionId ?? existing?.lastSectionId ?? null;

  if (
    current.lastActiveLessonSlug === lessonSlug &&
    existing &&
    existing.lastSectionId === resolvedSectionId &&
    existing.completed === isCompleted
  ) {
    return current;
  }

  const next: UserProgress = {
    ...current,
    lastActiveLessonSlug: lessonSlug,
    lessonProgress: {
      ...current.lessonProgress,
      [lessonId]: {
        lastSectionId: resolvedSectionId,
        completed: isCompleted,
        updatedAt: new Date().toISOString(),
      },
    },
  };

  saveUserProgress(next);
  return next;
}

/**
 * Cập nhật riêng section gần nhất người dùng đang đọc trong bài học.
 */
export function updateLessonLastSection(
  lessonId: string,
  lessonSlug: string,
  sectionId: string,
): UserProgress {
  return recordLessonVisit(lessonId, lessonSlug, sectionId);
}

/**
 * Đánh dấu hoàn thành hoặc bỏ đánh dấu hoàn thành một bài học.
 */
export function toggleLessonCompletion(
  lessonId: string,
  lessonSlug: string,
): UserProgress {
  const current = loadUserProgress();
  const alreadyCompleted = current.completedLessons.includes(lessonId);

  const completedLessons = alreadyCompleted
    ? current.completedLessons.filter((id) => id !== lessonId)
    : [...current.completedLessons, lessonId];

  const existingEntry = current.lessonProgress[lessonId];

  const next: UserProgress = {
    ...current,
    lastActiveLessonSlug: lessonSlug,
    completedLessons,
    lessonProgress: {
      ...current.lessonProgress,
      [lessonId]: {
        lastSectionId: existingEntry?.lastSectionId ?? null,
        completed: !alreadyCompleted,
        updatedAt: new Date().toISOString(),
      },
    },
  };

  saveUserProgress(next);
  return next;
}

/**
 * Đánh dấu hoặc bỏ đánh dấu từ vựng cần ôn tập (đồng bộ vào reviewSchedule chu kỳ 1 ngày ban đầu).
 */
export function toggleWordBookmark(wordId: string): UserProgress {
  const current = loadUserProgress();
  const isBookmarked = current.bookmarkedWords.includes(wordId);

  const bookmarkedWords = isBookmarked
    ? current.bookmarkedWords.filter((id) => id !== wordId)
    : [...current.bookmarkedWords, wordId];

  const reviewKey = `word:${wordId}`;
  const nextReviewSchedule = { ...current.reviewSchedule };

  if (isBookmarked) {
    delete nextReviewSchedule[reviewKey];
  } else if (!nextReviewSchedule[reviewKey]) {
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    nextReviewSchedule[reviewKey] = {
      key: reviewKey,
      itemId: wordId,
      itemType: 'word',
      intervalDays: 1,
      lastReviewedAt: now.toISOString(),
      nextReviewAt: tomorrow.toISOString(),
    };
  }

  const next: UserProgress = {
    ...current,
    bookmarkedWords,
    reviewSchedule: nextReviewSchedule,
  };

  saveUserProgress(next);
  return next;
}

/**
 * Lưu một từ vựng tra từ API Từ điển Online vào kho từ cá nhân và tự động đánh dấu ôn tập.
 */
export function saveCustomDictionaryWord(wordItem: VocabularyWord): UserProgress {
  const current = loadUserProgress();
  const existingIndex = current.customWords.findIndex(
    (item) => item.word.toLowerCase() === wordItem.word.toLowerCase(),
  );

  const resolvedWord: VocabularyWord =
    existingIndex >= 0
      ? { ...wordItem, id: current.customWords[existingIndex].id }
      : wordItem;

  const nextCustomWords =
    existingIndex >= 0
      ? current.customWords.map((item, idx) =>
          idx === existingIndex ? resolvedWord : item,
        )
      : [resolvedWord, ...current.customWords];

  const bookmarkedWords = current.bookmarkedWords.includes(resolvedWord.id)
    ? current.bookmarkedWords
    : [...current.bookmarkedWords, resolvedWord.id];

  const reviewKey = `word:${resolvedWord.id}`;
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const next: UserProgress = {
    ...current,
    customWords: nextCustomWords,
    bookmarkedWords,
    reviewSchedule: {
      ...current.reviewSchedule,
      [reviewKey]: current.reviewSchedule[reviewKey] ?? {
        key: reviewKey,
        itemId: resolvedWord.id,
        itemType: 'word',
        intervalDays: 1,
        lastReviewedAt: now.toISOString(),
        nextReviewAt: tomorrow.toISOString(),
      },
    },
  };

  saveUserProgress(next);
  return next;
}

/**
 * Ghi nhận kết quả làm một câu bài tập tĩnh trong Bài học / Ngữ pháp / Đọc hiểu.
 * Nếu làm sai (và không phải câu hỏi tạm thời 'gen-'), tự động đưa vào danh sách ôn tập chu kỳ 1 ngày.
 */
export function recordExerciseOutcome(
  exerciseId: string,
  isCorrect: boolean,
): UserProgress {
  const current = loadUserProgress();
  if (isCorrect || exerciseId.startsWith('gen-')) {
    return current;
  }

  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const reviewKey = `exercise:${exerciseId}`;

  const wrongExercises = current.wrongExercises.includes(exerciseId)
    ? current.wrongExercises
    : [...current.wrongExercises, exerciseId];

  const next: UserProgress = {
    ...current,
    wrongExercises,
    reviewSchedule: {
      ...current.reviewSchedule,
      [reviewKey]: {
        key: reviewKey,
        itemId: exerciseId,
        itemType: 'exercise',
        intervalDays: 1,
        lastReviewedAt: now.toISOString(),
        nextReviewAt: tomorrow.toISOString(),
      },
    },
  };

  saveUserProgress(next);
  return next;
}

export type ReviewMemoryRating = 'wrong' | 'unsure' | 'good';

/**
 * Cập nhật chu kỳ ôn tập ngắt quãng theo đúng quy tắc PRD 3.9:
 * - Sai ('wrong') -> 1 ngày
 * - Đúng nhưng chưa chắc ('unsure') -> 3 ngày
 * - Nhớ tốt ('good') -> 7 ngày; nếu đã ở mức >= 7 ngày và tiếp tục nhớ tốt -> 14 ngày
 */
export function submitReviewRating(
  itemId: string,
  itemType: 'word' | 'exercise',
  rating: ReviewMemoryRating,
): UserProgress {
  const current = loadUserProgress();
  const reviewKey = `${itemType}:${itemId}`;
  const existing: ReviewEntry | undefined = current.reviewSchedule[reviewKey];

  let nextInterval: ReviewIntervalDays = 1;
  if (rating === 'wrong') {
    nextInterval = 1;
  } else if (rating === 'unsure') {
    nextInterval = 3;
  } else {
    nextInterval = existing && existing.intervalDays >= 7 ? 14 : 7;
  }

  const now = new Date();
  const nextDate = new Date(
    now.getTime() + nextInterval * 24 * 60 * 60 * 1000,
  );

  const next: UserProgress = {
    ...current,
    reviewSchedule: {
      ...current.reviewSchedule,
      [reviewKey]: {
        key: reviewKey,
        itemId,
        itemType,
        intervalDays: nextInterval,
        lastReviewedAt: now.toISOString(),
        nextReviewAt: nextDate.toISOString(),
      },
    },
  };

  saveUserProgress(next);
  return next;
}

/**
 * Gỡ một mục khỏi danh sách cần ôn tập (bỏ đánh dấu từ hoặc xóa câu từng làm sai đã thuộc kỹ).
 */
export function removeReviewItem(
  itemId: string,
  itemType: 'word' | 'exercise',
): UserProgress {
  const current = loadUserProgress();
  const reviewKey = `${itemType}:${itemId}`;
  const nextSchedule = { ...current.reviewSchedule };
  delete nextSchedule[reviewKey];

  const next: UserProgress = {
    ...current,
    bookmarkedWords:
      itemType === 'word'
        ? current.bookmarkedWords.filter((id) => id !== itemId)
        : current.bookmarkedWords,
    wrongExercises:
      itemType === 'exercise'
        ? current.wrongExercises.filter((id) => id !== itemId)
        : current.wrongExercises,
    reviewSchedule: nextSchedule,
  };

  saveUserProgress(next);
  return next;
}

/**
 * Đồng bộ class 'dark' trên thẻ <html> theo cấu hình giao diện hiện tại.
 */
export function applyDocumentTheme(theme: ThemeMode): void {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }
}

/**
 * Chuyển đổi hoặc đặt chế độ giao diện Sáng / Tối và lưu vào LocalStorage.
 */
export function updateThemeMode(theme: ThemeMode): UserProgress {
  const current = loadUserProgress();
  const next: UserProgress = {
    ...current,
    settings: {
      ...current.settings,
      theme,
    },
  };

  applyDocumentTheme(theme);
  saveUserProgress(next);
  return next;
}

/**
 * Cập nhật mục tiêu số phút tự học mỗi ngày của người dùng.
 */
export function updateDailyGoalMinutes(minutes: number): UserProgress {
  const current = loadUserProgress();
  const safeMinutes = Math.min(Math.max(Math.round(minutes), 5), 180);

  const next: UserProgress = {
    ...current,
    settings: {
      ...current.settings,
      dailyGoalMinutes: safeMinutes,
    },
  };

  saveUserProgress(next);
  return next;
}

/**
 * Lưu kết quả bài Kiểm tra Xác định Trình độ Đầu vào vào LocalStorage.
 */
export function savePlacementTestResult(result: PlacementTestResult): UserProgress {
  const current = loadUserProgress();
  const next: UserProgress = {
    ...current,
    placementResult: result,
  };
  saveUserProgress(next);
  return next;
}

/**
 * Lưu kết quả một lần nộp bài kiểm tra (Quiz) và ghi nhận các câu làm sai vào lịch ôn tập.
 */
export function recordQuizAttempt(
  quizId: string,
  score: number,
  total: number,
  wrongExerciseIds: string[],
): UserProgress {
  const current = loadUserProgress();
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const attemptId = `${quizId}-${now.getTime()}`;
  const nextHistory = [
    ...current.quizHistory,
    {
      id: attemptId,
      quizId,
      score,
      total,
      completedAt: now.toISOString(),
    },
  ];

  const mergedWrong = Array.from(
    new Set([...current.wrongExercises, ...wrongExerciseIds]),
  );

  const nextSchedule = { ...current.reviewSchedule };
  for (const exId of wrongExerciseIds) {
    const key = `exercise:${exId}`;
    nextSchedule[key] = {
      key,
      itemId: exId,
      itemType: 'exercise',
      intervalDays: 1,
      lastReviewedAt: now.toISOString(),
      nextReviewAt: tomorrow.toISOString(),
    };
  }

  const next: UserProgress = {
    ...current,
    quizHistory: nextHistory,
    wrongExercises: mergedWrong,
    reviewSchedule: nextSchedule,
  };

  saveUserProgress(next);
  return next;
}

/**
 * Lưu bản nháp luyện viết và các tiêu chí checklist đã tích vào LocalStorage.
 */
export function saveWritingDraft(
  writingId: string,
  content: string,
  checkedIndices: number[],
): UserProgress {
  const current = loadUserProgress();
  const nextDrafts = { ...current.writingDrafts };

  if (content.trim() === '' && checkedIndices.length === 0) {
    delete nextDrafts[writingId];
  } else {
    nextDrafts[writingId] = {
      content,
      checkedIndices,
      updatedAt: new Date().toISOString(),
    };
  }

  const next: UserProgress = {
    ...current,
    writingDrafts: nextDrafts,
  };

  saveUserProgress(next);
  return next;
}

/**
 * Xuất tiến độ hiện tại thành chuỗi JSON định dạng đẹp để tải về máy.
 */
export function exportProgressJson(): string {
  const current = loadUserProgress();
  return JSON.stringify(current, null, 2);
}

/**
 * Nhập dữ liệu tiến độ từ chuỗi JSON backup. Không ghi đè nếu file không hợp lệ.
 */
export function importProgressJson(jsonText: string): {
  success: boolean;
  error?: string;
} {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    const validated = validateAndMigrateProgress(parsed);
    if (!validated) {
      return {
        success: false,
        error: 'Cấu trúc file sao lưu không hợp lệ hoặc không đúng định dạng của hệ thống.',
      };
    }

    const saved = saveUserProgress(validated);
    if (!saved) {
      return {
        success: false,
        error: 'Không thể lưu vào bộ nhớ trình duyệt (LocalStorage bị đầy hoặc bị chặn).',
      };
    }

    return { success: true };
  } catch {
    return {
      success: false,
      error: 'File không phải định dạng JSON hợp lệ.',
    };
  }
}

/**
 * Xóa toàn bộ tiến độ học tập và khôi phục trạng thái ban đầu.
 */
export function resetAllProgress(): UserProgress {
  const fresh = createDefaultProgress();
  saveUserProgress(fresh);
  return fresh;
}

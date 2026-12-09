import type { LevelId, VocabularyWord } from './content';

/**
 * Trạng thái học tập của một bài học hoặc chương học.
 */
export type LearningStatus = 'not-started' | 'in-progress' | 'completed';

/**
 * Dữ liệu tiến độ chi tiết của từng bài học.
 */
export interface LessonProgressEntry {
  lastSectionId: string | null;
  completed: boolean;
  updatedAt: string;
}

/**
 * Lịch sử một lần nộp bài kiểm tra.
 */
export interface QuizHistoryEntry {
  id: string;
  quizId: string;
  score: number;
  total: number;
  completedAt: string;
}

export type ReviewItemType = 'word' | 'exercise';
export type ReviewIntervalDays = 1 | 3 | 7 | 14;

/**
 * Mục ôn tập ngắt quãng cho từ vựng đã lưu hoặc câu hỏi từng làm sai.
 */
export interface ReviewEntry {
  key: string;
  itemId: string;
  itemType: ReviewItemType;
  intervalDays: ReviewIntervalDays;
  nextReviewAt: string;
  lastReviewedAt: string;
}

/**
 * Bản nháp bài viết tự do lưu cục bộ trên trình duyệt.
 */
export interface WritingDraftEntry {
  content: string;
  checkedIndices: number[];
  updatedAt: string;
}

export type ThemeMode = 'light' | 'dark';

export interface UserSettings {
  dailyGoalMinutes: number;
  theme: ThemeMode;
}

/**
 * Kết quả bài kiểm tra xác định trình độ đầu vào của người học.
 */
export interface PlacementTestResult {
  recommendedLevel: LevelId;
  score: number;
  total: number;
  levelBreakdown: Record<LevelId, number>;
  completedAt: string;
}

/**
 * Schema chuẩn lưu trữ toàn bộ tiến độ người dùng trong LocalStorage.
 */
export interface UserProgress {
  version: number;
  lastActiveLessonSlug: string | null;
  placementResult: PlacementTestResult | null;
  completedLessons: string[];
  lessonProgress: Record<string, LessonProgressEntry>;
  bookmarkedWords: string[];
  customWords: VocabularyWord[];
  wrongExercises: string[];
  quizHistory: QuizHistoryEntry[];
  reviewSchedule: Record<string, ReviewEntry>;
  writingDrafts: Record<string, WritingDraftEntry>;
  settings: UserSettings;
}

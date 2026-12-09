import { useCallback, useEffect, useState } from 'react';
import {
  PROGRESS_STORAGE_KEY,
  PROGRESS_UPDATED_EVENT,
  type ReviewMemoryRating,
  applyDocumentTheme,
  loadUserProgress,
  recordExerciseOutcome,
  recordLessonVisit,
  recordQuizAttempt,
  removeReviewItem,
  resetAllProgress,
  saveCustomDictionaryWord,
  savePlacementTestResult,
  saveWritingDraft,
  submitReviewRating,
  toggleLessonCompletion,
  toggleWordBookmark,
  updateDailyGoalMinutes,
  updateLessonLastSection,
  updateThemeMode,
} from '../services/progressService';
import type { VocabularyWord } from '../types/content';
import type { PlacementTestResult, ThemeMode, UserProgress } from '../types/progress';

/**
 * Hook quản lý và tự động đồng bộ tiến độ học tập từ LocalStorage trên toàn ứng dụng.
 */
export function useProgress() {
  const [progress, setProgress] = useState<UserProgress>(() => loadUserProgress());

  useEffect(() => {
    applyDocumentTheme(progress.settings.theme);
  }, [progress.settings.theme]);

  useEffect(() => {
    const syncProgress = () => {
      setProgress(loadUserProgress());
    };

    const handleStorageEvent = (event: StorageEvent) => {
      if (event.key === PROGRESS_STORAGE_KEY || event.key === null) {
        syncProgress();
      }
    };

    window.addEventListener(PROGRESS_UPDATED_EVENT, syncProgress);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      window.removeEventListener(PROGRESS_UPDATED_EVENT, syncProgress);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, []);

  const visitLesson = useCallback(
    (lessonId: string, lessonSlug: string, sectionId: string | null = null) => {
      const updated = recordLessonVisit(lessonId, lessonSlug, sectionId);
      setProgress(updated);
    },
    [],
  );

  const saveLastSection = useCallback(
    (lessonId: string, lessonSlug: string, sectionId: string) => {
      const updated = updateLessonLastSection(lessonId, lessonSlug, sectionId);
      setProgress(updated);
    },
    [],
  );

  const toggleLessonDone = useCallback((lessonId: string, lessonSlug: string) => {
    const updated = toggleLessonCompletion(lessonId, lessonSlug);
    setProgress(updated);
  }, []);

  const toggleBookmarkWord = useCallback((wordId: string) => {
    const updated = toggleWordBookmark(wordId);
    setProgress(updated);
  }, []);

  const addCustomWord = useCallback((wordItem: VocabularyWord) => {
    const updated = saveCustomDictionaryWord(wordItem);
    setProgress(updated);
  }, []);

  const saveQuizResult = useCallback(
    (quizId: string, score: number, total: number, wrongExerciseIds: string[]) => {
      const updated = recordQuizAttempt(quizId, score, total, wrongExerciseIds);
      setProgress(updated);
    },
    [],
  );

  const savePlacementResult = useCallback((result: PlacementTestResult) => {
    const updated = savePlacementTestResult(result);
    setProgress(updated);
  }, []);

  const trackExerciseResult = useCallback((exerciseId: string, isCorrect: boolean) => {
    const updated = recordExerciseOutcome(exerciseId, isCorrect);
    setProgress(updated);
  }, []);

  const rateReviewItem = useCallback(
    (itemId: string, itemType: 'word' | 'exercise', rating: ReviewMemoryRating) => {
      const updated = submitReviewRating(itemId, itemType, rating);
      setProgress(updated);
    },
    [],
  );

  const dismissReviewItem = useCallback(
    (itemId: string, itemType: 'word' | 'exercise') => {
      const updated = removeReviewItem(itemId, itemType);
      setProgress(updated);
    },
    [],
  );

  const setDailyGoal = useCallback((minutes: number) => {
    const updated = updateDailyGoalMinutes(minutes);
    setProgress(updated);
  }, []);

  const setTheme = useCallback((theme: ThemeMode) => {
    const updated = updateThemeMode(theme);
    setProgress(updated);
  }, []);

  const toggleTheme = useCallback(() => {
    const current = loadUserProgress();
    const nextTheme: ThemeMode = current.settings.theme === 'dark' ? 'light' : 'dark';
    const updated = updateThemeMode(nextTheme);
    setProgress(updated);
  }, []);

  const updateWritingDraft = useCallback(
    (writingId: string, content: string, checkedIndices: number[]) => {
      const updated = saveWritingDraft(writingId, content, checkedIndices);
      setProgress(updated);
    },
    [],
  );

  const clearProgress = useCallback(() => {
    const updated = resetAllProgress();
    setProgress(updated);
  }, []);

  return {
    progress,
    visitLesson,
    saveLastSection,
    toggleLessonDone,
    toggleBookmarkWord,
    addCustomWord,
    saveQuizResult,
    savePlacementResult,
    trackExerciseResult,
    rateReviewItem,
    dismissReviewItem,
    setDailyGoal,
    setTheme,
    toggleTheme,
    updateWritingDraft,
    clearProgress,
  };
}

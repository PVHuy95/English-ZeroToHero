import coursesData from '../data/courses.json';
import levelsData from '../data/levels.json';
import chaptersData from '../data/chapters.json';
import preA1LessonsData from '../data/lessons/pre-a1.json';
import a1LessonsData from '../data/lessons/a1.json';
import a2LessonsData from '../data/lessons/a2.json';
import b1LessonsData from '../data/lessons/b1.json';
import b2LessonsData from '../data/lessons/b2.json';
import c1LessonsData from '../data/lessons/c1.json';
import preA1VocabularyData from '../data/vocabulary/pre-a1.json';
import a1VocabularyData from '../data/vocabulary/a1.json';
import a2VocabularyData from '../data/vocabulary/a2.json';
import grammarData from '../data/grammar/topics.json';
import irregularVerbsData from '../data/grammar/irregular-verbs.json';
import readingData from '../data/reading/passages.json';
import writingData from '../data/writing/prompts.json';
import preA1ExercisesData from '../data/exercises/pre-a1.json';
import a1ExercisesData from '../data/exercises/a1.json';
import a2ExercisesData from '../data/exercises/a2.json';
import moduleExercisesData from '../data/exercises/modules.json';
import advancedExercisesData from '../data/exercises/advanced-levels.json';
import quizzesData from '../data/quizzes/quizzes.json';
import placementQuestionsData from '../data/quizzes/placement-questions.json';
import type {
  Chapter,
  Course,
  Exercise,
  GrammarTopic,
  IrregularVerbItem,
  Lesson,
  LevelId,
  LevelMeta,
  PlacementQuestion,
  QuizDefinition,
  ReadingPassage,
  VocabularyWord,
  WritingPromptItem,
} from '../types/content';

const courses = coursesData as Course[];
const levels = [...(levelsData as LevelMeta[])].sort((a, b) => a.order - b.order);
const chapters = [...(chaptersData as Chapter[])].sort((a, b) => a.order - b.order);

const rawLessons: Lesson[] = [
  ...(preA1LessonsData as Lesson[]),
  ...(a1LessonsData as Lesson[]),
  ...(a2LessonsData as Lesson[]),
  ...(b1LessonsData as Lesson[]),
  ...(b2LessonsData as Lesson[]),
  ...(c1LessonsData as Lesson[]),
];

const vocabulary: VocabularyWord[] = [
  ...(preA1VocabularyData as VocabularyWord[]),
  ...(a1VocabularyData as VocabularyWord[]),
  ...(a2VocabularyData as VocabularyWord[]),
];

const exercises: Exercise[] = [
  ...(preA1ExercisesData as Exercise[]),
  ...(a1ExercisesData as Exercise[]),
  ...(a2ExercisesData as Exercise[]),
  ...(moduleExercisesData as Exercise[]),
  ...(advancedExercisesData as Exercise[]),
];

const grammarTopics = grammarData as GrammarTopic[];
const irregularVerbs = irregularVerbsData as IrregularVerbItem[];
const readingPassages = readingData as ReadingPassage[];
const writingPrompts = writingData as WritingPromptItem[];
const quizzes = quizzesData as QuizDefinition[];
const placementQuestions = placementQuestionsData as PlacementQuestion[];

const levelOrderMap = new Map<LevelId, number>(
  levels.map((level) => [level.id, level.order]),
);
const chapterOrderMap = new Map<string, number>(
  chapters.map((chapter) => [chapter.id, chapter.order]),
);

const orderedLessons: Lesson[] = [...rawLessons].sort((a, b) => {
  const levelDiff =
    (levelOrderMap.get(a.levelId) ?? 99) - (levelOrderMap.get(b.levelId) ?? 99);
  if (levelDiff !== 0) {
    return levelDiff;
  }

  const chapterDiff =
    (chapterOrderMap.get(a.chapterId) ?? 99) - (chapterOrderMap.get(b.chapterId) ?? 99);
  if (chapterDiff !== 0) {
    return chapterDiff;
  }

  return a.order - b.order;
});

/**
 * Trả về khóa học chính của hệ thống.
 */
export function getPrimaryCourse(): Course {
  return courses[0];
}

/**
 * Lấy danh sách tất cả cấp độ theo thứ tự từ Pre-A1 đến C1.
 */
export function getLevels(): LevelMeta[] {
  return levels;
}

/**
 * Tìm thông tin cấp độ theo mã LevelId.
 */
export function getLevelById(levelId: LevelId): LevelMeta | undefined {
  return levels.find((level) => level.id === levelId);
}

/**
 * Lấy toàn bộ danh sách chương học.
 */
export function getAllChapters(): Chapter[] {
  return chapters;
}

/**
 * Lấy danh sách chương thuộc một cấp độ.
 */
export function getChaptersByLevel(levelId: LevelId): Chapter[] {
  return chapters
    .filter((chapter) => chapter.levelId === levelId)
    .sort((a, b) => a.order - b.order);
}

/**
 * Lấy danh sách chương kèm các bài học bên trong của một cấp độ (phục vụ Sidebar bài học).
 */
export function getChaptersWithLessonsByLevel(
  levelId: LevelId,
): Array<{ chapter: Chapter; lessons: Lesson[] }> {
  return getChaptersByLevel(levelId).map((chapter) => ({
    chapter,
    lessons: getLessonsByChapter(chapter.id),
  }));
}

/**
 * Tìm chương học theo ID.
 */
export function getChapterById(chapterId: string): Chapter | undefined {
  return chapters.find((chapter) => chapter.id === chapterId);
}

/**
 * Lấy toàn bộ bài học đã biên soạn theo đúng thứ tự Cấp độ → Chương → Bài.
 */
export function getAllLessons(): Lesson[] {
  return orderedLessons;
}

/**
 * Lấy danh sách bài học thuộc một cấp độ cụ thể.
 */
export function getLessonsByLevel(levelId: LevelId): Lesson[] {
  return orderedLessons.filter((lesson) => lesson.levelId === levelId);
}

/**
 * Lấy danh sách bài học thuộc một chương cụ thể.
 */
export function getLessonsByChapter(chapterId: string): Lesson[] {
  return orderedLessons.filter((lesson) => lesson.chapterId === chapterId);
}

/**
 * Tìm bài học theo đường dẫn slug.
 */
export function getLessonBySlug(slug: string): Lesson | undefined {
  return orderedLessons.find((lesson) => lesson.slug === slug);
}

/**
 * Tìm bài học theo ID.
 */
export function getLessonById(lessonId: string): Lesson | undefined {
  return orderedLessons.find((lesson) => lesson.id === lessonId);
}

/**
 * Tìm bài học liền trước và liền sau trong toàn lộ trình.
 */
export function getAdjacentLessons(lessonId: string): {
  previous: Lesson | null;
  next: Lesson | null;
} {
  const index = orderedLessons.findIndex((item) => item.id === lessonId);

  if (index === -1) {
    return { previous: null, next: null };
  }

  return {
    previous: index > 0 ? orderedLessons[index - 1] : null,
    next: index < orderedLessons.length - 1 ? orderedLessons[index + 1] : null,
  };
}

export function getAllVocabulary(): VocabularyWord[] {
  return vocabulary;
}

/**
 * Lấy danh sách từ vựng theo mảng ID (bỏ qua an toàn nếu có ID không tồn tại).
 */
export function getVocabularyByIds(ids: string[]): VocabularyWord[] {
  const map = new Map<string, VocabularyWord>(vocabulary.map((word) => [word.id, word]));
  return ids
    .map((id) => map.get(id))
    .filter((item): item is VocabularyWord => item !== undefined);
}

export function getAllGrammarTopics(): GrammarTopic[] {
  return grammarTopics;
}

export function getAllIrregularVerbs(): IrregularVerbItem[] {
  return irregularVerbs;
}

export function getGrammarBySlug(slug: string): GrammarTopic | undefined {
  return grammarTopics.find((topic) => topic.slug === slug);
}

export function getAllReadingPassages(): ReadingPassage[] {
  return readingPassages;
}

export function getReadingBySlug(slug: string): ReadingPassage | undefined {
  return readingPassages.find((item) => item.slug === slug);
}

export function getAllWritingPrompts(): WritingPromptItem[] {
  return writingPrompts;
}

export function getWritingBySlug(slug: string): WritingPromptItem | undefined {
  return writingPrompts.find((item) => item.slug === slug);
}

export function getAllExercises(): Exercise[] {
  return exercises;
}

export function getExercisesByIds(ids: string[]): Exercise[] {
  const map = new Map<string, Exercise>(exercises.map((ex) => [ex.id, ex]));
  return ids
    .map((id) => map.get(id))
    .filter((item): item is Exercise => item !== undefined);
}

export function getAllQuizzes(): QuizDefinition[] {
  return quizzes;
}

export function getQuizById(quizId: string): QuizDefinition | undefined {
  return quizzes.find((quiz) => quiz.id === quizId);
}

export function getPlacementQuestions(): PlacementQuestion[] {
  return placementQuestions;
}

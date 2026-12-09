/**
 * Các mã cấp độ tham chiếu theo khung CEFR từ cơ bản nhất đến nâng cao.
 */
export type LevelId = 'pre-a1' | 'a1' | 'a2' | 'b1' | 'b2' | 'c1';

/**
 * Thông tin tổng quan của một khóa học lớn.
 */
export interface Course {
  id: string;
  title: string;
  description: string;
  levelIds: LevelId[];
}

/**
 * Thông tin chi tiết từng cấp độ học tập trên lộ trình.
 */
export interface LevelMeta {
  id: LevelId;
  code: string;
  title: string;
  subtitle: string;
  description: string;
  targetSkills: string[];
  isMvpAvailable: boolean;
  order: number;
}

/**
 * Chương học thuộc một cấp độ cụ thể.
 */
export interface Chapter {
  id: string;
  levelId: LevelId;
  order: number;
  title: string;
  description: string;
}

export interface TheorySection {
  id: string;
  type: 'theory';
  title: string;
  content: string;
  bulletPoints?: string[];
}

export interface ExampleItem {
  english: string;
  vietnamese?: string;
  note?: string;
}

export interface ExampleSection {
  id: string;
  type: 'example';
  title?: string;
  items: ExampleItem[];
}

export interface NoteSection {
  id: string;
  type: 'note';
  title: string;
  variant?: 'tip' | 'warning' | 'info';
  content: string;
}

export interface ImageSection {
  id: string;
  type: 'image';
  title?: string;
  imageUrl: string;
  alt: string;
  caption?: string;
}

export interface VocabularySection {
  id: string;
  type: 'vocabulary';
  title?: string;
  wordIds: string[];
}

export interface ReadingSection {
  id: string;
  type: 'reading';
  title?: string;
  passage: string;
  translation?: string;
}

export interface ExerciseSection {
  id: string;
  type: 'exercise';
  title?: string;
  exerciseIds: string[];
}

/**
 * Union type đại diện cho 7 loại nội dung trong một bài học.
 */
export type LessonSection =
  | TheorySection
  | ExampleSection
  | NoteSection
  | ImageSection
  | VocabularySection
  | ReadingSection
  | ExerciseSection;

/**
 * Cấu trúc một bài học hoàn chỉnh.
 */
export interface Lesson {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  levelId: LevelId;
  chapterId: string;
  order: number;
  durationMinutes: number;
  summary: string;
  sections: LessonSection[];
}

export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'preposition'
  | 'conjunction'
  | 'phrase';

/**
 * Mục từ vựng kèm phiên âm IPA, nghĩa và ví dụ song ngữ.
 */
export interface VocabularyWord {
  id: string;
  word: string;
  meaning: string;
  ipa: string;
  partOfSpeech: PartOfSpeech;
  levelId: LevelId;
  topic: string;
  example: string;
  exampleMeaning: string;
  audioUrl?: string;
  imageUrl?: string;
}

export interface GrammarMistake {
  wrong: string;
  correct: string;
  reason: string;
}

/**
 * Chủ điểm ngữ pháp giải thích bằng tiếng Việt.
 */
export interface GrammarTopic {
  id: string;
  slug: string;
  title: string;
  levelId: LevelId;
  category: string;
  summary: string;
  explanation: string;
  formula?: string;
  usages: string[];
  examples: ExampleItem[];
  commonMistakes: GrammarMistake[];
  exerciseIds: string[];
}

/**
 * Bài luyện đọc hiểu theo cấp độ và chủ đề.
 */
export interface ReadingPassage {
  id: string;
  slug: string;
  title: string;
  levelId: LevelId;
  topic: string;
  estimatedMinutes: number;
  summary: string;
  paragraphs: string[];
  vocabularyIds: string[];
  questionIds: string[];
}

export type WritingType = 'word' | 'sentence' | 'paragraph' | 'email' | 'essay';

/**
 * Bài thực hành luyện viết kèm gợi ý, bài mẫu đối chiếu và checklist tự chấm.
 */
export interface WritingPromptItem {
  id: string;
  slug: string;
  title: string;
  levelId: LevelId;
  type: WritingType;
  prompt: string;
  minWords: number;
  maxWords: number;
  instructions: string[];
  suggestedVocabulary: Array<{ word: string; meaning: string }>;
  suggestedStructures: string[];
  sampleAnswer: string;
  sampleTranslation: string;
  checklist: string[];
}

interface ExerciseBase {
  id: string;
  levelId: LevelId;
  lessonId?: string;
  grammarId?: string;
  readingId?: string;
  prompt: string;
  explanation: string;
}

export interface MultipleChoiceExercise extends ExerciseBase {
  type: 'multiple-choice';
  options: string[];
  correctOptionIndex: number;
}

export interface TrueFalseExercise extends ExerciseBase {
  type: 'true-false';
  statement: string;
  correctAnswer: boolean;
}

export interface FillBlankExercise extends ExerciseBase {
  type: 'fill-blank';
  sentenceTemplate: string;
  acceptedAnswers: string[];
  hint?: string;
}

export interface MatchingPair {
  id: string;
  left: string;
  right: string;
}

export interface MatchingExercise extends ExerciseBase {
  type: 'matching';
  pairs: MatchingPair[];
}

export interface WordOrderingExercise extends ExerciseBase {
  type: 'word-ordering';
  tokens: string[];
  acceptedAnswers: string[];
  hint?: string;
}

export interface ShortAnswerExercise extends ExerciseBase {
  type: 'short-answer';
  acceptedAnswers: string[];
  hint?: string;
}

/**
 * Union type đại diện cho 6 dạng bài tập tương tác trong hệ thống.
 */
export type Exercise =
  | MultipleChoiceExercise
  | TrueFalseExercise
  | FillBlankExercise
  | MatchingExercise
  | WordOrderingExercise
  | ShortAnswerExercise;

export type IrregularVerbGroup = 'aaa' | 'abb' | 'iau' | 'en' | 'core';

/**
 * Động từ bất quy tắc gồm 3 cột V1 - V2 - V3 phân nhóm theo quy luật ghi nhớ.
 */
export interface IrregularVerbItem {
  id: string;
  base: string;
  past: string;
  participle: string;
  meaning: string;
  levelId: LevelId;
  group: IrregularVerbGroup;
  example: string;
}

/**
 * Câu hỏi trong đề Kiểm tra Xác định Trình độ Đầu vào (Placement Test).
 */
export interface PlacementQuestion {
  id: string;
  levelId: LevelId;
  skillTag: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

/**
 * Đề kiểm tra tổng hợp theo cấp độ hoặc chương học.
 */
export interface QuizDefinition {
  id: string;
  title: string;
  description: string;
  levelId: LevelId;
  durationMinutes: number;
  passingScorePercent: number;
  exerciseIds: string[];
}

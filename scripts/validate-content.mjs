import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'src', 'data');
const publicDir = path.join(rootDir, 'public');

function readJson(relativePath) {
  const fullPath = path.join(dataDir, relativePath);
  const raw = fs.readFileSync(fullPath, 'utf-8');
  return JSON.parse(raw);
}

const errors = [];

function assertUnique(items, key, label) {
  const seen = new Set();
  for (const item of items) {
    const val = item[key];
    if (!val || typeof val !== 'string') {
      errors.push(`[${label}] Thiếu hoặc sai kiểu trường "${key}".`);
      continue;
    }
    if (seen.has(val)) {
      errors.push(`[${label}] Trùng lặp giá trị "${key}": "${val}".`);
    }
    seen.add(val);
  }
  return seen;
}

const levels = readJson('levels.json');
const chapters = readJson('chapters.json');

const lessons = [
  ...readJson('lessons/pre-a1.json'),
  ...readJson('lessons/a1.json'),
  ...readJson('lessons/a2.json'),
  ...readJson('lessons/b1.json'),
  ...readJson('lessons/b2.json'),
  ...readJson('lessons/c1.json'),
];

const vocabulary = [
  ...readJson('vocabulary/pre-a1.json'),
  ...readJson('vocabulary/a1.json'),
  ...readJson('vocabulary/a2.json'),
];

const exercises = [
  ...readJson('exercises/pre-a1.json'),
  ...readJson('exercises/a1.json'),
  ...readJson('exercises/a2.json'),
  ...readJson('exercises/modules.json'),
  ...readJson('exercises/advanced-levels.json'),
];

const grammarTopics = readJson('grammar/topics.json');
const irregularVerbs = readJson('grammar/irregular-verbs.json');
const readingPassages = readJson('reading/passages.json');
const writingPrompts = readJson('writing/prompts.json');
const quizzes = readJson('quizzes/quizzes.json');
const placementQuestions = readJson('quizzes/placement-questions.json');

const levelIds = assertUnique(levels, 'id', 'Levels');
const chapterIds = assertUnique(chapters, 'id', 'Chapters');
assertUnique(lessons, 'id', 'Lessons');
assertUnique(lessons, 'slug', 'Lessons.slug');
const vocabIds = assertUnique(vocabulary, 'id', 'Vocabulary');
const exerciseIds = assertUnique(exercises, 'id', 'Exercises');
assertUnique(grammarTopics, 'id', 'Grammar');
assertUnique(grammarTopics, 'slug', 'Grammar.slug');
assertUnique(irregularVerbs, 'id', 'IrregularVerbs');
assertUnique(readingPassages, 'id', 'Reading');
assertUnique(readingPassages, 'slug', 'Reading.slug');
assertUnique(writingPrompts, 'id', 'Writing');
assertUnique(writingPrompts, 'slug', 'Writing.slug');
assertUnique(quizzes, 'id', 'Quizzes');
assertUnique(placementQuestions, 'id', 'PlacementQuestions');

// Kiểm tra khóa ngoại của Chapters
for (const chap of chapters) {
  if (!levelIds.has(chap.levelId)) {
    errors.push(`[Chapters] "${chap.id}" tham chiếu levelId không tồn tại: "${chap.levelId}".`);
  }
}

// Kiểm tra khóa ngoại và file ảnh trong Lessons
for (const lesson of lessons) {
  if (!levelIds.has(lesson.levelId)) {
    errors.push(`[Lessons] "${lesson.id}" có levelId không hợp lệ: "${lesson.levelId}".`);
  }
  if (!chapterIds.has(lesson.chapterId)) {
    errors.push(`[Lessons] "${lesson.id}" có chapterId không tồn tại: "${lesson.chapterId}".`);
  }
  if (!Array.isArray(lesson.sections) || lesson.sections.length === 0) {
    errors.push(`[Lessons] "${lesson.id}" không có section nào.`);
    continue;
  }

  assertUnique(lesson.sections, 'id', `Lesson(${lesson.id}).sections`);

  for (const sec of lesson.sections) {
    if (sec.type === 'vocabulary') {
      for (const wid of sec.wordIds ?? []) {
        if (!vocabIds.has(wid)) {
          errors.push(`[Lessons] "${lesson.id}" section "${sec.id}" tham chiếu wordId không tồn tại: "${wid}".`);
        }
      }
    }
    if (sec.type === 'exercise') {
      for (const eid of sec.exerciseIds ?? []) {
        if (!exerciseIds.has(eid)) {
          errors.push(`[Lessons] "${lesson.id}" section "${sec.id}" tham chiếu exerciseId không tồn tại: "${eid}".`);
        }
      }
    }
    if (sec.type === 'image') {
      const assetPath = path.join(publicDir, sec.imageUrl.replace(/^\//, ''));
      if (!fs.existsSync(assetPath)) {
        errors.push(`[Lessons] "${lesson.id}" thiếu file ảnh tĩnh tại public: "${sec.imageUrl}".`);
      }
    }
  }
}

// Kiểm tra Grammar, Reading, Quizzes
for (const topic of grammarTopics) {
  if (!levelIds.has(topic.levelId)) {
    errors.push(`[Grammar] "${topic.id}" có levelId không hợp lệ.`);
  }
  for (const eid of topic.exerciseIds ?? []) {
    if (!exerciseIds.has(eid)) {
      errors.push(`[Grammar] "${topic.id}" tham chiếu exerciseId không tồn tại: "${eid}".`);
    }
  }
}

for (const passage of readingPassages) {
  for (const wid of passage.vocabularyIds ?? []) {
    if (!vocabIds.has(wid)) {
      errors.push(`[Reading] "${passage.id}" tham chiếu wordId không tồn tại: "${wid}".`);
    }
  }
  for (const qid of passage.questionIds ?? []) {
    if (!exerciseIds.has(qid)) {
      errors.push(`[Reading] "${passage.id}" tham chiếu questionId không tồn tại: "${qid}".`);
    }
  }
}

for (const quiz of quizzes) {
  if (!Array.isArray(quiz.exerciseIds) || quiz.exerciseIds.length === 0) {
    errors.push(`[Quizzes] "${quiz.id}" không có câu hỏi nào.`);
  }
  for (const eid of quiz.exerciseIds ?? []) {
    if (!exerciseIds.has(eid)) {
      errors.push(`[Quizzes] "${quiz.id}" tham chiếu exerciseId không tồn tại: "${eid}".`);
    }
  }
}

// Kiểm tra tính hợp lệ của đáp án trong từng Exercise & PlacementQuestion
for (const ex of exercises) {
  if (ex.type === 'multiple-choice') {
    if (
      !Array.isArray(ex.options) ||
      ex.options.length < 2 ||
      typeof ex.correctOptionIndex !== 'number' ||
      ex.correctOptionIndex < 0 ||
      ex.correctOptionIndex >= ex.options.length
    ) {
      errors.push(`[Exercises] "${ex.id}" có cấu hình options/correctOptionIndex không hợp lệ.`);
    }
  } else if (
    ex.type === 'fill-blank' ||
    ex.type === 'short-answer' ||
    ex.type === 'word-ordering'
  ) {
    if (!Array.isArray(ex.acceptedAnswers) || ex.acceptedAnswers.length === 0) {
      errors.push(`[Exercises] "${ex.id}" thiếu acceptedAnswers.`);
    }
  } else if (ex.type === 'matching') {
    if (!Array.isArray(ex.pairs) || ex.pairs.length < 2) {
      errors.push(`[Exercises] "${ex.id}" cần tối thiểu 2 cặp matching.`);
    }
  }
}

for (const pq of placementQuestions) {
  if (
    !Array.isArray(pq.options) ||
    pq.options.length < 2 ||
    typeof pq.correctOptionIndex !== 'number' ||
    pq.correctOptionIndex < 0 ||
    pq.correctOptionIndex >= pq.options.length
  ) {
    errors.push(`[PlacementQuestions] "${pq.id}" có correctOptionIndex không hợp lệ.`);
  }
}

if (errors.length > 0) {
  console.error('❌ Phát hiện lỗi toàn vẹn dữ liệu JSON:');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `✅ Kiểm định dữ liệu JSON thành công: ${levels.length} cấp độ, ${chapters.length} chương, ${lessons.length} bài học, ${vocabulary.length} từ vựng, ${grammarTopics.length} chủ điểm ngữ pháp, ${irregularVerbs.length} động từ bất quy tắc, ${readingPassages.length} bài đọc, ${writingPrompts.length} đề viết, ${exercises.length} bài tập, ${quizzes.length} đề kiểm tra, ${placementQuestions.length} câu đầu vào.`,
);

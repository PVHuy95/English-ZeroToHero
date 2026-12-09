import type { Exercise } from '../types/content';
import { isAcceptedTextAnswer } from './normalizeAnswer';

export interface UnifiedAnswerPayload {
  optionIndex?: number;
  boolValue?: boolean;
  textValue?: string;
  orderedIndices?: number[];
  matchingMap?: Record<string, string>;
}

/**
 * Kiểm tra xem người dùng đã điền/chọn đủ dữ liệu để nộp câu trả lời hay chưa.
 */
export function isAnswerComplete(
  exercise: Exercise,
  payload: UnifiedAnswerPayload | undefined,
): boolean {
  if (!payload) {
    return false;
  }

  switch (exercise.type) {
    case 'multiple-choice':
      return payload.optionIndex !== undefined;
    case 'true-false':
      return payload.boolValue !== undefined;
    case 'fill-blank':
    case 'short-answer':
      return Boolean(payload.textValue && payload.textValue.trim().length > 0);
    case 'word-ordering':
      return (payload.orderedIndices?.length ?? 0) === exercise.tokens.length;
    case 'matching':
      return exercise.pairs.every((pair) => Boolean(payload.matchingMap?.[pair.id]));
  }
}

/**
 * Chấm điểm chính xác cho toàn bộ 6 dạng bài tập trong hệ thống.
 */
export function gradeExerciseAnswer(
  exercise: Exercise,
  payload: UnifiedAnswerPayload | undefined,
): boolean {
  if (!payload) {
    return false;
  }

  switch (exercise.type) {
    case 'multiple-choice':
      return payload.optionIndex === exercise.correctOptionIndex;
    case 'true-false':
      return payload.boolValue === exercise.correctAnswer;
    case 'fill-blank':
    case 'short-answer':
      return isAcceptedTextAnswer(payload.textValue ?? '', exercise.acceptedAnswers);
    case 'word-ordering': {
      const builtSentence = (payload.orderedIndices ?? [])
        .map((idx) => exercise.tokens[idx])
        .join(' ')
        .replace(/\s+([.,!?;:])/g, '$1');
      return isAcceptedTextAnswer(builtSentence, exercise.acceptedAnswers);
    }
    case 'matching':
      return exercise.pairs.every(
        (pair) => payload.matchingMap?.[pair.id] === pair.right,
      );
  }
}

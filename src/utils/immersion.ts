import type { LevelId } from '../types/content';

/**
 * Các cấp độ từ B1 trở lên (B1, B2, C1) sử dụng chế độ 100% Tiếng Anh (English Immersion)
 * để người học rèn tư duy trực tiếp bằng tiếng Anh.
 */
export function isEnglishImmersionLevel(levelId: LevelId): boolean {
  return levelId === 'b1' || levelId === 'b2' || levelId === 'c1';
}

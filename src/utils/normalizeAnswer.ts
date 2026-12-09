/**
 * Chuẩn hóa chuỗi câu trả lời của người học: bỏ khoảng trắng thừa, chuyển chữ thường
 * và chuẩn hóa dấu nháy đơn cong thành nháy đơn thẳng.
 */
export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/[.!?]+$/g, '')
    .toLowerCase();
}

/**
 * Kiểm tra xem câu trả lời người dùng nhập có khớp với một trong các đáp án được chấp nhận hay không.
 */
export function isAcceptedTextAnswer(
  userInput: string,
  acceptedAnswers: string[],
): boolean {
  const normalizedUser = normalizeAnswer(userInput);
  if (!normalizedUser) {
    return false;
  }

  return acceptedAnswers.some(
    (candidate) => normalizeAnswer(candidate) === normalizedUser,
  );
}

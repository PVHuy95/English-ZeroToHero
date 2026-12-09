/**
 * Chặn phím F12 và các tổ hợp phím tắt mở nhanh DevTools / Xem mã nguồn phổ biến,
 * nhưng giữ nguyên chuột phải (contextmenu) và thao tác bôi đen / sao chép văn bản bình thường cho người học.
 */
export function installDevToolsShortcutGuard(): () => void {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  const handleKeyDown = (event: KeyboardEvent): void => {
    const keyUpper = event.key.toUpperCase();

    // 1. Chặn phím F12
    if (event.key === 'F12' || event.code === 'F12') {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    // 2. Chặn Ctrl+Shift+I / J / C (Windows/Linux) và Cmd+Option+I / J / C (macOS)
    const isWinDevCombo =
      event.ctrlKey &&
      event.shiftKey &&
      (keyUpper === 'I' || keyUpper === 'J' || keyUpper === 'C');
    const isMacDevCombo =
      event.metaKey &&
      event.altKey &&
      (keyUpper === 'I' || keyUpper === 'J' || keyUpper === 'C');

    // 3. Chặn Ctrl+U / Cmd+Option+U (Xem nguồn trang)
    const isViewSourceCombo =
      (event.ctrlKey && !event.shiftKey && keyUpper === 'U') ||
      (event.metaKey && event.altKey && keyUpper === 'U');

    if (isWinDevCombo || isMacDevCombo || isViewSourceCombo) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  window.addEventListener('keydown', handleKeyDown, { capture: true });

  return () => {
    window.removeEventListener('keydown', handleKeyDown, { capture: true });
  };
}

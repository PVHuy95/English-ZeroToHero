import { BookOpen, X } from 'lucide-react';
import { useEffect } from 'react';
import { OnlineDictionaryPanel } from '../vocabulary/OnlineDictionaryPanel';

interface QuickDictionaryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Hộp thoại Tra từ điển Online nhanh trên mọi trang (kích hoạt từ nút Header hoặc phím tắt Ctrl + K).
 */
export function QuickDictionaryModal({ isOpen, onClose }: QuickDictionaryModalProps) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tra từ điển tiếng Anh nhanh"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 pt-12 backdrop-blur-sm sm:pt-16"
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-2xl rounded-3xl border border-slate-200 bg-slate-50 p-4 shadow-2xl sm:p-6">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-brand-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">
              Tra nhanh Từ điển Anh – Anh / Việt
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp tra từ điển"
            className="rounded-xl p-1.5 text-slate-500 hover:bg-white hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <OnlineDictionaryPanel compact />
      </div>
    </div>
  );
}

import { Eye, EyeOff, Volume2 } from 'lucide-react';
import { useState } from 'react';

interface SideBySideComparisonProps {
  userDraft: string;
  sampleAnswer: string;
  sampleTranslation: string;
  isSpeechSupported: boolean;
  onSpeakSample: (text: string) => void;
}

/**
 * Khung đối chiếu song song bài viết của người học và bài viết mẫu (kèm bản dịch tham khảo).
 */
export function SideBySideComparison({
  userDraft,
  sampleAnswer,
  sampleTranslation,
  isSpeechSupported,
  onSpeakSample,
}: SideBySideComparisonProps) {
  const [showTranslation, setShowTranslation] = useState(true);

  return (
    <section
      aria-label="Đối chiếu song song bài viết và bài mẫu"
      className="rounded-3xl border border-brand-200 bg-brand-50/40 p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Đối chiếu song song với Bài viết mẫu
          </h2>
          <p className="text-xs text-slate-600">
            So sánh cách dùng từ nối, chia thì và bố cục câu giữa bài của bạn với bài mẫu.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isSpeechSupported && (
            <button
              type="button"
              onClick={() => onSpeakSample(sampleAnswer)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Volume2 className="h-3.5 w-3.5 text-brand-700" aria-hidden="true" />
              <span>Nghe bài mẫu</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowTranslation((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {showTranslation ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Ẩn dịch tiếng Việt</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hiện dịch tiếng Việt</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Cột bài người học */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
            Bản viết của bạn
          </span>
          {userDraft.trim() ? (
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-800">
              {userDraft}
            </p>
          ) : (
            <p className="mt-3 text-sm italic text-slate-400">
              Bạn chưa nhập nội dung vào khung soạn thảo phía trên.
            </p>
          )}
        </div>

        {/* Cột bài mẫu */}
        <div className="rounded-2xl border border-brand-200 bg-white p-5">
          <span className="inline-block rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-bold text-brand-800">
            Bài viết mẫu gợi ý
          </span>
          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-900">
            {sampleAnswer}
          </p>

          {showTranslation && (
            <div className="mt-4 border-t border-slate-100 pt-3 text-xs leading-6 text-slate-600">
              <strong className="font-semibold text-slate-800">Bản dịch tham khảo:</strong>
              <p className="mt-1 whitespace-pre-line">{sampleTranslation}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

import {
  ArrowLeft,
  ArrowRight,
  Columns2,
  Plus,
  Save,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumb } from '../components/common/Breadcrumb';
import { LevelBadge } from '../components/common/LevelBadge';
import { SelfAssessmentChecklist } from '../components/writing/SelfAssessmentChecklist';
import { SideBySideComparison } from '../components/writing/SideBySideComparison';
import { useProgress } from '../hooks/useProgress';
import { useSpeech } from '../hooks/useSpeech';
import { getAllWritingPrompts, getWritingBySlug } from '../services/contentService';
import { loadUserProgress } from '../services/progressService';
import { NotFound } from './NotFound';
import { WRITING_TYPE_LABELS } from './Writing';

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) {
    return 0;
  }
  return trimmed.split(/\s+/).length;
}

/**
 * Trang Chi tiết Luyện viết (/writing/:slug):
 * - Tự động lưu và khôi phục bản nháp + checklist từ LocalStorage
 * - Bộ đếm số từ trực quan theo khoảng mục tiêu minWords - maxWords
 * - Chèn nhanh từ vựng gợi ý, đối chiếu song song bài mẫu và checklist tự đánh giá
 */
export function WritingDetail() {
  const { slug } = useParams<{ slug: string }>();
  const { updateWritingDraft } = useProgress();
  const { isSupported, speak } = useSpeech();

  const allPrompts = getAllWritingPrompts();
  const item = slug ? getWritingBySlug(slug) : undefined;

  const [draft, setDraft] = useState('');
  const [checkedIndices, setCheckedIndices] = useState<number[]>([]);
  const [showComparison, setShowComparison] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  // Khôi phục bản nháp từ LocalStorage mỗi khi đổi bài viết
  useEffect(() => {
    if (!item) {
      return;
    }
    const snapshot = loadUserProgress();
    const existing = snapshot.writingDrafts[item.id];
    setDraft(existing?.content ?? '');
    setCheckedIndices(existing?.checkedIndices ?? []);
    setShowComparison(false);
    setConfirmClear(false);
  }, [item]);

  if (!item) {
    return <NotFound />;
  }

  const currentIdx = allPrompts.findIndex((p) => p.id === item.id);
  const prevPrompt = currentIdx > 0 ? allPrompts[currentIdx - 1] : null;
  const nextPrompt =
    currentIdx >= 0 && currentIdx < allPrompts.length - 1
      ? allPrompts[currentIdx + 1]
      : null;

  const wordCount = countWords(draft);

  const wordLengthStatus = (() => {
    if (wordCount === 0) {
      return {
        label: `Mục tiêu: ${item.minWords}–${item.maxWords} từ`,
        classes: 'bg-slate-100 text-slate-700',
      };
    }
    if (wordCount < item.minWords) {
      return {
        label: `${wordCount} từ (Còn thiếu ${item.minWords - wordCount} từ)`,
        classes: 'bg-amber-100 text-amber-900',
      };
    }
    if (wordCount <= item.maxWords) {
      return {
        label: `${wordCount} từ (Đạt độ dài chuẩn)`,
        classes: 'bg-emerald-100 text-emerald-900',
      };
    }
    return {
      label: `${wordCount} từ (Dài hơn gợi ý ${wordCount - item.maxWords} từ)`,
      classes: 'bg-sky-100 text-sky-900',
    };
  })();

  const handleDraftChange = (nextText: string) => {
    setDraft(nextText);
    updateWritingDraft(item.id, nextText, checkedIndices);
  };

  const handleToggleChecklist = (index: number) => {
    const nextChecked = checkedIndices.includes(index)
      ? checkedIndices.filter((i) => i !== index)
      : [...checkedIndices, index];
    setCheckedIndices(nextChecked);
    updateWritingDraft(item.id, draft, nextChecked);
  };

  const handleInsertVocab = (word: string) => {
    const separator = draft.length === 0 || /\s$/.test(draft) ? '' : ' ';
    const nextText = `${draft}${separator}${word}`;
    handleDraftChange(nextText);
  };

  const handleClearDraft = () => {
    setDraft('');
    setCheckedIndices([]);
    updateWritingDraft(item.id, '', []);
    setConfirmClear(false);
  };

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: '/' },
          { label: 'Luyện Viết', to: '/writing' },
          { label: item.title },
        ]}
      />

      {/* Đề bài */}
      <header className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge levelId={item.levelId} size="md" />
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            {WRITING_TYPE_LABELS[item.type]}
          </span>
          <span className="text-xs font-medium text-slate-500">
            • Độ dài gợi ý: {item.minWords} – {item.maxWords} từ
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{item.title}</h1>
        <p className="mt-2 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 sm:text-base">
          <strong className="text-brand-800">Đề bài: </strong>
          {item.prompt}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Cột trái: Hướng dẫn, Từ vựng & Cấu trúc gợi ý */}
        <div className="space-y-4 lg:col-span-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">1. Gợi ý dàn ý từng bước</h2>
            <ol className="mt-3 list-inside list-decimal space-y-2 text-sm leading-relaxed text-slate-700">
              {item.instructions.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">2. Từ vựng nên dùng</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Nhấn dấu (+) để chèn nhanh từ vào khung bài viết của bạn:
            </p>
            <div className="mt-3 space-y-2">
              {item.suggestedVocabulary.map((vocab) => (
                <div
                  key={vocab.word}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs sm:text-sm"
                >
                  <div>
                    <span className="font-bold text-slate-900">{vocab.word}</span>
                    <span className="text-slate-600"> — {vocab.meaning}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {isSupported && (
                      <button
                        type="button"
                        onClick={() => speak(vocab.word)}
                        aria-label={`Nghe từ ${vocab.word}`}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-brand-700"
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleInsertVocab(vocab.word)}
                      aria-label={`Chèn từ ${vocab.word} vào bài viết`}
                      title="Chèn vào bài viết"
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-brand-700 hover:border-brand-300 hover:bg-brand-50"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">3. Khung câu mẫu gợi ý</h2>
            <ul className="mt-3 space-y-2 font-mono text-xs text-brand-900">
              {item.suggestedStructures.map((structure) => (
                <li
                  key={structure}
                  className="rounded-xl border border-brand-100 bg-brand-50/60 px-3 py-2"
                >
                  {structure}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Cột phải: Khung soạn thảo + Lưu nháp + Checklist */}
        <div className="space-y-5 lg:col-span-7">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="writing-draft-editor"
                className="text-base font-bold text-slate-900"
              >
                Bài viết của bạn
              </label>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${wordLengthStatus.classes}`}
              >
                {wordLengthStatus.label}
              </span>
            </div>

            <textarea
              id="writing-draft-editor"
              rows={10}
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              placeholder="Bắt đầu viết câu/đoạn văn tiếng Anh của bạn tại đây. Bản nháp sẽ tự động được lưu trên trình duyệt..."
              className="w-full rounded-2xl border border-slate-200 p-4 text-sm leading-7 text-slate-900 placeholder:text-slate-400 focus:border-brand-500 sm:text-base"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                <Save className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
                {draft.trim().length > 0
                  ? 'Đã tự động lưu bản nháp vào trình duyệt'
                  : 'Chưa có nội dung nháp'}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {draft.trim().length > 0 && !confirmClear && (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Xóa nháp</span>
                  </button>
                )}

                {confirmClear && (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-2.5 py-1 text-xs">
                    <span className="font-medium text-red-800">Xóa bài đang viết?</span>
                    <button
                      type="button"
                      onClick={handleClearDraft}
                      className="rounded bg-red-600 px-2 py-0.5 font-semibold text-white"
                    >
                      Xóa
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="rounded bg-white px-2 py-0.5 font-semibold text-slate-700"
                    >
                      Hủy
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowComparison((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-700 sm:text-sm"
                >
                  <Columns2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {showComparison ? 'Ẩn đối chiếu bài mẫu' : 'Đối chiếu song song bài mẫu'}
                  </span>
                </button>
              </div>
            </div>
          </section>

          {/* Checklist tự chấm */}
          <SelfAssessmentChecklist
            items={item.checklist}
            checkedIndices={checkedIndices}
            onToggleIndex={handleToggleChecklist}
          />
        </div>
      </div>

      {/* Khung đối chiếu song song */}
      {showComparison && (
        <SideBySideComparison
          userDraft={draft}
          sampleAnswer={item.sampleAnswer}
          sampleTranslation={item.sampleTranslation}
          isSpeechSupported={isSupported}
          onSpeakSample={speak}
        />
      )}

      {/* Điều hướng đề viết trước / tiếp theo */}
      <nav aria-label="Điều hướng đề luyện viết" className="grid gap-3 sm:grid-cols-2">
        {prevPrompt ? (
          <Link
            to={`/writing/${prevPrompt.slug}`}
            className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-brand-300 hover:bg-brand-50/30"
          >
            <ArrowLeft className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <div className="min-w-0">
              <span className="block text-xs text-slate-500">Đề viết trước</span>
              <span className="block truncate text-sm font-semibold text-slate-900">
                {prevPrompt.title}
              </span>
            </div>
          </Link>
        ) : (
          <div />
        )}

        {nextPrompt && (
          <Link
            to={`/writing/${nextPrompt.slug}`}
            className="flex items-center justify-end gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right transition-colors hover:border-brand-300 hover:bg-brand-50/30"
          >
            <div className="min-w-0">
              <span className="block text-xs text-slate-500">Đề viết tiếp theo</span>
              <span className="block truncate text-sm font-semibold text-slate-900">
                {nextPrompt.title}
              </span>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
          </Link>
        )}
      </nav>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Làm sạch chuỗi văn bản trước khi đưa vào bộ đọc Web Speech API:
 * - Chuyển dấu gạch chéo (/), dấu gạch đứng (|), mũi tên (→), gạch ngang dài (—) thành nhịp nghỉ dấu phẩy (, )
 *   để máy không đọc thành tiếng "slash", "arrow", "em dash"...
 * - Loại bỏ các ký hiệu điền khuyết (___) hoặc dấu chấm đầu dòng (•).
 */
export function sanitizeTextForSpeech(rawText: string): string {
  return rawText
    .replace(/_{2,}/g, ', ')
    .replace(/\s*[/\\|]\s*/g, ', ')
    .replace(/\s*(?:→|->|=>|—|–|•)\s*/g, ', ')
    .replace(/([.!?])\s*,+/g, '$1 ')
    .replace(/,\s*,+/g, ', ')
    .replace(/^[\s,]+|[\s,]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Hook phát âm tiếng Anh hỗ trợ ưu tiên file audio tĩnh (nếu có) và fallback sang Web Speech API.
 * Tự động làm sạch ký hiệu đặc biệt (như dấu /) và ẩn/báo trạng thái nếu trình duyệt không hỗ trợ.
 */
export function useSpeech() {
  const isSpeechApiSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const [speakingText, setSpeakingText] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (isSpeechApiSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeakingText(null);
  }, [isSpeechApiSupported]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const speak = useCallback(
    (text: string, audioUrl?: string) => {
      stop();

      const cleanedText = sanitizeTextForSpeech(text);
      if (!cleanedText && !audioUrl) {
        return;
      }

      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        setSpeakingText(text);
        audio.onended = () => setSpeakingText(null);
        audio.onerror = () => {
          audioRef.current = null;
          setSpeakingText(null);
          if (isSpeechApiSupported && cleanedText) {
            const utterance = new SpeechSynthesisUtterance(cleanedText);
            utterance.lang = 'en-US';
            utterance.rate = 0.95;
            window.speechSynthesis.speak(utterance);
          }
        };
        void audio.play().catch(() => {
          setSpeakingText(null);
        });
        return;
      }

      if (!isSpeechApiSupported) {
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cleanedText);
      utterance.lang = 'en-US';
      utterance.rate = 0.95;
      utterance.onstart = () => setSpeakingText(text);
      utterance.onend = () => setSpeakingText(null);
      utterance.onerror = () => setSpeakingText(null);
      window.speechSynthesis.speak(utterance);
    },
    [isSpeechApiSupported, stop],
  );

  return {
    isSupported: isSpeechApiSupported,
    speakingText,
    speak,
    stop,
  };
}

/**
 * Dịch vụ tích hợp các API từ điển & ngôn ngữ miễn phí (không cần API key, hỗ trợ CORS):
 * 1. Free Dictionary API (api.dictionaryapi.dev): Phiên âm IPA, audio người bản xứ, định nghĩa tiếng Anh, ví dụ, từ đồng nghĩa.
 * 2. Datamuse API (api.datamuse.com): Gợi ý từ tự động (autocomplete) khi người dùng đang gõ.
 * 3. MyMemory Translation API (api.mymemory.translated.net): Hỗ trợ dịch nhanh nghĩa tiếng Việt tham khảo.
 */

export interface DictionaryDefinitionItem {
  definition: string;
  example?: string;
  synonyms: string[];
}

export interface DictionaryMeaningGroup {
  partOfSpeech: string;
  definitions: DictionaryDefinitionItem[];
  synonyms: string[];
  antonyms: string[];
}

export interface DictionaryLookupResult {
  word: string;
  ipa: string;
  audioUrl?: string;
  meanings: DictionaryMeaningGroup[];
  vietnameseHint?: string | null;
  sourceUrl?: string;
}

interface RawPhonetic {
  text?: string;
  audio?: string;
}

interface RawDefinition {
  definition?: string;
  example?: string;
  synonyms?: string[];
}

interface RawMeaning {
  partOfSpeech?: string;
  definitions?: RawDefinition[];
  synonyms?: string[];
  antonyms?: string[];
}

interface RawDictionaryApiEntry {
  word?: string;
  phonetic?: string;
  phonetics?: RawPhonetic[];
  meanings?: RawMeaning[];
  sourceUrls?: string[];
}

interface RawDatamuseSuggestion {
  word?: string;
}

interface RawMyMemoryResponse {
  responseStatus?: number;
  responseData?: {
    translatedText?: string;
  };
}

const lookupCache = new Map<string, DictionaryLookupResult>();
const suggestionCache = new Map<string, string[]>();

/**
 * Gợi ý từ vựng tiếng Anh theo tiền tố đang gõ qua Datamuse API (miễn phí).
 */
export async function fetchWordSuggestions(
  prefix: string,
  signal?: AbortSignal,
): Promise<string[]> {
  const cleaned = prefix.trim().toLowerCase();
  if (cleaned.length < 2) {
    return [];
  }

  const cached = suggestionCache.get(cleaned);
  if (cached) {
    return cached;
  }

  try {
    const response = await fetch(
      `https://api.datamuse.com/sug?s=${encodeURIComponent(cleaned)}&max=8`,
      { signal },
    );

    if (!response.ok) {
      return [];
    }

    const data: unknown = await response.json();
    if (!Array.isArray(data)) {
      return [];
    }

    const words = (data as RawDatamuseSuggestion[])
      .map((item) => (typeof item.word === 'string' ? item.word.trim() : ''))
      .filter((word) => word.length > 0 && /^[a-zA-Z\s'-]+$/.test(word))
      .slice(0, 8);

    suggestionCache.set(cleaned, words);
    return words;
  } catch {
    return [];
  }
}

/**
 * Dịch nhanh một từ hoặc cụm ngắn sang tiếng Việt qua MyMemory Free API (fallback an toàn nếu lỗi mạng).
 */
export async function fetchVietnameseGloss(
  englishText: string,
  signal?: AbortSignal,
): Promise<string | null> {
  const cleaned = englishText.trim();
  if (!cleaned || cleaned.length > 120) {
    return null;
  }

  try {
    const response = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(cleaned)}&langpair=en|vi`,
      { signal },
    );

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as RawMyMemoryResponse;
    const translated = payload.responseData?.translatedText?.trim();
    if (
      !translated ||
      payload.responseStatus !== 200 ||
      translated.toLowerCase() === cleaned.toLowerCase()
    ) {
      return null;
    }

    return translated;
  } catch {
    return null;
  }
}

/**
 * Tra cứu chi tiết từ điển Anh - Anh (+ gợi ý nghĩa Việt) qua Free Dictionary API.
 */
export async function lookupOnlineDictionary(
  rawQuery: string,
  options: { includeVietnamese?: boolean; signal?: AbortSignal } = {},
): Promise<DictionaryLookupResult> {
  const normalizedWord = rawQuery.trim().toLowerCase();
  if (!normalizedWord) {
    throw new Error('Vui lòng nhập từ tiếng Anh cần tra cứu.');
  }

  const cacheKey = `${normalizedWord}::${options.includeVietnamese !== false ? 'vi' : 'en'}`;
  const cached = lookupCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  let response: Response;
  try {
    response = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(normalizedWord)}`,
      { signal: options.signal },
    );
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new Error(
      'Không thể kết nối tới máy chủ từ điển. Vui lòng kiểm tra kết nối Internet của bạn.',
    );
  }

  if (response.status === 404) {
    throw new Error(
      `Không tìm thấy từ "${rawQuery.trim()}" trong từ điển chuẩn. Hãy kiểm tra lại chính tả hoặc chọn từ gợi ý.`,
    );
  }

  if (!response.ok) {
    throw new Error('Dịch vụ từ điển đang tạm bận. Vui lòng thử lại sau giây lát.');
  }

  const rawData: unknown = await response.json();
  if (!Array.isArray(rawData) || rawData.length === 0) {
    throw new Error(`Không có dữ liệu từ điển cho "${rawQuery.trim()}".`);
  }

  const entries = rawData as RawDictionaryApiEntry[];
  const primary = entries[0];

  // Chọn IPA và file MP3 phát âm chuẩn nhất (ưu tiên giọng US hoặc UK có sẵn file audio)
  const allPhonetics = entries.flatMap((entry) => entry.phonetics ?? []);
  const ipa =
    primary.phonetic ||
    allPhonetics.find((p) => typeof p.text === 'string' && p.text.trim().length > 0)
      ?.text ||
    '';

  const preferredUsAudio = allPhonetics.find(
    (p) => typeof p.audio === 'string' && p.audio.includes('-us.mp3'),
  )?.audio;
  const anyAudio = allPhonetics.find(
    (p) => typeof p.audio === 'string' && p.audio.trim().length > 0,
  )?.audio;
  const audioUrl = preferredUsAudio ?? anyAudio;

  // Gom nhóm các nghĩa theo từ loại
  const meaningMap = new Map<string, DictionaryMeaningGroup>();
  for (const entry of entries) {
    for (const meaning of entry.meanings ?? []) {
      const pos = meaning.partOfSpeech?.trim() || 'other';
      const existing = meaningMap.get(pos) ?? {
        partOfSpeech: pos,
        definitions: [],
        synonyms: [],
        antonyms: [],
      };

      for (const def of meaning.definitions ?? []) {
        if (
          typeof def.definition === 'string' &&
          def.definition.trim().length > 0 &&
          existing.definitions.length < 4
        ) {
          existing.definitions.push({
            definition: def.definition.trim(),
            example:
              typeof def.example === 'string' && def.example.trim().length > 0
                ? def.example.trim()
                : undefined,
            synonyms: Array.isArray(def.synonyms) ? def.synonyms.slice(0, 5) : [],
          });
        }
      }

      if (Array.isArray(meaning.synonyms)) {
        existing.synonyms = Array.from(
          new Set([...existing.synonyms, ...meaning.synonyms]),
        ).slice(0, 8);
      }

      if (Array.isArray(meaning.antonyms)) {
        existing.antonyms = Array.from(
          new Set([...existing.antonyms, ...meaning.antonyms]),
        ).slice(0, 8);
      }

      if (existing.definitions.length > 0) {
        meaningMap.set(pos, existing);
      }
    }
  }

  let vietnameseHint: string | null = null;
  if (options.includeVietnamese !== false) {
    vietnameseHint = await fetchVietnameseGloss(
      primary.word ?? normalizedWord,
      options.signal,
    );
  }

  const result: DictionaryLookupResult = {
    word: primary.word ?? normalizedWord,
    ipa,
    audioUrl,
    meanings: Array.from(meaningMap.values()),
    vietnameseHint,
    sourceUrl: primary.sourceUrls?.[0],
  };

  lookupCache.set(cacheKey, result);
  return result;
}

import type {
  Exercise,
  FillBlankExercise,
  LevelId,
  MatchingExercise,
  MultipleChoiceExercise,
  VocabularyWord,
  WordOrderingExercise,
} from '../types/content';
import { isEnglishImmersionLevel } from '../utils/immersion';
import { shuffleArray } from '../utils/shuffle';
import {
  getAllGrammarTopics,
  getAllIrregularVerbs,
  getAllLessons,
  getAllVocabulary,
} from './contentService';
import { lookupOnlineDictionary } from './dictionaryApiService';

export type PracticeCategory =
  | 'mixed'
  | 'api-vocab'
  | 'tenses-verbs'
  | 'sentence-order';

export type ApiTopicDomain =
  | 'general'
  | 'education'
  | 'work'
  | 'technology'
  | 'travel'
  | 'environment';

export interface GeneratedExerciseItem {
  exercise: Exercise;
  source: 'live-api' | 'smart-corpus';
  sourceLabel: string;
}

interface RawDatamuseWord {
  word?: string;
  tags?: string[];
}

/**
 * Ngân hàng từ hạt giống phân hóa chuẩn theo từng bậc CEFR và chủ đề để truy vấn Free Dictionary + Datamuse API.
 */
const LEVEL_API_SEED_WORDS: Record<LevelId, Record<ApiTopicDomain, string[]>> = {
  'pre-a1': {
    general: ['morning', 'student', 'teacher', 'listen', 'happy', 'clean', 'friend', 'family'],
    education: ['school', 'pencil', 'lesson', 'question', 'answer', 'classroom', 'write', 'read'],
    work: ['office', 'worker', 'doctor', 'driver', 'computer', 'phone', 'busy', 'help'],
    technology: ['screen', 'mouse', 'camera', 'video', 'email', 'online', 'phone', 'music'],
    travel: ['ticket', 'hotel', 'train', 'airport', 'street', 'bridge', 'river', 'beach'],
    environment: ['garden', 'flower', 'forest', 'weather', 'sunny', 'cloudy', 'ocean', 'mountain'],
  },
  a1: {
    general: ['habit', 'prepare', 'healthy', 'quiet', 'neighbor', 'message', 'comfortable', 'arrive'],
    education: ['library', 'dictionary', 'practice', 'homework', 'subject', 'language', 'example', 'mistake'],
    work: ['colleague', 'schedule', 'company', 'meeting', 'manager', 'customer', 'project', 'salary'],
    technology: ['website', 'keyboard', 'password', 'software', 'internet', 'download', 'message', 'device'],
    travel: ['journey', 'luggage', 'passport', 'museum', 'station', 'holiday', 'island', 'village'],
    environment: ['season', 'climate', 'protect', 'recycle', 'energy', 'plastic', 'nature', 'planet'],
  },
  a2: {
    general: ['improve', 'confident', 'available', 'convenient', 'crowded', 'memorable', 'intend', 'regularly'],
    education: ['progress', 'knowledge', 'certificate', 'research', 'organize', 'explain', 'discuss', 'achieve'],
    work: ['appointment', 'deadline', 'experience', 'interview', 'promote', 'colleague', 'organize', 'solution'],
    technology: ['network', 'digital', 'connect', 'update', 'program', 'feature', 'automatic', 'storage'],
    travel: ['ancient', 'destination', 'explore', 'scenery', 'tradition', 'adventure', 'souvenir', 'passenger'],
    environment: ['pollution', 'wildlife', 'resource', 'conserve', 'solar', 'drought', 'atmosphere', 'ecosystem'],
  },
  b1: {
    general: ['persuade', 'reliable', 'obstacle', 'consequence', 'significant', 'contribute', 'flexible', 'priority'],
    education: ['curriculum', 'evaluate', 'discipline', 'comprehend', 'collaborate', 'literacy', 'perspective', 'analyze'],
    work: ['negotiate', 'delegate', 'objective', 'productive', 'initiative', 'strategy', 'supervise', 'efficient'],
    technology: ['innovation', 'encrypt', 'automate', 'interface', 'algorithm', 'bandwidth', 'integrate', 'virtual'],
    travel: ['itinerary', 'hospitality', 'accessible', 'heritage', 'expedition', 'accommodate', 'diverse', 'landmark'],
    environment: ['sustainable', 'renewable', 'emission', 'biodiversity', 'erosion', 'conserve', 'habitat', 'contaminate'],
  },
  b2: {
    general: ['resilient', 'ambiguous', 'inevitable', 'pragmatic', 'controversial', 'legitimate', 'coherent', 'substantial'],
    education: ['hypothesis', 'methodology', 'empirical', 'synthesis', 'cognitive', 'pedagogy', 'proficiency', 'autonomous'],
    work: ['allocate', 'stakeholder', 'incentive', 'compliance', 'restructure', 'benchmark', 'collaborate', 'mitigate'],
    technology: ['infrastructure', 'cybersecurity', 'autonomous', 'obsolete', 'protocol', 'scalability', 'vulnerable', 'deploy'],
    travel: ['indigenous', 'cosmopolitan', 'preservation', 'authenticity', 'urbanization', 'transit', 'maritime', 'migration'],
    environment: ['mitigate', 'depletion', 'deforestation', 'resilience', 'equilibrium', 'ecological', 'remediation', 'catastrophic'],
  },
  c1: {
    general: ['ubiquitous', 'unprecedented', 'scrutinize', 'corroborate', 'quintessential', 'ephemeral', 'paradoxical', 'indispensable'],
    education: ['epistemology', 'rhetoric', 'longitudinal', 'axiomatic', 'interdisciplinary', 'disseminate', 'articulate', 'paradigm'],
    work: ['meritocracy', 'fiduciary', 'consolidate', 'arbitration', 'procurement', 'jurisdiction', 'contingency', 'remuneration'],
    technology: ['decentralized', 'interoperability', 'heuristic', 'cryptography', 'proliferation', 'asynchronous', 'telemetry', 'ubiquitous'],
    travel: ['geopolitical', 'diaspora', 'cartography', 'cosmopolitan', 'archipelago', 'sovereignty', 'itinerant', 'vernacular'],
    environment: ['anthropogenic', 'sequestration', 'desertification', 'remediation', 'precipitate', 'biosphere', 'exacerbate', 'sustainability'],
  },
};

const LEVEL_RANK: Record<LevelId, number> = {
  'pre-a1': 1,
  a1: 2,
  a2: 3,
  b1: 4,
  b2: 5,
  c1: 6,
};

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function makeUniqueId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Tìm và che từ mục tiêu (bao gồm biến thể chia đuôi -s/-es/-ed/-ing cơ bản) trong câu ví dụ.
 */
function maskWordInSentence(
  sentence: string,
  baseWord: string,
): { masked: string; matchedSurface: string } | null {
  const cleanBase = baseWord.trim();
  if (cleanBase.length < 3) {
    return null;
  }

  const stem =
    cleanBase.length >= 5 && cleanBase.endsWith('e')
      ? cleanBase.slice(0, -1)
      : cleanBase;

  const pattern = new RegExp(`\\b(${escapeRegExp(stem)}[a-zA-Z']*)\\b`, 'i');
  const match = sentence.match(pattern);

  if (!match || !match[1]) {
    return null;
  }

  const matchedSurface = match[1];
  if (matchedSurface.length > cleanBase.length + 4) {
    return null;
  }

  const masked = sentence.replace(pattern, '___');
  return { masked, matchedSurface };
}

/**
 * Gọi Datamuse API miễn phí để mở rộng thêm các từ vựng liên quan theo chủ đề & cùng từ loại.
 */
async function fetchDatamuseRelatedWords(
  seedTopic: string,
  signal?: AbortSignal,
): Promise<Array<{ word: string; pos?: string }>> {
  try {
    const response = await fetch(
      `https://api.datamuse.com/words?ml=${encodeURIComponent(seedTopic)}&md=p&max=20`,
      { signal },
    );
    if (!response.ok) {
      return [];
    }
    const raw: unknown = await response.json();
    if (!Array.isArray(raw)) {
      return [];
    }

    return (raw as RawDatamuseWord[])
      .filter(
        (item) =>
          typeof item.word === 'string' &&
          /^[a-z]{4,14}$/.test(item.word) &&
          !item.word.includes(' '),
      )
      .map((item) => ({
        word: item.word!,
        pos: item.tags?.find((t) => ['n', 'v', 'adj', 'adv'].includes(t)),
      }));
  } catch {
    return [];
  }
}

/**
 * Bộ sinh 1: Kết hợp Free Dictionary API + Datamuse API để tạo câu hỏi Cloze (điền từ vào ngữ cảnh thực tế)
 * và câu hỏi Trắc nghiệm Định nghĩa Anh - Anh.
 */
async function generateLiveApiExercises(
  levelId: LevelId,
  domain: ApiTopicDomain,
  targetCount: number,
  signal?: AbortSignal,
): Promise<GeneratedExerciseItem[]> {
  const isEn = isEnglishImmersionLevel(levelId);
  const baseSeeds = LEVEL_API_SEED_WORDS[levelId][domain];
  const allDomainSeeds = Object.values(LEVEL_API_SEED_WORDS[levelId]).flat();

  // Lấy thêm từ liên quan trực tiếp từ Datamuse API nếu domain cụ thể
  const datamuseExtra =
    domain !== 'general'
      ? await fetchDatamuseRelatedWords(domain, signal)
      : await fetchDatamuseRelatedWords(baseSeeds[0] ?? 'language', signal);

  const candidateWords = Array.from(
    new Set([
      ...shuffleArray(baseSeeds),
      ...datamuseExtra
        .filter((item) =>
          levelId === 'pre-a1' || levelId === 'a1'
            ? item.word.length <= 8
            : item.word.length >= 6,
        )
        .map((item) => item.word),
      ...shuffleArray(allDomainSeeds),
    ]),
  ).slice(0, Math.min(targetCount + 4, 12));

  const settled = await Promise.allSettled(
    candidateWords.map((word) =>
      lookupOnlineDictionary(word, {
        includeVietnamese: !isEn,
        signal,
      }),
    ),
  );

  const validEntries = settled
    .filter(
      (res): res is PromiseFulfilledResult<Awaited<ReturnType<typeof lookupOnlineDictionary>>> =>
        res.status === 'fulfilled' && res.value.meanings.length > 0,
    )
    .map((res) => res.value);

  const distractorPool = Array.from(
    new Set([
      ...allDomainSeeds,
      ...datamuseExtra.map((d) => d.word),
      ...validEntries.map((e) => e.word),
    ]),
  );

  const generated: GeneratedExerciseItem[] = [];

  for (let i = 0; i < validEntries.length && generated.length < targetCount; i += 1) {
    const entry = validEntries[i];
    const primaryGroup = entry.meanings[0];
    const defWithExample =
      primaryGroup.definitions.find((d) => Boolean(d.example)) ??
      primaryGroup.definitions[0];

    if (!defWithExample) {
      continue;
    }

    const maskedResult = defWithExample.example
      ? maskWordInSentence(defWithExample.example, entry.word)
      : null;

    const viNote =
      !isEn && entry.vietnameseHint ? ` (Nghĩa gợi ý: ${entry.vietnameseHint})` : '';

    // Luân phiên sinh bài Điền khuyết ngữ cảnh (Fill-blank) và Trắc nghiệm định nghĩa (Multiple-choice)
    if (maskedResult && i % 2 === 0) {
      const accepted = Array.from(
        new Set([maskedResult.matchedSurface, entry.word]),
      );

      const firstChar = maskedResult.matchedSurface[0] ?? entry.word[0];
      const fillExercise: FillBlankExercise = {
        id: makeUniqueId('gen-api-fill'),
        levelId,
        type: 'fill-blank',
        prompt: isEn
          ? `Complete the contextual sentence using the appropriate ${primaryGroup.partOfSpeech} meaning: "${defWithExample.definition}"`
          : `Điền từ tiếng Anh (${primaryGroup.partOfSpeech}) phù hợp với định nghĩa "${defWithExample.definition}"${viNote}:`,
        sentenceTemplate: maskedResult.masked,
        acceptedAnswers: accepted,
        hint: isEn
          ? `Starts with "${firstChar.toUpperCase()}" (${maskedResult.matchedSurface.length} letters)${entry.ipa ? ` • IPA: ${entry.ipa}` : ''}`
          : `Bắt đầu bằng chữ "${firstChar.toUpperCase()}" (${maskedResult.matchedSurface.length} chữ cái)${entry.ipa ? ` • IPA: ${entry.ipa}` : ''}`,
        explanation: isEn
          ? `"${maskedResult.matchedSurface}" (base form: "${entry.word}" ${entry.ipa}) means: ${defWithExample.definition}`
          : `Đáp án là "${maskedResult.matchedSurface}" (từ gốc: "${entry.word}" ${entry.ipa})${viNote}. Định nghĩa chuẩn: ${defWithExample.definition}`,
      };

      generated.push({
        exercise: fillExercise,
        source: 'live-api',
        sourceLabel: isEn ? 'Dictionary Context' : 'Ngữ cảnh Từ điển',
      });
    } else {
      const otherWords = shuffleArray(
        distractorPool.filter(
          (w) => w.toLowerCase() !== entry.word.toLowerCase(),
        ),
      ).slice(0, 3);

      if (otherWords.length < 3) {
        continue;
      }

      const options = shuffleArray([entry.word, ...otherWords]);
      const correctOptionIndex = options.findIndex(
        (opt) => opt.toLowerCase() === entry.word.toLowerCase(),
      );

      const mcExercise: MultipleChoiceExercise = {
        id: makeUniqueId('gen-api-mc'),
        levelId,
        type: 'multiple-choice',
        prompt: maskedResult
          ? isEn
            ? `Choose the word (${primaryGroup.partOfSpeech}) that best completes the sentence: "${maskedResult.masked}"`
            : `Chọn từ vựng (${primaryGroup.partOfSpeech}) phù hợp nhất để điền vào câu: "${maskedResult.masked}"`
          : isEn
            ? `Which ${primaryGroup.partOfSpeech} matches the definition: "${defWithExample.definition}"?`
            : `Từ tiếng Anh (${primaryGroup.partOfSpeech}) nào khớp với định nghĩa: "${defWithExample.definition}"${viNote}?`,
        options,
        correctOptionIndex,
        explanation: isEn
          ? `"${entry.word}" ${entry.ipa} (${primaryGroup.partOfSpeech}): ${defWithExample.definition}${defWithExample.example ? ` Example: "${defWithExample.example}"` : ''}`
          : `"${entry.word}" ${entry.ipa}${viNote}: ${defWithExample.definition}${defWithExample.example ? ` Ví dụ: "${defWithExample.example}"` : ''}`,
      };

      generated.push({
        exercise: mcExercise,
        source: 'live-api',
        sourceLabel: isEn ? 'Dictionary Context' : 'Ngữ cảnh Từ điển',
      });
    }
  }

  return generated;
}

/**
 * Bộ sinh 2: Tự sinh bài tập chia Động từ bất quy tắc (V2 / V3) & Ghép cặp theo đúng cấp độ.
 */
function generateVerbAndTenseExercises(
  levelId: LevelId,
  count: number,
): GeneratedExerciseItem[] {
  const isEn = isEnglishImmersionLevel(levelId);
  const maxRank = Math.max(LEVEL_RANK[levelId], 2);

  const eligibleVerbs = shuffleArray(
    getAllIrregularVerbs().filter((v) => LEVEL_RANK[v.levelId] <= maxRank),
  );

  const results: GeneratedExerciseItem[] = [];

  // Tạo 1 câu Matching nối 4 động từ bất quy tắc nếu đủ số lượng
  if (count >= 3 && eligibleVerbs.length >= 4) {
    const pickedFour = eligibleVerbs.slice(0, 4);
    const matchingEx: MatchingExercise = {
      id: makeUniqueId('gen-verb-match'),
      levelId,
      type: 'matching',
      prompt: isEn
        ? 'Match each base verb (V1) on the left with its accurate Past Simple & Past Participle (V2 – V3) forms:'
        : 'Nối mỗi động từ nguyên mẫu (V1) bên trái với cặp dạng Quá khứ đơn & Quá khứ phân từ (V2 – V3) đúng:',
      pairs: pickedFour.map((v) => ({
        id: `pair-${v.id}`,
        left: isEn ? `${v.base}` : `${v.base} (${v.meaning})`,
        right: `${v.past} — ${v.participle}`,
      })),
      explanation: isEn
        ? `Irregular forms: ${pickedFour.map((v) => `${v.base} → ${v.past} → ${v.participle}`).join(' | ')}.`
        : `Bảng chia chuẩn: ${pickedFour.map((v) => `${v.base} → ${v.past} → ${v.participle}`).join(' | ')}.`,
    };

    results.push({
      exercise: matchingEx,
      source: 'smart-corpus',
      sourceLabel: isEn ? 'Irregular Verbs' : 'Động từ bất quy tắc',
    });
  }

  for (const verb of eligibleVerbs) {
    if (results.length >= count) {
      break;
    }

    const askParticiple =
      LEVEL_RANK[levelId] >= 4 || (results.length % 2 === 1 && verb.past !== verb.participle);
    const targetForm = askParticiple ? verb.participle : verb.past;
    const targetLabel = askParticiple
      ? isEn
        ? 'Past Participle (V3)'
        : 'Quá khứ phân từ (V3)'
      : isEn
        ? 'Past Simple (V2)'
        : 'Quá khứ đơn (V2)';

    // Thử che dạng động từ trong chính câu ví dụ của động từ đó
    const singleTarget = targetForm.includes('/')
      ? targetForm.split('/')[0].trim()
      : targetForm;
    const exactRegex = new RegExp(`\\b${escapeRegExp(singleTarget)}\\b`, 'i');
    const hasInExample = exactRegex.test(verb.example);

    const template = hasInExample
      ? verb.example.replace(exactRegex, `___ (${verb.base})`)
      : isEn
        ? `Base form: "${verb.base}" → Write the ${targetLabel}: ___`
        : `Động từ "${verb.base}" (${verb.meaning}) → Viết dạng ${targetLabel}: ___`;

    const accepted = targetForm.includes('/')
      ? [targetForm, ...targetForm.split('/').map((s) => s.trim())]
      : [targetForm];

    const fillVerbEx: FillBlankExercise = {
      id: makeUniqueId('gen-verb-fill'),
      levelId,
      type: 'fill-blank',
      prompt: hasInExample
        ? isEn
          ? `Supply the correct ${targetLabel} form of "${verb.base}" to complete the sentence:`
          : `Chia động từ "${verb.base}" (${verb.meaning}) ở dạng ${targetLabel} để hoàn thành câu:`
        : isEn
          ? `Provide the ${targetLabel} of the irregular verb "${verb.base}":`
          : `Nhập dạng ${targetLabel} của động từ bất quy tắc "${verb.base}":`,
      sentenceTemplate: template,
      acceptedAnswers: accepted,
      explanation: isEn
        ? `Three forms of "${verb.base}": ${verb.base} (V1) → ${verb.past} (V2) → ${verb.participle} (V3). Example: "${verb.example}"`
        : `3 cột của "${verb.base}" (${verb.meaning}): ${verb.base} (V1) – ${verb.past} (V2) – ${verb.participle} (V3). Câu hoàn chỉnh: "${verb.example}"`,
    };

    results.push({
      exercise: fillVerbEx,
      source: 'smart-corpus',
      sourceLabel: isEn ? 'Verbs & Tenses' : 'Động từ & 12 Thì',
    });
  }

  return results;
}

/**
 * Tách một câu tiếng Anh thành 6–10 cụm/từ vừa vặn để làm bài tập Sắp xếp câu (Word Ordering).
 */
function chunkSentenceIntoTokens(sentence: string): string[] {
  const words = sentence.trim().split(/\s+/);
  if (words.length <= 9) {
    return words;
  }

  // Với câu dài ở cấp B2/C1 (10-18 từ), gom mỗi 2 từ liền nhau thành 1 cụm để tránh quá vụn
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += 2) {
    if (i + 1 < words.length) {
      chunks.push(`${words[i]} ${words[i + 1]}`);
    } else {
      chunks.push(words[i]);
    }
  }
  return chunks;
}

/**
 * Bộ sinh 3: Tự sinh bài tập Sắp xếp câu (Word Ordering) từ ngân hàng ví dụ chuẩn theo đúng cấp độ.
 */
function generateSentenceOrderExercises(
  levelId: LevelId,
  count: number,
): GeneratedExerciseItem[] {
  const isEn = isEnglishImmersionLevel(levelId);

  const candidateSentences: Array<{
    english: string;
    hint?: string;
    context: string;
  }> = [];

  // Lấy ví dụ từ các bài học đúng cấp độ
  for (const lesson of getAllLessons().filter((l) => l.levelId === levelId)) {
    for (const sec of lesson.sections) {
      if (sec.type === 'example') {
        for (const item of sec.items) {
          if (
            !item.english.includes('/') &&
            !item.english.includes('—') &&
            !item.english.includes('|')
          ) {
            const singleSentence = item.english.split(/(?<=[.!?])\s+/)[0]?.trim() ?? '';
            const wordLen = singleSentence.split(/\s+/).length;
            if (wordLen >= 5 && wordLen <= 18) {
              candidateSentences.push({
                english: singleSentence,
                hint: !isEn ? item.vietnamese : item.note,
                context: lesson.title,
              });
            }
          }
        }
      }
    }
  }

  // Lấy thêm ví dụ từ chủ điểm ngữ pháp cùng cấp độ
  for (const topic of getAllGrammarTopics().filter((g) => g.levelId === levelId)) {
    for (const ex of topic.examples) {
      if (!ex.english.includes('/') && !ex.english.includes('—')) {
        const singleSentence = ex.english.split(/(?<=[.!?])\s+/)[0]?.trim() ?? '';
        const wordLen = singleSentence.split(/\s+/).length;
        if (wordLen >= 5 && wordLen <= 18) {
          candidateSentences.push({
            english: singleSentence,
            hint: !isEn ? ex.vietnamese : ex.note,
            context: topic.title,
          });
        }
      }
    }
  }

  // Lấy thêm câu ví dụ từ kho từ vựng cùng cấp độ (hoặc lân cận)
  for (const vocab of getAllVocabulary().filter((v) => v.levelId === levelId)) {
    const wordLen = vocab.example.split(/\s+/).length;
    if (wordLen >= 5 && wordLen <= 15) {
      candidateSentences.push({
        english: vocab.example,
        hint: !isEn ? vocab.exampleMeaning : `Key word: "${vocab.word}"`,
        context: `Vocabulary: ${vocab.word}`,
      });
    }
  }

  const uniqueMap = new Map<string, (typeof candidateSentences)[number]>();
  for (const item of candidateSentences) {
    uniqueMap.set(item.english.toLowerCase(), item);
  }

  const picked = shuffleArray(Array.from(uniqueMap.values())).slice(0, count);

  return picked.map((item) => {
    const cleanExpected = item.english.replace(/[.!?]+$/, '').trim();
    const rawTokens = chunkSentenceIntoTokens(item.english.trim());
    let shuffledTokens = shuffleArray(rawTokens);

    if (shuffledTokens.join(' ') === rawTokens.join(' ') && rawTokens.length > 1) {
      shuffledTokens = [...rawTokens.slice(1), rawTokens[0]];
    }

    const orderingEx: WordOrderingExercise = {
      id: makeUniqueId('gen-order'),
      levelId,
      type: 'word-ordering',
      prompt: isEn
        ? 'Arrange the shuffled segments in the correct syntactic order to form a coherent sentence:'
        : 'Nhấn chọn các từ/cụm từ theo đúng trật tự ngữ pháp để ghép thành câu hoàn chỉnh:',
      tokens: shuffledTokens,
      acceptedAnswers: [cleanExpected],
      hint: item.hint,
      explanation: isEn
        ? `Original sentence (${item.context}): "${item.english}"`
        : `Câu chuẩn (${item.context}): "${item.english}"${item.hint ? ` — Nghĩa: ${item.hint}` : ''}`,
    };

    return {
      exercise: orderingEx,
      source: 'smart-corpus',
      sourceLabel: isEn ? 'Sentence Structure' : 'Sắp xếp câu',
    };
  });
}

/**
 * Bộ sinh dự phòng từ kho Từ vựng cục bộ (+ customWords của người học) khi mất mạng hoặc cần bù đủ số câu.
 */
function generateLocalVocabularyFallback(
  levelId: LevelId,
  customWords: VocabularyWord[],
  count: number,
): GeneratedExerciseItem[] {
  const isEn = isEnglishImmersionLevel(levelId);
  const allPool = [...customWords, ...getAllVocabulary()];
  const levelPool = allPool.filter(
    (w) => Math.abs(LEVEL_RANK[w.levelId] - LEVEL_RANK[levelId]) <= 1,
  );
  const activePool = levelPool.length >= 4 ? levelPool : allPool;

  const picked = shuffleArray(activePool).slice(0, count);
  const items: GeneratedExerciseItem[] = [];

  for (const target of picked) {
    const masked = maskWordInSentence(target.example, target.word);
    const distractors = shuffleArray(
      allPool.filter((w) => w.id !== target.id),
    )
      .slice(0, 3)
      .map((w) => w.word);

    if (distractors.length < 3) {
      continue;
    }

    const options = shuffleArray([target.word, ...distractors]);
    const correctOptionIndex = options.findIndex((o) => o === target.word);

    const ex: MultipleChoiceExercise = {
      id: makeUniqueId('gen-local-voc'),
      levelId,
      type: 'multiple-choice',
      prompt: masked
        ? isEn
          ? `Select the word that best completes the sentence: "${masked.masked}"`
          : `Chọn từ phù hợp nhất để điền vào chỗ trống: "${masked.masked}"`
        : isEn
          ? `Which word matches the example context and meaning (${target.partOfSpeech})?`
          : `Từ tiếng Anh nào có nghĩa là "${target.meaning}" (${target.partOfSpeech})?`,
      options,
      correctOptionIndex,
      explanation: isEn
        ? `"${target.word}" (${target.ipa}, ${target.partOfSpeech}) fits the context: "${target.example}"`
        : `"${target.word}" (${target.ipa}) có nghĩa là "${target.meaning}". Câu đầy đủ: "${target.example}" (${target.exampleMeaning})`,
    };

    items.push({
      exercise: ex,
      source: 'smart-corpus',
      sourceLabel: isEn ? 'Core Vocabulary' : 'Từ vựng trọng tâm',
    });
  }

  return items;
}

/**
 * Hàm điều phối chính: Sinh bộ bài tập mới 100% theo Cấp độ CEFR, Kỹ năng và Chủ đề,
 * kết hợp trực tiếp Free Dictionary API + Datamuse API với Kho dữ liệu giáo trình.
 */
export async function generateSmartPracticeSet(params: {
  levelId: LevelId;
  category: PracticeCategory;
  domain: ApiTopicDomain;
  count: number;
  customWords?: VocabularyWord[];
  signal?: AbortSignal;
}): Promise<{
  items: GeneratedExerciseItem[];
  usedLiveApi: boolean;
}> {
  const { levelId, category, domain, count, customWords = [], signal } = params;

  if (category === 'sentence-order') {
    const orderItems = generateSentenceOrderExercises(levelId, count);
    if (orderItems.length < count) {
      const extra = generateVerbAndTenseExercises(
        levelId,
        count - orderItems.length,
      );
      return { items: [...orderItems, ...extra], usedLiveApi: false };
    }
    return { items: orderItems, usedLiveApi: false };
  }

  if (category === 'tenses-verbs') {
    const verbItems = generateVerbAndTenseExercises(levelId, count);
    return { items: verbItems.slice(0, count), usedLiveApi: false };
  }

  if (category === 'api-vocab') {
    const apiItems = await generateLiveApiExercises(levelId, domain, count, signal);
    const usedLiveApi = apiItems.length > 0;
    if (apiItems.length < count) {
      const fallback = generateLocalVocabularyFallback(
        levelId,
        customWords,
        count - apiItems.length,
      );
      return { items: [...apiItems, ...fallback], usedLiveApi };
    }
    return { items: apiItems.slice(0, count), usedLiveApi };
  }

  // Chế độ 'mixed': Kết hợp cả 3 nguồn (40% Live Free API + 30% Động từ/12 Thì + 30% Sắp xếp câu)
  const apiQuota = Math.max(2, Math.round(count * 0.4));
  const verbQuota = Math.max(1, Math.round(count * 0.3));
  const orderQuota = Math.max(1, count - apiQuota - verbQuota);

  const apiItems = await generateLiveApiExercises(levelId, domain, apiQuota, signal);
  const verbItems = generateVerbAndTenseExercises(levelId, verbQuota);
  const orderItems = generateSentenceOrderExercises(levelId, orderQuota);

  let combined = [...apiItems, ...verbItems, ...orderItems];
  if (combined.length < count) {
    const topUp = generateLocalVocabularyFallback(
      levelId,
      customWords,
      count - combined.length,
    );
    combined = [...combined, ...topUp];
  }

  return {
    items: shuffleArray(combined).slice(0, count),
    usedLiveApi: apiItems.length > 0,
  };
}

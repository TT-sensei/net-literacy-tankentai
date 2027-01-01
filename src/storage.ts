import type {
  EvalPerspective,
  LearningRecord,
  MinigameProgress,
  PerspectiveScores,
  SchoolYear,
  StageProgress,
  YearProgressionInfo,
} from './types';

const STORAGE_KEY = 'tt_sensei_net_literacy_v1';

export const YEAR_PROGRESSION: Record<SchoolYear, YearProgressionInfo> = {
  1: {
    year: 1,
    grade: 'low',
    stageLabel: 'きづく',
    focusSummary: 'たんまつの使い方、写真、言葉、こまったときのそうだん',
  },
  2: {
    year: 2,
    grade: 'low',
    stageLabel: '守る',
    focusSummary: '名前・写真・パスワード、知らない人へのたいおう',
  },
  3: {
    year: 3,
    grade: 'low',
    stageLabel: '考える',
    focusSummary: 'チャット、じょうほうの出どころ、ちょさくけん、こうこく',
  },
  4: {
    year: 4,
    grade: 'high',
    stageLabel: 'ひかくする',
    focusSummary: 'じょうほうのしんぎ、こうかいはんい、セキュリティ',
  },
  5: {
    year: 5,
    grade: 'high',
    stageLabel: 'はんだんする',
    focusSummary: 'じょうほうの組み合わせ、かくさん、けんり、AI',
  },
  6: {
    year: 6,
    grade: 'high',
    stageLabel: '活用する',
    focusSummary: 'ふくすうじょうほうのけんしょう、しゃかいてきせきにん、AIのてきせつなりよう',
  },
};

export const PERSPECTIVE_META: Record<
  EvalPerspective,
  { label: string; icon: string; color: string; desc: string }
> = {
  knowledge: {
    label: 'ちしき',
    icon: '📘',
    color: '#3898EC',
    desc: 'きほんてきな仕組みや用語のりかい',
  },
  awareness: {
    label: 'きづき',
    icon: '🔎',
    color: '#FF8A2B',
    desc: 'きけんや問題を発見する力',
  },
  judgment: {
    label: 'はんだん',
    icon: '🧭',
    color: '#3EC967',
    desc: 'じょうきょうにおうじた行動をえらぶ力',
  },
  explanation: {
    label: 'せつめい',
    icon: '💬',
    color: '#8B5CF6',
    desc: 'はんだんのりゆうを言葉でつたえる力',
  },
};

export function createEmptyPerspectives(): PerspectiveScores {
  return {
    knowledge: 0,
    awareness: 0,
    judgment: 0,
    explanation: 0,
  };
}

export function createEmptyMinigameProgress(): MinigameProgress {
  return {
    sortPlays: 0,
    sortBestCorrect: 0,
    sortBestStreak: 0,
    quizPlays: 0,
    quizBestCorrect: 0,
    learnedRules: [],
  };
}

export const DEFAULT_RECORD: LearningRecord = {
  schemaVersion: 2,
  grade: 'low',
  schoolYear: 2,
  mode: 'mission',
  lessonFormat: '45min',
  stages: {},
  minigames: createEmptyMinigameProgress(),
};

export function createEmptyStageProgress(): StageProgress {
  return {
    cleared: false,
    attempts: 0,
    bestQuizScore: 0,
    quizTotal: 2,
    perspectives: createEmptyPerspectives(),
    reflectionDone: false,
    reflectionText: '',
    lastPlayedAt: '',
  };
}

function sanitizeScore(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export async function loadLearningRecord(): Promise<LearningRecord> {
  let raw: Partial<LearningRecord> | null = null;
  try { const t = localStorage.getItem(STORAGE_KEY); raw = t ? JSON.parse(t) : null; } catch { raw = null; }
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_RECORD);
  }
  const mergedStages: Record<string, StageProgress> = {};
  if (raw.stages && typeof raw.stages === 'object') {
    for (const [k, v] of Object.entries(raw.stages)) {
      if (v && typeof v === 'object') {
        const sp = v as Partial<StageProgress>;
        const p = sp.perspectives as Partial<PerspectiveScores> | undefined;
        const cleared = Boolean(sp.cleared);
        mergedStages[k] = {
          cleared,
          attempts: Number.isFinite(sp.attempts) ? Number(sp.attempts) : 0,
          bestQuizScore: Number.isFinite(sp.bestQuizScore) ? Number(sp.bestQuizScore) : 0,
          quizTotal: Number.isFinite(sp.quizTotal) && Number(sp.quizTotal) > 0 ? Number(sp.quizTotal) : 2,
          perspectives: p
            ? {
                knowledge: sanitizeScore(p.knowledge),
                awareness: sanitizeScore(p.awareness),
                judgment: sanitizeScore(p.judgment),
                explanation: sanitizeScore(p.explanation),
              }
            : cleared
              ? { knowledge: 80, awareness: 80, judgment: 80, explanation: 80 }
              : createEmptyPerspectives(),
          reflectionDone: Boolean(sp.reflectionDone),
          reflectionText: typeof sp.reflectionText === 'string' ? sp.reflectionText : '',
          lastPlayedAt: typeof sp.lastPlayedAt === 'string' ? sp.lastPlayedAt : '',
        };
      }
    }
  }
  const grade = raw.grade === 'high' ? 'high' : 'low';
  const rawYear = Number(raw.schoolYear);
  const schoolYear: SchoolYear =
    rawYear >= 1 && rawYear <= 6 ? (rawYear as SchoolYear) : grade === 'high' ? 5 : 2;
  const rawMg = raw.minigames as Partial<MinigameProgress> | undefined;
  const minigames: MinigameProgress = {
    sortPlays: Number.isFinite(rawMg?.sortPlays) ? Math.max(0, Number(rawMg?.sortPlays)) : 0,
    sortBestCorrect: Number.isFinite(rawMg?.sortBestCorrect) ? Math.max(0, Number(rawMg?.sortBestCorrect)) : 0,
    sortBestStreak: Number.isFinite(rawMg?.sortBestStreak) ? Math.max(0, Number(rawMg?.sortBestStreak)) : 0,
    quizPlays: Number.isFinite(rawMg?.quizPlays) ? Math.max(0, Number(rawMg?.quizPlays)) : 0,
    quizBestCorrect: Number.isFinite(rawMg?.quizBestCorrect) ? Math.max(0, Number(rawMg?.quizBestCorrect)) : 0,
    learnedRules: Array.isArray(rawMg?.learnedRules)
      ? rawMg.learnedRules.filter((x): x is string => typeof x === 'string').slice(0, 60)
      : [],
  };
  return {
    schemaVersion: 2,
    grade: YEAR_PROGRESSION[schoolYear].grade,
    schoolYear,
    mode: raw.mode === 'lesson' ? 'lesson' : 'mission',
    lessonFormat: raw.lessonFormat === '15min' ? '15min' : '45min',
    stages: mergedStages,
    minigames,
  };
}

export function computeOverallPerspectives(record: LearningRecord): PerspectiveScores {
  const clearedList = Object.values(record.stages).filter((s) => s.cleared);
  if (clearedList.length === 0) return createEmptyPerspectives();
  const sum = clearedList.reduce(
    (acc, s) => {
      acc.knowledge += s.perspectives?.knowledge ?? 0;
      acc.awareness += s.perspectives?.awareness ?? 0;
      acc.judgment += s.perspectives?.judgment ?? 0;
      acc.explanation += s.perspectives?.explanation ?? 0;
      return acc;
    },
    createEmptyPerspectives(),
  );
  const count = clearedList.length;
  return {
    knowledge: Math.round(sum.knowledge / count),
    awareness: Math.round(sum.awareness / count),
    judgment: Math.round(sum.judgment / count),
    explanation: Math.round(sum.explanation / count),
  };
}

export async function saveLearningRecord(record: LearningRecord): Promise<void> {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(record)); } catch { /* ignore */ }
}

export function bindAutoSave(getRecord: () => LearningRecord): () => void {
  const save = () => { void saveLearningRecord(getRecord()); };
  const timer = window.setInterval(save, 15000);
  const onVis = () => { if (document.visibilityState === 'hidden') save(); };
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('beforeunload', save);
  return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('beforeunload', save); };
}

export function getDetectiveRank(
  clearedCount: number,
  totalStages = 10,
): {
  title: string;
  nextHint: string;
  isMaster: boolean;
} {
  if (clearedCount >= totalStages) {
    return {
      title: 'サイバーたんていマスター',
      nextHint: `全${totalStages}ステージをせいは！これからも安全に楽しくネットを使おう！`,
      isMaster: true,
    };
  }
  if (clearedCount >= 5) {
    return {
      title: 'すごうでサイバーたんてい',
      nextHint: `あと ${totalStages - clearedCount} ステージでマスターにんていしょう！`,
      isMaster: false,
    };
  }
  if (clearedCount >= 2) {
    return {
      title: 'かけだしサイバーたんてい',
      nextHint: `あと ${5 - clearedCount} ステージで「すごうでたんてい」にランクアップ！`,
      isMaster: false,
    };
  }
  return {
    title: 'みならいたんけんたいいん',
    nextHint: 'まずは2つのステージをクリアしてステッカーを集めよう！',
    isMaster: false,
  };
}

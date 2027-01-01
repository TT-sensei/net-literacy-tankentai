export type StudentId = 'nami' | 'riku' | 'sora' | 'saku' | 'kai' | 'tsuki';

export interface StudentProfile {
  id: StudentId;
  name: string;
  alt: string;
  sprite: string;
  color: string;
  tintBg: string;
  roleTag: string;
}

export const STUDENT_IDS: StudentId[] = ['nami', 'riku', 'sora', 'saku', 'kai', 'tsuki'];

export const STUDENT_PROFILES: Record<StudentId, StudentProfile> = {
  nami: {
    id: 'nami',
    name: 'なみ',
    alt: 'クラスメイトのなみ',
    sprite: 'assets/characters/nami.webp',
    color: '#3B82F6',
    tintBg: 'linear-gradient(180deg, #F2F7FF 0%, #E3EEFF 100%)',
    roleTag: 'きづき係',
  },
  riku: {
    id: 'riku',
    name: 'りく',
    alt: 'クラスメイトのりく',
    sprite: 'assets/characters/riku.webp',
    color: '#2563EB',
    tintBg: 'linear-gradient(180deg, #F1F5FF 0%, #E0E8FF 100%)',
    roleTag: 'しらべ係',
  },
  sora: {
    id: 'sora',
    name: 'そら',
    alt: 'クラスメイトのそら',
    sprite: 'assets/characters/sora.webp',
    color: '#0284C7',
    tintBg: 'linear-gradient(180deg, #EFFAFF 0%, #DCF2FF 100%)',
    roleTag: 'チャレンジ係',
  },
  saku: {
    id: 'saku',
    name: 'さく',
    alt: 'クラスメイトのさく',
    sprite: 'assets/characters/saku.webp',
    color: '#D9468F',
    tintBg: 'linear-gradient(180deg, #FFF3F9 0%, #FFE4F1 100%)',
    roleTag: 'アイデア係',
  },
  kai: {
    id: 'kai',
    name: 'かい',
    alt: 'クラスメイトのかい',
    sprite: 'assets/characters/kai.webp',
    color: '#0D9488',
    tintBg: 'linear-gradient(180deg, #F0FDFA 0%, #DCF8F2 100%)',
    roleTag: 'ものしり係',
  },
  tsuki: {
    id: 'tsuki',
    name: 'つき',
    alt: 'クラスメイトのつき',
    sprite: 'assets/characters/tsuki.webp',
    color: '#F97316',
    tintBg: 'linear-gradient(180deg, #FFF8F0 0%, #FFECD6 100%)',
    roleTag: 'まとめ係',
  },
};

export const ALL_STUDENT_SPRITES: string[] = STUDENT_IDS.map((id) => STUDENT_PROFILES[id].sprite);

/** Featured student casts for each stage (balanced so all 6 appear across Stages 01-10). */
export const STAGE_CAST: Record<string, StudentId[]> = {
  'stage-01': ['kai', 'nami', 'sora'],
  'stage-02': ['sora', 'nami', 'tsuki'],
  'stage-03': ['kai', 'riku', 'tsuki'],
  'stage-04': ['riku', 'saku', 'kai'],
  'stage-05': ['saku', 'sora', 'nami'],
  'stage-06': ['saku', 'tsuki', 'riku'],
  'stage-07': ['sora', 'kai', 'tsuki'],
  'stage-08': ['tsuki', 'riku', 'saku'],
  'stage-09': ['riku', 'nami', 'kai'],
  'stage-10': ['sora', 'nami', 'saku'],
};

/** Step-specific student cast overrides so scene illustrations match the exact characters in each scenario. */
const STEP_CAST: Record<string, StudentId[]> = {
  's1-2': ['kai', 'nami'],
  's1-3': ['sora', 'nami', 'tsuki'],
  's1-5': ['tsuki', 'kai'],
  's2-4': ['sora', 'nami'],
  's2-5': ['nami', 'tsuki'],
  's3-2': ['kai', 'riku'],
  's3-3': ['riku', 'tsuki'],
  's4-4': ['riku', 'saku'],
  's4-5': ['saku', 'kai'],
  's5-4': ['saku', 'sora'],
  's6-2': ['saku', 'tsuki'],
  's6-3': ['sora', 'riku'],
  's7-2': ['sora', 'kai'],
  's7-3': ['sora', 'tsuki'],
  's8-4': ['saku', 'riku'],
  's8-5': ['tsuki', 'saku'],
  's9-b': ['riku', 'kai'],
  's9-c': ['riku', 'nami'],
  's10-1': ['sora', 'nami'],
  's10-2': ['nami', 'riku'],
  's10-3': ['sora', 'nami', 'saku'],
};

export function getStageCast(stageId: string): StudentId[] {
  return STAGE_CAST[stageId] ?? ['tsuki', 'kai', 'nami'];
}

export function getStepCast(stageId: string, stepId?: string): StudentId[] {
  if (stepId && STEP_CAST[stepId]) {
    return STEP_CAST[stepId];
  }
  return getStageCast(stageId).slice(0, 2);
}

/** Resolve a chat sender name to one of the 6 uploaded student characters when applicable. */
export function resolveChatStudent(sender: string): StudentProfile | null {
  if (sender.includes('なみ')) return STUDENT_PROFILES.nami;
  if (sender.includes('りく')) return STUDENT_PROFILES.riku;
  if (sender.includes('そら')) return STUDENT_PROFILES.sora;
  if (sender.includes('さく')) return STUDENT_PROFILES.saku;
  if (sender.includes('かい')) return STUDENT_PROFILES.kai;
  if (sender.includes('つき')) return STUDENT_PROFILES.tsuki;
  if (sender.includes('ともだち')) return STUDENT_PROFILES.saku;
  return null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderCharSpeechHtml(
  who: StudentId,
  text: string,
  opts?: { name?: string; compact?: boolean; align?: 'left' | 'right'; tone?: 'default' | 'good' | 'nudge' },
): string {
  const meta = STUDENT_PROFILES[who];
  const label = opts?.name ?? meta.name;
  const compactCls = opts?.compact ? ' is-compact' : '';
  const alignCls = opts?.align === 'right' ? ' is-right' : '';
  const toneCls = opts?.tone && opts.tone !== 'default' ? ` tone-${opts.tone}` : '';

  return `
    <div class="char-speech role-${who}${compactCls}${alignCls}${toneCls}" style="--char-accent:${meta.color};--char-bg:${meta.tintBg};">
      <div class="char-speech-avatar">
        <img src="${meta.sprite}" alt="${escapeHtml(meta.alt)}" loading="eager" />
      </div>
      <div class="char-speech-bubble">
        <span class="char-speech-name" style="background:${meta.color};">${escapeHtml(label)}</span>
        <p class="char-speech-text">${escapeHtml(text)}</p>
      </div>
    </div>
  `;
}

export function renderDuoBannerHtml(
  leftWho: StudentId,
  leftText: string,
  rightWho: StudentId,
  rightText: string,
  opts?: { compact?: boolean },
): string {
  const compactCls = opts?.compact ? ' is-compact' : '';
  return `
    <div class="char-duo-banner${compactCls}">
      ${renderCharSpeechHtml(leftWho, leftText, { compact: opts?.compact, align: 'left' })}
      ${renderCharSpeechHtml(rightWho, rightText, { compact: opts?.compact, align: 'right' })}
    </div>
  `;
}

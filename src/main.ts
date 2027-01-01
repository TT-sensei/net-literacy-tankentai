import { gameAudio } from './audio';
import {
  getDiscussionItems,
  getStageCurriculumMeta,
  SIX_POWER_ORDER,
  SIX_POWERS,
} from './data/curriculumMeta';
import { createSceneFigureElement, getStageSceneArt } from './data/sceneArt';
import { ALL_STAGES, getStageById, getStageByNumber } from './data/stages';
import { pickText, renderStep, type StepEvaluationEvent } from './engine/interactions';
import { triggerWorksheetPrint } from './engine/printSheet';
import {
  ALL_STUDENT_SPRITES,
  getStageCast,
  renderCharSpeechHtml,
  renderDuoBannerHtml,
  STUDENT_IDS,
  STUDENT_PROFILES,
} from './ui/characters';
import { MinigameCornerController } from './ui/minigameCorner';
import {
  bindAutoSave,
  computeOverallPerspectives,
  createEmptyMinigameProgress,
  createEmptyPerspectives,
  createEmptyStageProgress,
  getDetectiveRank,
  loadLearningRecord,
  PERSPECTIVE_META,
  saveLearningRecord,
  YEAR_PROGRESSION,
} from './storage';
import type {
  AppMode,
  EvalPerspective,
  GameStateSnapshot,
  GradeLevel,
  LearningRecord,
  LessonFormat,
  PerspectiveScores,
  SchoolYear,
  StageDefinition,
} from './types';

type Screen = 'title' | 'hub' | 'stage' | 'records' | 'minigame';
type StagePhase =
  | 'intro'
  | `step-${number}`
  | 'knowledge'
  | 'discussion'
  | 'quiz'
  | 'reflection'
  | 'complete';

const PERSPECTIVE_ORDER: EvalPerspective[] = ['knowledge', 'awareness', 'judgment', 'explanation'];
const SCHOOL_YEARS: SchoolYear[] = [1, 2, 3, 4, 5, 6];

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function perspectiveRankLabel(score: number): string {
  if (score >= 90) return '◎ ばっちり！';
  if (score >= 75) return '○ よくできた！';
  if (score > 0) return '△ のびしろあり';
  return 'ー みちょうせん';
}

function renderPerspectivesGridHtml(scores: PerspectiveScores, compact = false): string {
  return `
    <div class="persp-grid ${compact ? 'is-compact' : ''}">
      ${PERSPECTIVE_ORDER.map((key) => {
        const meta = PERSPECTIVE_META[key];
        const val = Math.max(0, Math.min(100, scores[key] ?? 0));
        return `
          <div class="persp-card" style="--persp-color:${meta.color}">
            <div class="persp-head">
              <span class="persp-name">${meta.icon} ${meta.label}</span>
              <span class="persp-val">${val > 0 ? `${val}%` : 'ー'}</span>
            </div>
            <div class="persp-bar-bg">
              <div class="persp-bar-fill" style="width:${val}%;background:${meta.color};"></div>
            </div>
            ${
              compact
                ? ''
                : `<div class="persp-foot"><span>${escapeHtml(meta.desc)}</span><strong>${perspectiveRankLabel(val)}</strong></div>`
            }
          </div>
        `;
      }).join('')}
    </div>
  `;
}

class NetLiteracyApp {
  private root: HTMLElement;
  private record: LearningRecord = {
    schemaVersion: 2,
    grade: 'low',
    schoolYear: 2,
    mode: 'mission',
    lessonFormat: '45min',
    stages: {},
    minigames: createEmptyMinigameProgress(),
  };
  private screen: Screen = 'title';
  private activeStage: StageDefinition | null = null;
  private phase: StagePhase = 'intro';
  private quizIndex = 0;
  private quizCorrectThisRun = 0;
  private quizFirstTryThisRun = 0;
  private quizHadWrongOnCurrent = false;
  private quizHintLevel = 0;
  private stepEvalsThisRun: StepEvaluationEvent[] = [];
  private lastRunPerspectives: PerspectiveScores = createEmptyPerspectives();
  private teacherNotesOpen = false;
  private thinkingModalOpen = false;
  private thinkingSecondsLeft = 60;
  private thinkingInterval: number | null = null;
  private selectedReflectionChoice = '';
  private reflectionDraft = '';
  private paused = false;
  private minigameCorner: MinigameCornerController;

  constructor(root: HTMLElement) {
    this.root = root;
    this.minigameCorner = new MinigameCornerController({
      getRecord: () => this.record,
      persist: () => this.persist(),
      onExitToHub: () => {
        this.screen = 'hub';
        this.activeStage = null;
        this.render();
      },
      onStateChange: () => {
        this.render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    });
  }

  async init(): Promise<void> {
    this.record = await loadLearningRecord();
    bindAutoSave(() => this.record);
    this.registerWindowHandle();
    [
      ...ALL_STUDENT_SPRITES,
      'assets/sprites/photo_stage2.webp',
      'assets/sprites/photo_stage6.webp',
      'assets/sprites/photo_stage9.webp',
      'assets/sprites/parked_car.webp',
      'assets/sprites/master_badge.webp',
    ].forEach((src) => {
      const img = new Image();
      img.src = src;
    });
    this.render();
  }

  private getClearedCount(): number {
    return ALL_STAGES.filter((s) => this.record.stages[s.id]?.cleared).length;
  }

  private getStateSnapshot(): GameStateSnapshot {
    const clearedCount = this.getClearedCount();
    const rank = getDetectiveRank(clearedCount, ALL_STAGES.length);
    return {
      screen: this.screen,
      mode: this.record.mode,
      lessonFormat: this.record.lessonFormat,
      grade: this.record.grade,
      schoolYear: this.record.schoolYear,
      activeStageId: this.activeStage?.id ?? null,
      phase: this.phase,
      clearedCount,
      totalStages: ALL_STAGES.length,
      score: clearedCount * 100,
      lives: 3,
      perspectives: computeOverallPerspectives(this.record),
      player: {
        rank: rank.title,
        stickers: clearedCount,
      },
    };
  }

  private syncWindowState(): void {
    if (window.game) {
      window.game.state = this.getStateSnapshot();
    }
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.getStateSnapshot(),
      sim: (seconds: number) => {
        if (this.thinkingModalOpen && !this.paused && seconds > 0) {
          this.thinkingSecondsLeft = Math.max(0, this.thinkingSecondsLeft - Math.round(seconds));
          this.updateThinkingTimerUI();
        }
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startGame: () => {
        this.startFromTitle();
      },
      openStage: (stageNumber: number) => {
        const st = getStageByNumber(stageNumber);
        if (st) this.enterStage(st.id);
      },
      openRecords: () => {
        this.screen = 'records';
        this.render();
      },
      openMinigames: (mode: 'menu' | 'sort' | 'quiz' = 'menu') => {
        this.openMinigameCorner(mode);
      },
      setMode: (mode: AppMode) => {
        this.setMode(mode);
      },
      setLessonFormat: (format: LessonFormat) => {
        this.setLessonFormat(format);
      },
      setGrade: (grade: GradeLevel) => {
        this.setGrade(grade);
      },
      setSchoolYear: (year: SchoolYear) => {
        this.setSchoolYear(year);
      },
    };
  }

  private openMinigameCorner(mode: 'menu' | 'sort' | 'quiz' = 'menu'): void {
    void gameAudio.unlockAndStartBgm();
    gameAudio.playTap();
    this.activeStage = null;
    this.minigameCorner.open(mode);
    this.screen = 'minigame';
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private persist(): void {
    void saveLearningRecord(this.record);
    this.syncWindowState();
  }

  private setGrade(grade: GradeLevel): void {
    this.record.grade = grade;
    const currentYearGrade = YEAR_PROGRESSION[this.record.schoolYear].grade;
    if (currentYearGrade !== grade) {
      this.record.schoolYear = grade === 'high' ? 5 : 2;
    }
    this.persist();
    this.render();
  }

  private setSchoolYear(year: SchoolYear): void {
    this.record.schoolYear = year;
    this.record.grade = YEAR_PROGRESSION[year].grade;
    this.persist();
    this.render();
  }

  private setMode(mode: AppMode): void {
    this.record.mode = mode;
    this.persist();
    this.render();
  }

  private setLessonFormat(format: LessonFormat): void {
    this.record.lessonFormat = format;
    if (this.phase === 'discussion' && format === '15min') {
      this.phase = 'quiz';
    }
    this.persist();
    this.render();
  }

  private startFromTitle(): void {
    void gameAudio.unlockAndStartBgm();
    gameAudio.playTap();
    this.screen = 'hub';
    this.render();
  }

  private enterStage(stageId: string): void {
    const st = getStageById(stageId);
    if (!st) return;
    void gameAudio.unlockAndStartBgm();
    gameAudio.playTap();
    this.activeStage = st;
    this.phase = 'intro';
    this.quizIndex = 0;
    this.quizCorrectThisRun = 0;
    this.quizFirstTryThisRun = 0;
    this.quizHadWrongOnCurrent = false;
    this.quizHintLevel = 0;
    this.stepEvalsThisRun = [];
    this.lastRunPerspectives = createEmptyPerspectives();
    this.teacherNotesOpen = false;
    this.selectedReflectionChoice = '';
    this.reflectionDraft = this.record.stages[st.id]?.reflectionText ?? '';

    const prev = this.record.stages[st.id] ?? createEmptyStageProgress();
    prev.attempts += 1;
    prev.lastPlayedAt = new Date().toISOString();
    this.record.stages[st.id] = prev;
    this.persist();

    this.screen = 'stage';
    this.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  private getPhaseOrder(stage?: StageDefinition | null): StagePhase[] {
    const st = stage ?? this.activeStage;
    const stepPhases: StagePhase[] = st
      ? st.steps.map((_, i) => `step-${i}` as StagePhase)
      : ['step-0', 'step-1', 'step-2'];
    if (this.record.mode === 'lesson' && this.record.lessonFormat === '45min') {
      return ['intro', ...stepPhases, 'knowledge', 'discussion', 'quiz', 'reflection', 'complete'];
    }
    return ['intro', ...stepPhases, 'knowledge', 'quiz', 'reflection', 'complete'];
  }

  private getPhaseLabel(phase: StagePhase): string {
    if (phase === 'intro') return 'どうにゅう';
    if (phase.startsWith('step-')) {
      const idx = Number(phase.split('-')[1]);
      return `たいけん${idx + 1}`;
    }
    const labels: Record<string, string> = {
      knowledge: 'かいせつ',
      discussion: '話し合い',
      quiz: 'かくにんもんだい',
      reflection: 'ふりかえり',
      complete: 'スタンプ',
    };
    return labels[phase] ?? phase;
  }

  private advancePhase(evalEvent?: StepEvaluationEvent): void {
    if (evalEvent) {
      this.stepEvalsThisRun = this.stepEvalsThisRun.filter((e) => e.stepId !== evalEvent.stepId);
      this.stepEvalsThisRun.push(evalEvent);
    }
    const order = this.getPhaseOrder();
    const idx = order.indexOf(this.phase);
    if (idx >= 0 && idx < order.length - 1) {
      this.phase = order[idx + 1];
      this.quizIndex = 0;
      this.quizHintLevel = 0;
      this.quizHadWrongOnCurrent = false;
      if (this.phase === 'complete' && this.activeStage) {
        this.markStageCleared(this.activeStage);
      }
      this.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private goPrevPhase(): void {
    const order = this.getPhaseOrder();
    const idx = order.indexOf(this.phase);
    if (idx > 0) {
      this.phase = order[idx - 1];
      this.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  private computeRunPerspectives(stage: StageDefinition): PerspectiveScores {
    const scoreFor = (p: EvalPerspective, fallback: number): number => {
      const evs = this.stepEvalsThisRun.filter((e) => e.perspective === p);
      if (evs.length === 0) return fallback;
      const avg =
        evs.reduce((acc, ev) => {
          let s = ev.firstTryGood ? 100 : 82;
          s -= Math.min(12, ev.hintsUsed * 4);
          return acc + Math.max(70, s);
        }, 0) / evs.length;
      return Math.round(avg);
    };

    const quizTotal = Math.max(1, stage.quiz.length);
    const quizRatio = this.quizFirstTryThisRun / quizTotal;
    const knowledgeFromQuiz = Math.round(75 + quizRatio * 25);
    const knowledgeSteps = this.stepEvalsThisRun.filter((e) => e.perspective === 'knowledge');
    const knowledge =
      knowledgeSteps.length > 0
        ? Math.round((knowledgeFromQuiz + scoreFor('knowledge', knowledgeFromQuiz)) / 2)
        : knowledgeFromQuiz;

    const awareness = scoreFor('awareness', 85);
    const judgment = scoreFor('judgment', 85);

    const reflText = (this.reflectionDraft || this.selectedReflectionChoice || '').trim();
    const reflBase = reflText.length >= 16 ? 98 : reflText.length > 0 ? 88 : 78;
    const expSteps = this.stepEvalsThisRun.filter((e) => e.perspective === 'explanation');
    const explanation =
      expSteps.length > 0 ? Math.round((reflBase + scoreFor('explanation', reflBase)) / 2) : reflBase;

    return {
      knowledge: Math.min(100, Math.max(70, knowledge)),
      awareness: Math.min(100, Math.max(70, awareness)),
      judgment: Math.min(100, Math.max(70, judgment)),
      explanation: Math.min(100, Math.max(70, explanation)),
    };
  }

  private markStageCleared(stage: StageDefinition): void {
    const wasAllCleared = this.getClearedCount() >= ALL_STAGES.length;
    const sp = this.record.stages[stage.id] ?? createEmptyStageProgress();
    const runPersp = this.computeRunPerspectives(stage);
    this.lastRunPerspectives = runPersp;

    sp.cleared = true;
    sp.bestQuizScore = Math.max(sp.bestQuizScore, this.quizCorrectThisRun);
    sp.quizTotal = stage.quiz.length;
    sp.perspectives = {
      knowledge: Math.max(sp.perspectives?.knowledge ?? 0, runPersp.knowledge),
      awareness: Math.max(sp.perspectives?.awareness ?? 0, runPersp.awareness),
      judgment: Math.max(sp.perspectives?.judgment ?? 0, runPersp.judgment),
      explanation: Math.max(sp.perspectives?.explanation ?? 0, runPersp.explanation),
    };
    sp.reflectionDone = true;
    sp.reflectionText = this.reflectionDraft || this.selectedReflectionChoice || sp.reflectionText;
    sp.lastPlayedAt = new Date().toISOString();
    this.record.stages[stage.id] = sp;
    this.persist();

    const isNowAllCleared = this.getClearedCount() >= ALL_STAGES.length;
    if (!wasAllCleared && isNowAllCleared) {
      gameAudio.playFanfare();
    } else {
      gameAudio.playStamp();
    }
  }

  private toggleFullscreen(): void {
    gameAudio.playTap();
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }

  private openThinkingModal(seconds: number): void {
    gameAudio.playTap();
    this.thinkingSecondsLeft = seconds;
    this.thinkingModalOpen = true;
    this.clearThinkingInterval();
    this.thinkingInterval = window.setInterval(() => {
      if (!this.paused && this.thinkingSecondsLeft > 0) {
        this.thinkingSecondsLeft -= 1;
        this.updateThinkingTimerUI();
      }
    }, 1000);
    this.render();
  }

  private closeThinkingModal(): void {
    gameAudio.playTap();
    this.thinkingModalOpen = false;
    this.clearThinkingInterval();
    this.render();
  }

  private clearThinkingInterval(): void {
    if (this.thinkingInterval !== null) {
      window.clearInterval(this.thinkingInterval);
      this.thinkingInterval = null;
    }
  }

  private updateThinkingTimerUI(): void {
    const el = document.getElementById('thinking-timer-val');
    if (!el) return;
    const m = Math.floor(this.thinkingSecondsLeft / 60);
    const s = this.thinkingSecondsLeft % 60;
    el.textContent = `${m}:${s.toString().padStart(2, '0')}`;
  }

  // ===== RENDERERS =====
  private render(): void {
    this.syncWindowState();
    this.root.innerHTML = '';

    if (this.screen === 'title') {
      this.renderTitleScreen();
      return;
    }

    this.renderTopBar();

    if (this.screen === 'hub') {
      this.renderHubScreen();
    } else if (this.screen === 'stage' && this.activeStage) {
      this.renderStageScreen(this.activeStage);
    } else if (this.screen === 'records') {
      this.renderRecordsScreen();
    } else if (this.screen === 'minigame') {
      const slot = document.createElement('div');
      this.minigameCorner.render(slot);
      this.root.appendChild(slot);
    }

    if (this.thinkingModalOpen) {
      this.renderThinkingModal();
    }
  }

  private renderTitleScreen(): void {
    const wrap = document.createElement('div');
    wrap.className = 'title-screen';
    const yearInfo = YEAR_PROGRESSION[this.record.schoolYear];

    wrap.innerHTML = `
      <div class="title-content pop-in">
        <div class="title-badge-top">🧭 小学生6年間のたいけんがたネットリテラシーきょうざい（全${ALL_STAGES.length}ステージ）</div>
        <div class="title-logo-box">
          <h1 class="title-main"><span class="accent-tt">TT-sensei</span> ネットリテラシーたんけんたい</h1>
          <p class="title-sub">「知っている」から「自分ではんだんできる」へ！</p>
        </div>
        <div class="title-team-bubble">💬 6人のクラスメイトと いっしょに ネットのひみつをたんけんしよう！</div>
        <div class="title-cast title-cast-six">
          ${STUDENT_IDS.map((id) => {
            const st = STUDENT_PROFILES[id];
            return `
              <div class="title-cast-card cast-card-${id}">
                <img class="cast-sprite" src="${st.sprite}" alt="${escapeHtml(st.alt)}" />
                <span class="cast-nameplate" style="background:${st.color};">${escapeHtml(st.name)}</span>
              </div>
            `;
          }).join('')}
        </div>
        <div class="title-setup-panel">
          <div class="setup-group">
            <div class="setup-label">🎒 学年・はったつだんかい（いま：${yearInfo.year}年「${yearInfo.stageLabel}」）</div>
            <div class="seg-row">
              <button type="button" class="seg-btn ${this.record.grade === 'low' ? 'is-active' : ''}" data-grade="low">てい学年（1〜3年）</button>
              <button type="button" class="seg-btn ${this.record.grade === 'high' ? 'is-active' : ''}" data-grade="high">中・高学年（4〜6年）</button>
            </div>
            <div class="year-pill-row">
              ${SCHOOL_YEARS.map((y) => {
                const info = YEAR_PROGRESSION[y];
                return `<button type="button" class="year-pill ${this.record.schoolYear === y ? 'is-active' : ''}" data-year="${y}">
                  <span>${y}年</span><small>${info.stageLabel}</small>
                </button>`;
              }).join('')}
            </div>
          </div>
          <div class="setup-group">
            <div class="setup-label">🏫 モードをえらぼう</div>
            <div class="seg-row">
              <button type="button" class="seg-btn ${this.record.mode === 'mission' ? 'is-active-orange' : ''}" data-mode="mission">ミッション（5〜10分）</button>
              <button type="button" class="seg-btn ${this.record.mode === 'lesson' ? 'is-active-orange' : ''}" data-mode="lesson">じゅぎょうモード（15分／45分）</button>
            </div>
            ${
              this.record.mode === 'lesson'
                ? `<div class="seg-row seg-row-sub">
                    <button type="button" class="seg-btn seg-btn-sm ${this.record.lessonFormat === '15min' ? 'is-active-teal' : ''}" data-format="15min">⏱ 15分モジュール（朝の会・帰りの会）</button>
                    <button type="button" class="seg-btn seg-btn-sm ${this.record.lessonFormat === '45min' ? 'is-active-teal' : ''}" data-format="45min">📚 45分じゅぎょう（じっくり話し合い）</button>
                  </div>`
                : ''
            }
            <div class="year-focus-note">✨ ${yearInfo.year}年のめやす：${escapeHtml(yearInfo.focusSummary)}</div>
          </div>
        </div>
        <div class="title-cta-row">
          <button type="button" id="start-btn" class="btn-primary title-start-btn">🚀 たんけんをはじめる！</button>
          <button type="button" id="title-minigame-btn" class="btn-secondary title-minigame-btn">🎮 ミニゲーム・クイズ</button>
        </div>
      </div>
    `;

    wrap.querySelectorAll('[data-grade]').forEach((el) => {
      el.addEventListener('click', () => {
        gameAudio.playTap();
        const g = (el as HTMLElement).dataset.grade as GradeLevel;
        this.setGrade(g);
      });
    });

    wrap.querySelectorAll('[data-year]').forEach((el) => {
      el.addEventListener('click', () => {
        gameAudio.playTap();
        const y = Number((el as HTMLElement).dataset.year) as SchoolYear;
        this.setSchoolYear(y);
      });
    });

    wrap.querySelectorAll('[data-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        gameAudio.playTap();
        const m = (el as HTMLElement).dataset.mode as AppMode;
        this.setMode(m);
      });
    });

    wrap.querySelectorAll('[data-format]').forEach((el) => {
      el.addEventListener('click', () => {
        gameAudio.playTap();
        const f = (el as HTMLElement).dataset.format as LessonFormat;
        this.setLessonFormat(f);
      });
    });

    wrap.querySelector('#start-btn')?.addEventListener('click', () => {
      this.startFromTitle();
    });

    wrap.querySelector('#title-minigame-btn')?.addEventListener('click', () => {
      this.openMinigameCorner('menu');
    });

    this.root.appendChild(wrap);
  }

  private renderTopBar(): void {
    const bar = document.createElement('header');
    bar.className = 'topbar';
    const isLesson = this.record.mode === 'lesson';
    const muted = gameAudio.isMuted();
    const yearInfo = YEAR_PROGRESSION[this.record.schoolYear];

    bar.innerHTML = `
      <div class="topbar-left">
        <button type="button" class="brand-btn" id="nav-home">🧭 たんけんマップ</button>
      </div>
      <div class="topbar-controls">
        <button type="button" class="mini-toggle ${this.screen === 'minigame' ? 'is-minigame-active' : ''}" id="nav-minigame">🎮 ミニゲーム・クイズ</button>
        <button type="button" class="mini-toggle" id="toggle-grade" title="タップでてい学年／中・高学年をきりかえ">
          🎒 ${yearInfo.year}年:${yearInfo.stageLabel} (${this.record.grade === 'low' ? '1〜3年' : '4〜6年'})
        </button>
        <button type="button" class="mini-toggle ${isLesson ? 'mode-lesson' : 'mode-mission'}" id="toggle-mode">
          ${isLesson ? `🏫 じゅぎょう(${this.record.lessonFormat === '15min' ? '15分' : '45分'})` : '🎯 ミッション'}
        </button>
        <button type="button" class="mini-toggle" id="nav-records">🏅 スタンプ帳 (${this.getClearedCount()}/${ALL_STAGES.length})</button>
        ${isLesson ? '<button type="button" class="mini-toggle" id="btn-fullscreen">⛶ 全画面</button>' : ''}
        <button type="button" class="mini-toggle" id="toggle-mute">${muted ? '🔇 音OFF' : '🔊 音ON'}</button>
      </div>
    `;

    bar.querySelector('#nav-home')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.screen = 'hub';
      this.activeStage = null;
      this.render();
    });

    bar.querySelector('#nav-minigame')?.addEventListener('click', () => {
      this.openMinigameCorner('menu');
    });

    bar.querySelector('#toggle-grade')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.setGrade(this.record.grade === 'low' ? 'high' : 'low');
    });

    bar.querySelector('#toggle-mode')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.setMode(this.record.mode === 'mission' ? 'lesson' : 'mission');
    });

    bar.querySelector('#nav-records')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.screen = 'records';
      this.render();
    });

    bar.querySelector('#btn-fullscreen')?.addEventListener('click', () => {
      this.toggleFullscreen();
    });

    bar.querySelector('#toggle-mute')?.addEventListener('click', () => {
      gameAudio.toggleMute();
      this.render();
    });

    this.root.appendChild(bar);
  }

  private renderHubScreen(): void {
    const grade = this.record.grade;
    const yearInfo = YEAR_PROGRESSION[this.record.schoolYear];
    const clearedCount = this.getClearedCount();
    const rank = getDetectiveRank(clearedCount, ALL_STAGES.length);
    const nextStage = ALL_STAGES.find((s) => !this.record.stages[s.id]?.cleared) ?? ALL_STAGES[0];
    const nextCurr = getStageCurriculumMeta(nextStage.id);
    const mgProg = this.record.minigames ?? createEmptyMinigameProgress();
    const mgLearned = mgProg.learnedRules.length;

    const page = document.createElement('main');
    page.className = 'page-wrap pop-in';

    page.innerHTML = `
      <section class="hub-hero">
        <div class="hub-hero-team" aria-label="たんけんたいの6人">
          ${STUDENT_IDS.map((id) => {
            const st = STUDENT_PROFILES[id];
            return `<img class="hub-team-char" src="${st.sprite}" alt="${escapeHtml(st.alt)}" />`;
          }).join('')}
        </div>
        <div>
          <span class="hub-hero-badge">⭐ きょうのミッション</span>
          <h2 class="hub-hero-title">STAGE ${String(nextStage.number).padStart(2, '0')}：${escapeHtml(nextStage.title)}</h2>
          <p class="hub-hero-desc">${escapeHtml(pickText(nextStage.objective, grade))}</p>
          <div class="hub-hero-speech">🎒 ${yearInfo.year}年の注目：${escapeHtml(nextCurr.yearFocus[this.record.schoolYear])}</div>
        </div>
        <button type="button" class="btn-primary" id="hero-start-btn">ちょうせんする！ ▶</button>
      </section>

      <section class="progression-strip">
        <div class="progression-head">
          <strong>📚 6年間の学しゅうけいとう：${yearInfo.year}年生「${yearInfo.stageLabel}」だんかい</strong>
          <span>${escapeHtml(yearInfo.focusSummary)}</span>
        </div>
        <div class="year-pill-row">
          ${SCHOOL_YEARS.map((y) => {
            const info = YEAR_PROGRESSION[y];
            return `<button type="button" class="year-pill ${this.record.schoolYear === y ? 'is-active' : ''}" data-hub-year="${y}">
              <span>${y}年</span><small>${info.stageLabel}</small>
            </button>`;
          }).join('')}
        </div>
      </section>

      <section class="rank-strip">
        <div class="rank-info">
          <span class="rank-pill">🕵️ ${escapeHtml(rank.title)}</span>
          <span style="font-size:13px;font-weight:800;color:#5C3D28;">${escapeHtml(rank.nextHint)}</span>
        </div>
        <div class="progress-bar-wrap">
          <div style="font-size:12px;font-weight:900;margin-bottom:4px;">スタンプかくとく：${clearedCount} / ${ALL_STAGES.length}</div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" style="width:${(clearedCount / ALL_STAGES.length) * 100}%"></div>
          </div>
        </div>
      </section>

      <section class="mg-hub-banner" aria-label="ミニゲーム・クイズ コーナー">
        <div class="mg-hub-banner-left">
          <span class="mg-hub-tag">🎮 いきぬき＆ふくしゅう</span>
          <div class="mg-hub-title">6人の ミニゲーム・クイズ コーナー</div>
          <p class="mg-hub-desc">
            スピードしわけや 3たくクイズで ネットのあんぜんルールを 楽しくおぼえよう！${
              mgLearned > 0 ? `（おぼえたルール ${mgLearned}こ）` : ''
            }
          </p>
        </div>
        <div class="mg-hub-banner-actions">
          <button type="button" class="btn-secondary mg-hub-quick-btn" id="hub-mg-sort">⚡ スピードしわけ</button>
          <button type="button" class="btn-secondary mg-hub-quick-btn" id="hub-mg-quiz">🎯 6人のクイズ</button>
          <button type="button" class="btn-primary mg-hub-open-btn" id="hub-mg-open">🎮 あそぶ ▶</button>
        </div>
      </section>

      <div class="stage-grid" id="stage-grid"></div>
    `;

    page.querySelector('#hero-start-btn')?.addEventListener('click', () => {
      this.enterStage(nextStage.id);
    });

    page.querySelector('#hub-mg-sort')?.addEventListener('click', () => {
      this.openMinigameCorner('sort');
    });
    page.querySelector('#hub-mg-quiz')?.addEventListener('click', () => {
      this.openMinigameCorner('quiz');
    });
    page.querySelector('#hub-mg-open')?.addEventListener('click', () => {
      this.openMinigameCorner('menu');
    });

    page.querySelectorAll('[data-hub-year]').forEach((el) => {
      el.addEventListener('click', () => {
        gameAudio.playTap();
        const y = Number((el as HTMLElement).dataset.hubYear) as SchoolYear;
        this.setSchoolYear(y);
      });
    });

    const grid = page.querySelector('#stage-grid') as HTMLElement;
    ALL_STAGES.forEach((st) => {
      const sp = this.record.stages[st.id];
      const cleared = Boolean(sp?.cleared);
      const sceneArt = getStageSceneArt(st.id);
      const curr = getStageCurriculumMeta(st.id);
      const pMain = SIX_POWERS[curr.primaryPower];
      const pSub = SIX_POWERS[curr.secondaryPower];
      const stageNumStr = String(st.number).padStart(2, '0');
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'stage-card';
      card.innerHTML = `
        ${
          sceneArt
            ? `<div class="stage-card-thumb">
                <img class="stage-card-thumb-bg" src="${sceneArt.src}" alt="${escapeHtml(sceneArt.alt)}" />
                <span class="stage-card-thumb-badge" style="background:${st.accentColor}">STAGE ${stageNumStr}</span>
              </div>`
            : ''
        }
        <div class="stage-card-top">
          ${sceneArt ? '' : `<span class="stage-num-badge" style="background:${st.accentColor}">STAGE ${stageNumStr}</span>`}
          <span class="six-power-chip" style="--sp-color:${pMain.color};">${pMain.icon} ${pMain.shortLabel}</span>
          <span class="six-power-chip is-sub" style="--sp-color:${pSub.color};">${pSub.icon} ${pSub.shortLabel}</span>
        </div>
        <div class="stage-card-icon-row">
          <div class="stage-icon-circle" style="background:${st.accentColor}22">${st.icon}</div>
          <div>
            <div class="stage-cat">${escapeHtml(st.category)}</div>
            <div class="stage-title">${escapeHtml(st.title)}</div>
          </div>
        </div>
        <div class="stage-card-foot">
          ${
            cleared
              ? `<span class="cleared-pill">${st.stickerIcon} クリアずみ</span>`
              : `<span class="uncleared-pill">たいけん${st.steps.length}しゅ</span>`
          }
          <span>${sp?.attempts ? `ちょうせん ${sp.attempts}回` : '▶ はじめる'}</span>
        </div>
      `;
      const thumbWrap = card.querySelector('.stage-card-thumb');
      const thumbImg = thumbWrap?.querySelector('.stage-card-thumb-bg');
      if (thumbWrap && thumbImg) {
        thumbImg.addEventListener('error', () => thumbWrap.remove());
      }
      card.addEventListener('click', () => this.enterStage(st.id));
      grid.appendChild(card);
    });

    this.root.appendChild(page);
  }

  private renderStageScreen(stage: StageDefinition): void {
    const grade = this.record.grade;
    const isLesson = this.record.mode === 'lesson';
    const order = this.getPhaseOrder(stage);
    const curIdx = order.indexOf(this.phase);

    const shell = document.createElement('main');
    shell.className = 'stage-shell';

    const headerBar = document.createElement('div');
    headerBar.className = 'stage-header-bar';
    headerBar.innerHTML = `
      <div>
        <span class="stage-num-badge" style="background:${stage.accentColor}">STAGE ${String(stage.number).padStart(2, '0')}</span>
        <strong style="margin-left:8px;font-size:17px;">${escapeHtml(stage.title)}</strong>
      </div>
      <div class="stage-breadcrumb">
        ${order
          .map((p, i) => {
            const cls = i === curIdx ? 'is-current' : i < curIdx ? 'is-done' : '';
            return `<span class="crumb ${cls}">${this.getPhaseLabel(p)}</span>`;
          })
          .join('')}
      </div>
    `;
    shell.appendChild(headerBar);

    if (isLesson) {
      const curr = getStageCurriculumMeta(stage.id);
      const plan = curr.lessonPlans[this.record.lessonFormat];
      const toolbar = document.createElement('div');
      toolbar.className = 'lesson-toolbar';
      toolbar.innerHTML = `
        <span class="lesson-badge">🏫 じゅぎょうモード：</span>
        <button type="button" class="lesson-btn ${this.record.lessonFormat === '15min' ? 'is-active-fmt' : ''}" id="lt-fmt-15">⏱ 15分モジュール</button>
        <button type="button" class="lesson-btn ${this.record.lessonFormat === '45min' ? 'is-active-fmt' : ''}" id="lt-fmt-45">📚 45分じゅぎょう</button>
        <button type="button" class="lesson-btn" id="lt-prev" ${curIdx <= 0 ? 'disabled' : ''}>◀ 前の場面</button>
        <button type="button" class="lesson-btn" id="lt-next" ${curIdx >= order.length - 1 ? 'disabled' : ''}>次の場面 ▶</button>
        <button type="button" class="lesson-btn" id="lt-think">⏱ 考える時間</button>
        <button type="button" class="lesson-btn" id="lt-notes">📝 先生用メモ</button>
        <button type="button" class="lesson-btn" id="lt-print">🖨️ A4ワークシート</button>
      `;
      toolbar.querySelector('#lt-fmt-15')?.addEventListener('click', () => {
        gameAudio.playTap();
        this.setLessonFormat('15min');
      });
      toolbar.querySelector('#lt-fmt-45')?.addEventListener('click', () => {
        gameAudio.playTap();
        this.setLessonFormat('45min');
      });
      toolbar.querySelector('#lt-prev')?.addEventListener('click', () => {
        gameAudio.playTap();
        this.goPrevPhase();
      });
      toolbar.querySelector('#lt-next')?.addEventListener('click', () => {
        gameAudio.playTap();
        this.advancePhase();
      });
      toolbar.querySelector('#lt-think')?.addEventListener('click', () => this.openThinkingModal(60));
      toolbar.querySelector('#lt-notes')?.addEventListener('click', () => {
        gameAudio.playTap();
        this.teacherNotesOpen = !this.teacherNotesOpen;
        this.render();
      });
      toolbar.querySelector('#lt-print')?.addEventListener('click', () => {
        gameAudio.playTap();
        triggerWorksheetPrint(
          stage,
          grade,
          this.reflectionDraft || this.selectedReflectionChoice,
          this.record.schoolYear,
          this.record.lessonFormat,
        );
      });
      shell.appendChild(toolbar);

      if (this.teacherNotesOpen) {
        const notes = document.createElement('div');
        notes.className = 'teacher-notes-drawer pop-in';
        notes.innerHTML = `
          <h4>📝 進行めやす：${escapeHtml(plan.formatLabel)}（STAGE ${String(stage.number).padStart(2, '0')}）</h4>
          <div class="lesson-plan-box">
            <div><strong>⏱ 時間はいぶん：</strong>${escapeHtml(plan.timePlan)}</div>
            <div><strong>🎯 進め方のコツ：</strong>${escapeHtml(plan.focusTip)}</div>
          </div>
          <h4>💡 しどうじょうのりゅういてん</h4>
          <ul>${stage.teacherNotes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul>
        `;
        shell.appendChild(notes);
      }
    }

    const card = document.createElement('section');
    card.className = 'stage-card-main pop-in';
    shell.appendChild(card);

    if (this.phase === 'intro') {
      this.renderIntroPhase(card, stage, grade);
    } else if (this.phase.startsWith('step-')) {
      const stepIdx = Number(this.phase.split('-')[1]);
      const step = stage.steps[stepIdx];
      if (step) {
        renderStep(card, step, grade, {
          stageId: stage.id,
          accentColor: stage.accentColor,
          onComplete: (evalEvent) => this.advancePhase(evalEvent),
        });
      }
    } else if (this.phase === 'knowledge') {
      this.renderKnowledgePhase(card, stage, grade);
    } else if (this.phase === 'discussion') {
      this.renderDiscussionPhase(card, stage, grade);
    } else if (this.phase === 'quiz') {
      this.renderQuizPhase(card, stage, grade);
    } else if (this.phase === 'reflection') {
      this.renderReflectionPhase(card, stage, grade);
    } else if (this.phase === 'complete') {
      this.renderCompletePhase(card, stage, grade);
    }

    this.root.appendChild(shell);
  }

  private renderIntroPhase(card: HTMLElement, stage: StageDefinition, grade: GradeLevel): void {
    const yearInfo = YEAR_PROGRESSION[this.record.schoolYear];
    const sceneArt = getStageSceneArt(stage.id);
    const cast = getStageCast(stage.id);
    const leadId = cast[0];
    const curr = getStageCurriculumMeta(stage.id);
    const pMain = SIX_POWERS[curr.primaryPower];
    const pSub = SIX_POWERS[curr.secondaryPower];
    card.innerHTML = '';

    const stack = document.createElement('div');
    stack.className = 'intro-scene-stack';

    if (sceneArt) {
      stack.appendChild(
        createSceneFigureElement(sceneArt, {
          grade,
          variant: 'intro',
          badgeText: `🎨 STAGE ${String(stage.number).padStart(2, '0')} のばめん`,
          accentColor: stage.accentColor,
          cast: cast.slice(0, 2),
        }),
      );
    }

    const introLayout = document.createElement('div');
    introLayout.className = 'intro-layout';
    introLayout.innerHTML = `
      <div class="intro-duo-chars">
        ${cast
          .slice(0, 3)
          .map((id, idx) => {
            const st = STUDENT_PROFILES[id];
            return `<div class="intro-char-card">
              <img class="intro-char ${idx === 1 ? 'intro-char-partner' : ''}" src="${st.sprite}" alt="${escapeHtml(st.alt)}" />
              <span class="intro-char-name" style="background:${st.color};">${escapeHtml(st.name)}</span>
            </div>`;
          })
          .join('')}
      </div>
      <div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <span class="six-power-chip" style="--sp-color:${pMain.color};">${pMain.icon} 育てる力：${pMain.label}</span>
          <span class="six-power-chip is-sub" style="--sp-color:${pSub.color};">${pSub.icon} ${pSub.label}</span>
          <span class="year-stage-tag">🎒 ${yearInfo.year}年：${yearInfo.stageLabel}だんかい</span>
        </div>
        <h2 style="margin:8px 0 6px;font-size:24px;color:var(--ink-navy);">${stage.icon} ${escapeHtml(stage.title)}</h2>
        <p style="margin:0 0 10px;font-size:16px;">${escapeHtml(pickText(stage.introStory, grade))}</p>
        ${renderCharSpeechHtml(
          leadId,
          grade === 'low'
            ? 'よし、みんなで いっしょに たんけん しよう！ どんな ことに 気をつけたら いいかな？'
            : 'みんなでいっしょに調べよう！ どんなポイントに注目すればいいかな？',
          { compact: true },
        )}
        <div class="objective-box">
          <strong>🎯 きょうの学しゅうもくひょう（全${stage.steps.length}つのたいけん＋かくにんもんだい）</strong>
          <span>${escapeHtml(pickText(stage.objective, grade))}</span>
        </div>
        <div class="year-focus-box">
          <strong>🎒 ${yearInfo.year}年生の 注目ポイント（${yearInfo.stageLabel}だんかい）</strong>
          <span>${escapeHtml(curr.yearFocus[this.record.schoolYear])}</span>
        </div>
        <div style="margin-top:16px;">
          <button type="button" class="btn-primary" id="intro-go">たいけんを スタート！ ▶</button>
        </div>
      </div>
    `;
    stack.appendChild(introLayout);
    card.appendChild(stack);

    card.querySelector('#intro-go')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.advancePhase();
    });
  }

  private renderKnowledgePhase(card: HTMLElement, stage: StageDefinition, grade: GradeLevel): void {
    const sceneArt = getStageSceneArt(stage.id);
    const cast = getStageCast(stage.id);
    const curr = getStageCurriculumMeta(stage.id);
    const pMain = SIX_POWERS[curr.primaryPower];
    const pSub = SIX_POWERS[curr.secondaryPower];
    const showDiscussionNext =
      this.record.mode === 'lesson' && this.record.lessonFormat === '45min';

    card.innerHTML = `
      <div class="step-pill-row">
        <span class="step-type-pill" style="background:var(--teal)">📘 かんてん：ちしき・考え方のまとめ</span>
        <span class="six-power-chip" style="--sp-color:${pMain.color};">${pMain.icon} ${pMain.label}</span>
        <span class="six-power-chip is-sub" style="--sp-color:${pSub.color};">${pSub.icon} ${pSub.label}</span>
      </div>
      <h3 class="step-title">📘 きょうの たいせつな ポイント！</h3>
      ${renderDuoBannerHtml(
        cast[0],
        grade === 'low'
          ? 'たいけん おつかれさま！ きょうの だいじな ポイントを いっしょに まとめよう！'
          : 'たいけんおつかれさま！ 大切な考え方と「もっとよく使うコツ」をみんなで整理しよう！',
        cast[1] ?? cast[0],
        grade === 'low'
          ? 'あんぜんを 守りながら、もっと たのしく つかう コツも わかるんだね！'
          : '安全を守るだけでなく、どう活かせるかまで分かるとつよいね！',
        { compact: true },
      )}
      <div id="knowledge-scene-slot"></div>
      <ul class="knowledge-list">
        ${stage.knowledgePoints
          .map((kp, i) => `<li><span>🌟</span><span>${i + 1}. ${escapeHtml(pickText(kp, grade))}</span></li>`)
          .join('')}
      </ul>
      <div class="usewell-card pop-in">
        <div class="usewell-head">✨ もっとよく使うコツ（じょうほう活用のくふう）</div>
        <p class="usewell-tip">${escapeHtml(pickText(curr.useWellTip, grade))}</p>
        <ul class="usewell-actions">
          ${curr.useWellActions
            .map((act) => `<li><span>💡</span><span>${escapeHtml(pickText(act, grade))}</span></li>`)
            .join('')}
        </ul>
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button type="button" class="btn-primary" id="knowledge-next">
          ${showDiscussionNext ? '話し合いタイムへ ▶' : 'かくにんもんだいにチャレンジ！ ▶'}
        </button>
      </div>
    `;
    const slot = card.querySelector('#knowledge-scene-slot');
    if (slot && sceneArt) {
      slot.appendChild(
        createSceneFigureElement(sceneArt, {
          grade,
          variant: 'knowledge',
          badgeText: `✨ STAGE ${String(stage.number).padStart(2, '0')} まとめ`,
          accentColor: stage.accentColor,
          cast: cast.slice(0, 2),
        }),
      );
    }
    card.querySelector('#knowledge-next')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.advancePhase();
    });
  }

  private renderDiscussionPhase(card: HTMLElement, stage: StageDefinition, grade: GradeLevel): void {
    const cast = getStageCast(stage.id);
    const items = getDiscussionItems(stage.id, grade);
    const yearInfo = YEAR_PROGRESSION[this.record.schoolYear];

    card.innerHTML = `
      <div class="step-pill-row">
        <span class="step-type-pill" style="background:#1F6BB8">💬 45分じゅぎょう：ペア・グループで話し合おう（かんてん：せつめい）</span>
        <span class="year-stage-tag">🎒 ${yearInfo.year}年向け（${grade === 'low' ? 'てい学年' : '中・高学年'}）</span>
      </div>
      <h3 class="step-title">🗣️ みんなで 考えと 理由を つたえ合おう！</h3>
      <div class="discussion-flow-bar">
        <span>① じぶんで考える（1分）</span>
        <span>▶</span>
        <span>② ペアでつたえ合う（3分）</span>
        <span>▶</span>
        <span>③ グループでくらべる（5分）</span>
      </div>
      ${renderDuoBannerHtml(
        cast[0],
        grade === 'low'
          ? '「わたしは こう おもったよ！」って、ともだちと やさしく はなして みよう！'
          : '友だちの意見を聞きながら、「なぜそう考えたか」もりゆうをそえてつたえ合おう！',
        cast[1] ?? cast[0],
        grade === 'low'
          ? 'したの「話すヒント」を つかうと いいやすいよ！'
          : 'ちがう考え方をくらべると、新しいきづきが見つかるよ！',
        { compact: true },
      )}
      <div class="discussion-list">
        ${items
          .map(
            (item, i) => `
          <div class="discussion-card">
            <div class="discussion-card-head">
              <span class="discussion-role-tag">${escapeHtml(item.roleTag)}</span>
              <span class="discussion-q-num">Q${i + 1}</span>
            </div>
            <div class="discussion-q-text">${escapeHtml(item.question)}</div>
            <div class="discussion-starter">💬 話すヒント：「${escapeHtml(item.starter)}」</div>
          </div>`,
          )
          .join('')}
      </div>
      <div class="discussion-actions-row">
        <div class="discussion-timer-group">
          <button type="button" class="btn-secondary btn-sm" id="disc-timer-1">⏱ 1分（じぶん）</button>
          <button type="button" class="btn-secondary btn-sm" id="disc-timer-3">⏱ 3分（ペア）</button>
          <button type="button" class="btn-secondary btn-sm" id="disc-timer-5">⏱ 5分（グループ）</button>
        </div>
        <button type="button" class="btn-primary" id="disc-next">かくにんもんだいへ すすむ ▶</button>
      </div>
    `;
    card.querySelector('#disc-timer-1')?.addEventListener('click', () => this.openThinkingModal(60));
    card.querySelector('#disc-timer-3')?.addEventListener('click', () => this.openThinkingModal(180));
    card.querySelector('#disc-timer-5')?.addEventListener('click', () => this.openThinkingModal(300));
    card.querySelector('#disc-next')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.advancePhase();
    });
  }

  private renderQuizPhase(card: HTMLElement, stage: StageDefinition, grade: GradeLevel): void {
    const q = stage.quiz[this.quizIndex];
    if (!q) {
      this.advancePhase();
      return;
    }

    const cast = getStageCast(stage.id);
    const quizLead = cast[this.quizIndex % cast.length];
    const quizBuddy = cast[(this.quizIndex + 1) % cast.length];

    const filteredOpts = q.options.filter((o) => {
      if (grade === 'low' && o.highOnly) return false;
      if (grade === 'high' && o.lowOnly) return false;
      return true;
    });

    card.innerHTML = `
      <span class="step-type-pill" style="background:var(--orange)">かくにんもんだい（${this.quizIndex + 1} / ${stage.quiz.length}）</span>
      <h3 class="step-title">${escapeHtml(pickText(q.question, grade))}</h3>
      ${renderCharSpeechHtml(
        quizLead,
        grade === 'low'
          ? 'さあ、かくにんもんだいに チャレンジ！ よく よんで えらんでみよう！'
          : 'かくにんもんだいにチャレンジしよう！ まとめのポイントを思い出してね！',
        { compact: true },
      )}
      <div class="choice-list" id="quiz-opts"></div>
      <div id="quiz-hint-area"></div>
      <div id="quiz-result-area"></div>
    `;

    const optsWrap = card.querySelector('#quiz-opts') as HTMLElement;
    const hintArea = card.querySelector('#quiz-hint-area') as HTMLElement;
    const resultArea = card.querySelector('#quiz-result-area') as HTMLElement;

    const renderHintBox = () => {
      hintArea.innerHTML = '';
      if (this.quizHintLevel > 0) {
        const list = document.createElement('div');
        list.className = 'hint-list';
        for (let i = 0; i < this.quizHintLevel; i++) {
          const helper = STUDENT_PROFILES[cast[i % cast.length]];
          const item = document.createElement('div');
          item.className = 'hint-item pop-in';
          item.innerHTML = `<img class="hint-char-mini" src="${helper.sprite}" alt="${escapeHtml(helper.alt)}" /><span class="hint-num" style="background:${helper.color};">${escapeHtml(helper.name)}のヒント${i + 1}</span><span>${escapeHtml(
            pickText(q.hints[i], grade),
          )}</span>`;
          list.appendChild(item);
        }
        hintArea.appendChild(list);
      }
    };
    renderHintBox();

    let solved = false;
    filteredOpts.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.innerHTML = `<span class="choice-num">${idx + 1}</span><span>${escapeHtml(
        pickText(opt.label, grade),
      )}</span>`;
      btn.addEventListener('click', () => {
        if (solved) return;
        if (opt.isCorrect) {
          solved = true;
          this.quizCorrectThisRun += 1;
          if (!this.quizHadWrongOnCurrent) {
            this.quizFirstTryThisRun += 1;
          }
          gameAudio.playGood();
          btn.classList.add('is-selected');
          resultArea.innerHTML = `
            <div class="feedback-card rating-excellent pop-in">
              <div class="feedback-header">
                <div class="smiley-badge bounce-smile">
                  <span class="smiley-face">😄</span>
                  <span class="rating-pill">◎ せいかい！</span>
                </div>
                <div class="feedback-headline">${escapeHtml(pickText(q.explanation, grade))}</div>
              </div>
              ${renderCharSpeechHtml(
                quizLead,
                grade === 'low' ? 'やったー！ 大せいかいだよ！' : '大せいかい！ しっかりりかいできているね！',
                { compact: true, tone: 'good' },
              )}
              <div class="feedback-actions">
                <button type="button" class="btn-primary" id="quiz-next-btn">
                  ${this.quizIndex + 1 < stage.quiz.length ? 'つぎの問題へ ▶' : 'ふりかえりへ すすむ ▶'}
                </button>
              </div>
            </div>
          `;
          resultArea.querySelector('#quiz-next-btn')?.addEventListener('click', () => {
            gameAudio.playTap();
            if (this.quizIndex + 1 < stage.quiz.length) {
              this.quizIndex += 1;
              this.quizHintLevel = 0;
              this.quizHadWrongOnCurrent = false;
              this.render();
            } else {
              this.advancePhase();
            }
          });
        } else {
          this.quizHadWrongOnCurrent = true;
          gameAudio.playNudge();
          this.quizHintLevel = Math.min(3, this.quizHintLevel + 1);
          renderHintBox();
          const helper = STUDENT_PROFILES[cast[(this.quizHintLevel - 1) % cast.length]];
          resultArea.innerHTML = `
            <div class="classify-nudge pop-in">
              ${renderCharSpeechHtml(
                quizBuddy,
                `もういちど考えてみよう！ 上の「${helper.name}のヒント${this.quizHintLevel}」を読んでみてね。`,
                { compact: true, tone: 'nudge' },
              )}
            </div>
          `;
        }
      });
      optsWrap.appendChild(btn);
    });
  }

  private renderReflectionPhase(card: HTMLElement, stage: StageDefinition, grade: GradeLevel): void {
    const cast = getStageCast(stage.id);
    const promptsHtml = stage.reflection.prompts
      .map((p) => `<p class="step-prompt">💭 ${escapeHtml(pickText(p, grade))}</p>`)
      .join('');

    card.innerHTML = `
      <span class="step-type-pill" style="background:var(--purple)">💬 かんてん：せつめい・じぶんのふりかえり</span>
      <h3 class="step-title">📝 きょう まなんだことと りゆうを ふりかえろう！</h3>
      ${renderDuoBannerHtml(
        cast[0],
        grade === 'low'
          ? 'きょう わかったことや、これから 気をつけたい ことを えらんでみよう！'
          : '今日学んだことを自分の言葉でふりかえると、実生活でも活かせるようになるよ！',
        cast[1] ?? cast[0],
        grade === 'low'
          ? 'ふりかえりが できたら すてきな スタンプが もらえるよ！'
          : 'ふりかえりができたらスタンプをゲットしよう！',
        { compact: true },
      )}
      ${promptsHtml}
      <div style="font-size:14px;font-weight:800;color:#5C3D28;">
        ${grade === 'low' ? 'じぶんの きもちに 近いものを タップして えらぼう！' : '当てはまるものをえらぶか、下のらんに自分の考え・りゆうを書いてみよう！（※こじんじょうほうは書かないでね）'}
      </div>
      <div class="reflection-chips" id="refl-chips"></div>
      ${
        grade === 'high'
          ? `<textarea id="refl-text" class="refl-textarea" placeholder="${escapeHtml(
              stage.reflection.highPlaceholder,
            )}">${escapeHtml(this.reflectionDraft)}</textarea>`
          : ''
      }
      <div style="display:flex;justify-content:flex-end;">
        <button type="button" class="btn-primary" id="refl-done-btn">ふりかえりかんりょう！スタンプをもらう 🏅</button>
      </div>
    `;

    const chipsWrap = card.querySelector('#refl-chips') as HTMLElement;
    const textEl = card.querySelector('#refl-text') as HTMLTextAreaElement | null;

    stage.reflection.lowChoices.forEach((choice) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `refl-chip ${this.selectedReflectionChoice === choice ? 'is-selected' : ''}`;
      btn.textContent = `✨ ${choice}`;
      btn.addEventListener('click', () => {
        gameAudio.playTap();
        this.selectedReflectionChoice = choice;
        if (textEl && !textEl.value.trim()) {
          textEl.value = choice;
          this.reflectionDraft = choice;
        }
        chipsWrap.querySelectorAll('button').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
      });
      chipsWrap.appendChild(btn);
    });

    textEl?.addEventListener('input', () => {
      this.reflectionDraft = textEl.value;
    });

    card.querySelector('#refl-done-btn')?.addEventListener('click', () => {
      gameAudio.playTap();
      if (textEl) {
        this.reflectionDraft = textEl.value.trim() || this.selectedReflectionChoice;
      }
      this.advancePhase();
    });
  }

  private renderCompletePhase(card: HTMLElement, stage: StageDefinition, grade: GradeLevel): void {
    const clearedCount = this.getClearedCount();
    const isMaster = clearedCount >= ALL_STAGES.length;
    const nextStage = getStageByNumber(stage.number + 1);
    const sp = this.record.stages[stage.id];
    const cast = getStageCast(stage.id);
    const persp =
      this.lastRunPerspectives.knowledge > 0
        ? this.lastRunPerspectives
        : (sp?.perspectives ?? { knowledge: 85, awareness: 85, judgment: 85, explanation: 85 });

    const leftThree = STUDENT_IDS.slice(0, 3);
    const rightThree = STUDENT_IDS.slice(3, 6);

    card.innerHTML = `
      <div class="complete-box">
        <span class="step-type-pill" style="background:var(--orange)">ステージ クリア！</span>
        <h2 style="margin:10px 0 4px;font-size:26px;color:var(--ink-navy);">🎉 ${escapeHtml(stage.title)} せいは！</h2>
        <p style="margin:0 0 10px;font-weight:800;color:#5C3D28;">${escapeHtml(
          pickText(stage.reflection.closingMessage, grade),
        )}</p>

        <div class="complete-six-row">
          <div class="complete-trio">
            ${leftThree
              .map((id, i) => {
                const st = STUDENT_PROFILES[id];
                return `<img class="complete-char complete-char-mini" style="animation-delay:${i * 0.2}s" src="${st.sprite}" alt="${escapeHtml(st.alt)}" />`;
              })
              .join('')}
          </div>
          <div class="sticker-stamp">
            <div class="sticker-emoji">${stage.stickerIcon}</div>
            <div class="sticker-label">${escapeHtml(stage.stickerName)}</div>
          </div>
          <div class="complete-trio">
            ${rightThree
              .map((id, i) => {
                const st = STUDENT_PROFILES[id];
                return `<img class="complete-char complete-char-mini" style="animation-delay:${(i + 3) * 0.2}s" src="${st.sprite}" alt="${escapeHtml(st.alt)}" />`;
              })
              .join('')}
          </div>
        </div>

        ${renderDuoBannerHtml(
          cast[0],
          grade === 'low'
            ? 'よく がんばったね！ きょうの スタンプを ゲットだよ！'
            : 'ナイスチャレンジ！ みんなで力をのばせたね！',
          cast[1] ?? cast[0],
          grade === 'low'
            ? 'やったー！ つぎの ステージも みんなで たんけん しようね！'
            : 'スタンプかくとくおめでとう！ 次のステージもいっしょにちょうせんしよう！',
          { compact: true },
        )}

        <div class="persp-section">
          <h3 class="persp-section-title">🌟 4つのかんてんのひょうか（ちしき・きづき・はんだん・せつめい）</h3>
          ${renderPerspectivesGridHtml(persp, false)}
        </div>

        ${
          isMaster
            ? `
          <div class="master-banner pop-in" style="margin-top:16px;">
            <img class="master-badge-img" src="assets/sprites/master_badge.webp" alt="サイバーたんていマスターにんていしょう" />
            <div>
              <h3 style="margin:0 0 6px;font-size:22px;color:var(--ink-navy);">🏆 サイバーたんていマスターにんてい！</h3>
              <p style="margin:0;font-weight:800;">全${ALL_STAGES.length}ステージのスタンプをコンプリートしたよ！すごいね！</p>
            </div>
          </div>`
            : ''
        }

        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:18px;">
          <button type="button" class="btn-secondary" id="comp-hub">🧭 ステージいちらんへ</button>
          <button type="button" class="btn-secondary" id="comp-records">🏅 スタンプ帳を見る</button>
          ${
            nextStage
              ? `<button type="button" class="btn-primary" id="comp-next">つぎのステージ（0${nextStage.number}）へ ▶</button>`
              : ''
          }
        </div>
      </div>
    `;

    card.querySelector('#comp-hub')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.screen = 'hub';
      this.activeStage = null;
      this.render();
    });

    card.querySelector('#comp-records')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.screen = 'records';
      this.activeStage = null;
      this.render();
    });

    if (nextStage) {
      card.querySelector('#comp-next')?.addEventListener('click', () => {
        this.enterStage(nextStage.id);
      });
    }
  }

  private renderRecordsScreen(): void {
    const clearedCount = this.getClearedCount();
    const rank = getDetectiveRank(clearedCount, ALL_STAGES.length);
    const totalAttempts = Object.values(this.record.stages).reduce((acc, s) => acc + (s.attempts || 0), 0);
    const totalQuizCorrect = Object.values(this.record.stages).reduce((acc, s) => acc + (s.bestQuizScore || 0), 0);
    const totalReflections = Object.values(this.record.stages).filter((s) => s.reflectionDone).length;
    const overallPersp = computeOverallPerspectives(this.record);
    const yearInfo = YEAR_PROGRESSION[this.record.schoolYear];

    const page = document.createElement('main');
    page.className = 'page-wrap pop-in';

    page.innerHTML = `
      <div class="master-banner">
        <img class="master-badge-img ${rank.isMaster ? '' : 'is-locked'}" src="assets/sprites/master_badge.webp" alt="サイバーたんていバッジ" />
        <div style="text-align:left;max-width:500px;">
          <span class="rank-pill">🕵️ げんざいの階級：${escapeHtml(rank.title)}（${yearInfo.year}年：${yearInfo.stageLabel}）</span>
          <h2 style="margin:10px 0 6px;font-size:24px;color:var(--ink-navy);">
            ${rank.isMaster ? '🏆 サイバーたんていマスターにんていしょう' : 'デジタル・スタンプ帳＆4かんてんきろく'}
          </h2>
          <p style="margin:0 0 8px;font-weight:800;font-size:14px;">${escapeHtml(rank.nextHint)}</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px;font-size:13px;font-weight:900;">
            <span>✅ クリア：${clearedCount}/${ALL_STAGES.length}</span>
            <span>🔄 ちょうせんかいすう：${totalAttempts}回</span>
            <span>📝 クイズせいかい：${totalQuizCorrect}問</span>
            <span>💭 ふりかえり：${totalReflections}/${ALL_STAGES.length}</span>
          </div>
        </div>
        <div class="records-six-row">
          ${STUDENT_IDS.map((id) => {
            const st = STUDENT_PROFILES[id];
            return `<img class="records-char" src="${st.sprite}" alt="${escapeHtml(st.alt)}" />`;
          }).join('')}
        </div>
      </div>

      <section class="persp-dashboard">
        <h3 class="persp-section-title">🌟 そうごう・4かんてんのせいちょうバランス（ちしき・きづき・はんだん・せつめい）</h3>
        ${renderPerspectivesGridHtml(overallPersp, false)}
      </section>

      <section class="persp-dashboard six-powers-dashboard">
        <h3 class="persp-section-title">🧭 6つの力（あんぜんを守る力 ＋ じょうほう活用の力）</h3>
        <div class="six-powers-grid">
          ${SIX_POWER_ORDER.map((pid) => {
            const p = SIX_POWERS[pid];
            const related = ALL_STAGES.filter((st) => {
              const m = getStageCurriculumMeta(st.id);
              return m.primaryPower === pid || m.secondaryPower === pid;
            });
            const clearedRel = related.filter((st) => this.record.stages[st.id]?.cleared).length;
            const pct = related.length > 0 ? Math.round((clearedRel / related.length) * 100) : 0;
            return `
              <div class="six-power-card" style="--sp-color:${p.color};">
                <div class="six-power-card-head">
                  <span>${p.icon} ${p.label}</span>
                  <strong>${clearedRel} / ${related.length}</strong>
                </div>
                <div class="persp-bar-bg">
                  <div class="persp-bar-fill" style="width:${pct}%;background:${p.color};"></div>
                </div>
                <div class="six-power-card-desc">${escapeHtml(pickText(p.desc, this.record.grade))}</div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <div class="stamp-grid" id="stamp-grid"></div>

      <div style="margin-top:20px;text-align:center;">
        <button type="button" class="btn-primary" id="rec-back">🧭 ステージいちらんにもどる</button>
      </div>
    `;

    const grid = page.querySelector('#stamp-grid') as HTMLElement;
    ALL_STAGES.forEach((st) => {
      const sp = this.record.stages[st.id];
      const cleared = Boolean(sp?.cleared);
      const slot = document.createElement('div');
      slot.className = `stamp-slot ${cleared ? 'is-cleared' : ''}`;
      const p = sp?.perspectives;
      const miniPerspHtml =
        cleared && p
          ? `<div class="stamp-persp-mini">
              <span>📘${p.knowledge}</span>
              <span>🔎${p.awareness}</span>
              <span>🧭${p.judgment}</span>
              <span>💬${p.explanation}</span>
            </div>`
          : '';
      slot.innerHTML = `
        <div class="stamp-circle">${cleared ? st.stickerIcon : '？'}</div>
        <div style="font-size:12px;font-weight:900;color:${st.accentColor}">STAGE ${String(st.number).padStart(2, '0')}</div>
        <div style="font-size:15px;font-weight:900;color:var(--ink-navy);">${escapeHtml(st.title)}</div>
        <div class="stamp-meta">
          ${
            cleared
              ? `🏅 ${escapeHtml(st.stickerName)}<br>ちょうせん ${sp.attempts}回 ／ クイズ ${sp.bestQuizScore}/${sp.quizTotal}`
              : 'まだゲットしていないよ'
          }
        </div>
        ${miniPerspHtml}
      `;
      grid.appendChild(slot);
    });

    page.querySelector('#rec-back')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.screen = 'hub';
      this.render();
    });

    this.root.appendChild(page);
  }

  private renderThinkingModal(): void {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    const m = Math.floor(this.thinkingSecondsLeft / 60);
    const s = this.thinkingSecondsLeft % 60;

    backdrop.innerHTML = `
      <div class="modal-panel pop-in">
        <div class="thinking-six-row">
          ${STUDENT_IDS.map((id) => {
            const st = STUDENT_PROFILES[id];
            return `<img src="${st.sprite}" alt="${escapeHtml(st.alt)}" />`;
          }).join('')}
        </div>
        <h3 style="margin:8px 0 4px;font-size:24px;color:var(--ink-navy);">⏱ 考える時間（じゅぎょうモード）</h3>
        <p style="margin:0;font-weight:800;color:#5C3D28;">いまは画面をさわらずに、自分の考えや理由をまとめてみよう！</p>
        <div class="timer-display" id="thinking-timer-val">${m}:${s.toString().padStart(2, '0')}</div>
        <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn-secondary" id="think-add">＋1分ふやす</button>
          <button type="button" class="btn-primary" id="think-close">考える時間を終える ▶</button>
        </div>
      </div>
    `;

    backdrop.querySelector('#think-add')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.thinkingSecondsLeft += 60;
      this.updateThinkingTimerUI();
    });
    backdrop.querySelector('#think-close')?.addEventListener('click', () => this.closeThinkingModal());

    this.root.appendChild(backdrop);
  }
}

const rootEl = document.getElementById('app');
if (rootEl) {
  const app = new NetLiteracyApp(rootEl);
  void app.init();
}

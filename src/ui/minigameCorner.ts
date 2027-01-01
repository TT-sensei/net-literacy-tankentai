import { gameAudio } from '../audio';
import {
  ALIGNED_QUIZ_QUESTIONS,
  CHEER_MESSAGES_BY_STREAK,
  pickShuffledSortDeck,
  SPEED_SORT_ROUND_SIZE,
  type SpeedSortCard,
  type StudentQuizQuestion,
} from '../data/minigames';
import { pickText } from '../engine/interactions';
import { createEmptyMinigameProgress } from '../storage';
import type { GradeLevel, LearningRecord } from '../types';
import { STUDENT_IDS, STUDENT_PROFILES, type StudentId } from './characters';

export type MinigameView = 'menu' | 'sort' | 'sort_result' | 'quiz' | 'quiz_result';

export interface MinigameCornerCallbacks {
  getRecord: () => LearningRecord;
  persist: () => void;
  onExitToHub: () => void;
  onStateChange: () => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class MinigameCornerController {
  private view: MinigameView = 'menu';

  // Speed Sort state
  private sortDeck: SpeedSortCard[] = [];
  private sortIndex = 0;
  private sortCorrect = 0;
  private sortStreak = 0;
  private sortBestStreakThisRun = 0;
  private sortAnswered: {
    pickedSafe: boolean;
    isCorrect: boolean;
  } | null = null;
  private sortLearnedRules: Array<{ icon: string; studentId: StudentId; text: string }> = [];

  // 6-Student Quiz state
  private quizQuestions: StudentQuizQuestion[] = ALIGNED_QUIZ_QUESTIONS;
  private quizIndex = 0;
  private quizCorrect = 0;
  private quizAnswered: {
    optionId: string;
    isCorrect: boolean;
  } | null = null;
  private quizLearnedRules: Array<{ icon: string; studentId: StudentId; theme: string; text: string }> = [];

  private callbacks: MinigameCornerCallbacks;

  constructor(callbacks: MinigameCornerCallbacks) {
    this.callbacks = callbacks;
  }

  getView(): MinigameView {
    return this.view;
  }

  open(mode: 'menu' | 'sort' | 'quiz' = 'menu'): void {
    if (mode === 'sort') {
      this.startSpeedSort();
    } else if (mode === 'quiz') {
      this.startStudentQuiz();
    } else {
      this.view = 'menu';
    }
  }

  private getGrade(): GradeLevel {
    return this.callbacks.getRecord().grade;
  }

  private ensureProgress() {
    const rec = this.callbacks.getRecord();
    if (!rec.minigames) {
      rec.minigames = createEmptyMinigameProgress();
    }
    return rec.minigames;
  }

  private recordLearnedRule(ruleId: string): void {
    const prog = this.ensureProgress();
    if (!prog.learnedRules.includes(ruleId)) {
      prog.learnedRules.push(ruleId);
    }
  }

  private startSpeedSort(): void {
    this.sortDeck = pickShuffledSortDeck(SPEED_SORT_ROUND_SIZE);
    this.sortIndex = 0;
    this.sortCorrect = 0;
    this.sortStreak = 0;
    this.sortBestStreakThisRun = 0;
    this.sortAnswered = null;
    this.sortLearnedRules = [];
    this.view = 'sort';
  }

  private startStudentQuiz(): void {
    this.quizQuestions = ALIGNED_QUIZ_QUESTIONS;
    this.quizIndex = 0;
    this.quizCorrect = 0;
    this.quizAnswered = null;
    this.quizLearnedRules = [];
    this.view = 'quiz';
  }

  render(container: HTMLElement): void {
    container.innerHTML = '';
    const page = document.createElement('main');
    page.className = 'page-wrap mg-page pop-in';

    if (this.view === 'menu') {
      this.renderMenu(page);
    } else if (this.view === 'sort') {
      this.renderSpeedSort(page);
    } else if (this.view === 'sort_result') {
      this.renderSpeedSortResult(page);
    } else if (this.view === 'quiz') {
      this.renderStudentQuiz(page);
    } else if (this.view === 'quiz_result') {
      this.renderStudentQuizResult(page);
    }

    container.appendChild(page);
  }

  private renderMenu(page: HTMLElement): void {
    const grade = this.getGrade();
    const prog = this.ensureProgress();
    const totalPlays = prog.sortPlays + prog.quizPlays;
    const learnedCount = prog.learnedRules.length;

    page.innerHTML = `
      <section class="mg-hero-card">
        <div class="mg-hero-top">
          <span class="mg-corner-badge">🎮 ミニゲーム・クイズ コーナー</span>
          <span class="mg-grade-pill">${grade === 'low' ? '🎒 1〜3年生むけ' : '🎒 4〜6年生むけ'}</span>
        </div>
        <h2 class="mg-hero-title">6人と 楽しく ネットの あんぜんルールを おぼえよう！</h2>
        <p class="mg-hero-desc">
          たんけんの いきぬきや ふくしゅうに ぴったり！タップだけで サクッと あそべるよ。
        </p>
        <div class="mg-six-cast-strip" aria-label="なみ・りく・そら・さく・かい・つき">
          ${STUDENT_IDS.map((id) => {
            const st = STUDENT_PROFILES[id];
            return `
              <div class="mg-cast-chip" style="--char-accent:${st.color};">
                <img src="${st.sprite}" alt="${escapeHtml(st.alt)}" loading="eager" decoding="sync" />
                <span style="background:${st.color};">${escapeHtml(st.name)}</span>
              </div>
            `;
          }).join('')}
        </div>
        <div class="mg-personal-note">
          <span>🌟 じぶんの きろく：あそんだ かいすう <strong>${totalPlays}回</strong></span>
          <span>📘 おぼえた ルール <strong>${learnedCount}こ</strong></span>
        </div>
      </section>

      <div class="mg-mode-grid">
        <article class="mg-mode-card mg-mode-sort">
          <div class="mg-mode-badge">⚡ ミニゲーム（全${SPEED_SORT_ROUND_SIZE}問）</div>
          <h3 class="mg-mode-title">あんぜん・きけん スピードしわけ</h3>
          <p class="mg-mode-desc">
            なみや そらたちが だす カードを 見て、「あんぜん（OK）」か「きけん（NG）」かを テンポよく タップで しわけよう！
          </p>
          <ul class="mg-mode-points">
            <li>⭕ あんぜん / ❌ きけん の 2ボタンで すぐ あそべる！</li>
            <li>✨ れんぞく せいかいで 6人が よろこんで おうえん！</li>
            <li>💡 まちがえても そのばで やさしい 1行かいせつ</li>
          </ul>
          <div class="mg-mode-foot">
            <span class="mg-mode-stat">${prog.sortPlays > 0 ? `あそんだ回数：${prog.sortPlays}回` : 'はじめての ちょうせん！'}</span>
            <button type="button" class="btn-primary mg-play-btn" id="mg-start-sort">⚡ あそんでみる！ ▶</button>
          </div>
        </article>

        <article class="mg-mode-card mg-mode-quiz">
          <div class="mg-mode-badge is-quiz">🎯 3たくクイズ（全${ALIGNED_QUIZ_QUESTIONS.length}問）</div>
          <h3 class="mg-mode-title">6人の ネットあんぜんクイズ</h3>
          <p class="mg-mode-desc">
            なみ・そら・さく・かい・つき・りくの 6人が、それぞれの とくいテーマから 3たくクイズを だすよ！
          </p>
          <div class="mg-theme-tags">
            <span>💬 ことば</span>
            <span>🔒 プライバシー</span>
            <span>🔑 セキュリティ</span>
            <span>📰 ニュース</span>
            <span>🎨 ちょさくけん</span>
            <span>🤖 AI・おすすめ</span>
          </div>
          <div class="mg-mode-foot">
            <span class="mg-mode-stat">${prog.quizPlays > 0 ? `あそんだ回数：${prog.quizPlays}回` : '学年（1〜3年／4〜6年）にあわせて 出題！'}</span>
            <button type="button" class="btn-primary mg-play-btn is-teal" id="mg-start-quiz">🎯 クイズにちょうせん！ ▶</button>
          </div>
        </article>
      </div>

      <div class="mg-bottom-nav">
        <button type="button" class="btn-secondary" id="mg-back-hub">🧭 たんけんマップへ もどる</button>
      </div>
    `;

    page.querySelector('#mg-start-sort')?.addEventListener('click', () => {
      void gameAudio.unlockAndStartBgm();
      gameAudio.playTap();
      this.startSpeedSort();
      this.callbacks.onStateChange();
    });

    page.querySelector('#mg-start-quiz')?.addEventListener('click', () => {
      void gameAudio.unlockAndStartBgm();
      gameAudio.playTap();
      this.startStudentQuiz();
      this.callbacks.onStateChange();
    });

    page.querySelector('#mg-back-hub')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.callbacks.onExitToHub();
    });
  }

  private renderSpeedSort(page: HTMLElement): void {
    const grade = this.getGrade();
    const card = this.sortDeck[this.sortIndex];
    if (!card) {
      this.finishSpeedSort();
      return;
    }
    const student = STUDENT_PROFILES[card.studentId];
    const total = this.sortDeck.length;
    const progressPct = Math.round(((this.sortIndex + (this.sortAnswered ? 1 : 0)) / total) * 100);

    const cheerEntry =
      this.sortStreak > 0
        ? [...CHEER_MESSAGES_BY_STREAK].reverse().find((c) => this.sortStreak >= c.minStreak) ?? null
        : null;

    const cheerBannerHtml =
      this.sortAnswered?.isCorrect && cheerEntry
        ? `
          <div class="mg-cheer-strip pop-in">
            <div class="mg-cheer-avatars">
              ${STUDENT_IDS.map((id) => {
                const st = STUDENT_PROFILES[id];
                return `<img class="mg-cheer-img bounce-smile" src="${st.sprite}" alt="${escapeHtml(st.alt)}" />`;
              }).join('')}
            </div>
            <div class="mg-cheer-text">
              <span class="mg-streak-pill">✨ ${this.sortStreak}れんぞく せいかい！</span>
              <strong>${escapeHtml(cheerEntry.text)}</strong>
            </div>
          </div>
        `
        : '';

    page.innerHTML = `
      <div class="mg-play-header">
        <button type="button" class="btn-secondary mg-mini-back" id="sort-exit">◀ コーナーへ</button>
        <div class="mg-progress-block">
          <div class="mg-progress-meta">
            <strong>⚡ あんぜん・きけん スピードしわけ</strong>
            <span>もんだい ${this.sortIndex + 1} / ${total}</span>
          </div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" style="width:${progressPct}%"></div>
          </div>
        </div>
        <div class="mg-streak-box ${this.sortStreak >= 2 ? 'is-hot' : ''}">
          ${this.sortStreak > 0 ? `🔥 ${this.sortStreak}れんぞく` : '🎯 テンポよく！'}
        </div>
      </div>

      <section class="mg-stage-card pop-in">
        <div class="mg-presenter-row" style="--char-accent:${student.color};--char-bg:${student.tintBg};">
          <div class="mg-presenter-avatar">
            <img src="${student.sprite}" alt="${escapeHtml(student.alt)}" class="${this.sortAnswered?.isCorrect ? 'bounce-smile' : ''}" />
          </div>
          <div class="mg-presenter-bubble">
            <span class="char-speech-name" style="background:${student.color};">${escapeHtml(student.name)} からの もんだい</span>
            <p class="mg-presenter-line">これは「あんぜん（OK）」かな？「きけん（NG）」かな？</p>
          </div>
        </div>

        <div class="mg-sort-prompt-card ${
          this.sortAnswered
            ? this.sortAnswered.isCorrect
              ? 'is-correct'
              : 'is-review'
            : ''
        }">
          <div class="mg-sort-card-top">
            <span class="mg-sort-cat-chip">${card.icon} ${escapeHtml(card.categoryLabel)}</span>
            <span class="mg-sort-num-chip">CARD ${this.sortIndex + 1}</span>
          </div>
          <p class="mg-sort-statement">${escapeHtml(pickText(card.statement, grade))}</p>
        </div>

        ${
          !this.sortAnswered
            ? `
              <div class="mg-sort-actions">
                <button type="button" class="mg-sort-btn is-safe" id="btn-sort-safe">
                  <span class="mg-sort-btn-icon">⭕</span>
                  <span class="mg-sort-btn-label">あんぜん（OK）</span>
                </button>
                <button type="button" class="mg-sort-btn is-danger" id="btn-sort-danger">
                  <span class="mg-sort-btn-icon">❌</span>
                  <span class="mg-sort-btn-label">きけん（NG）</span>
                </button>
              </div>
            `
            : `
              ${cheerBannerHtml}
              <div class="mg-feedback-box ${this.sortAnswered.isCorrect ? 'is-good' : 'is-nudge'} pop-in">
                <div class="mg-feedback-head">
                  <span class="mg-feedback-mark">${this.sortAnswered.isCorrect ? '◎ せいかい！' : '💡 いっしょに おぼえよう！'}</span>
                  <span class="mg-answer-pill ${card.isSafe ? 'is-safe' : 'is-danger'}">
                    こたえ：${card.isSafe ? '⭕ あんぜん（OK）' : '❌ きけん（NG）'}
                  </span>
                </div>
                <p class="mg-feedback-one-line">${escapeHtml(pickText(card.explanation, grade))}</p>
                <div class="mg-rule-callout">📌 おぼえるルール：${escapeHtml(pickText(card.ruleSummary, grade))}</div>
              </div>
              <div class="mg-next-row">
                <button type="button" class="btn-primary mg-next-btn" id="btn-sort-next">
                  ${this.sortIndex + 1 < total ? 'つぎの カードへ ▶' : '🎉 けっかを みる！ ▶'}
                </button>
              </div>
            `
        }
      </section>
    `;

    page.querySelector('#sort-exit')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.view = 'menu';
      this.callbacks.onStateChange();
    });

    page.querySelector('#btn-sort-safe')?.addEventListener('click', () => {
      this.handleSortAnswer(card, true);
    });

    page.querySelector('#btn-sort-danger')?.addEventListener('click', () => {
      this.handleSortAnswer(card, false);
    });

    page.querySelector('#btn-sort-next')?.addEventListener('click', () => {
      gameAudio.playTap();
      if (this.sortIndex + 1 < total) {
        this.sortIndex += 1;
        this.sortAnswered = null;
        this.callbacks.onStateChange();
      } else {
        this.finishSpeedSort();
      }
    });
  }

  private handleSortAnswer(card: SpeedSortCard, pickedSafe: boolean): void {
    if (this.sortAnswered) return;
    const isCorrect = pickedSafe === card.isSafe;
    this.sortAnswered = { pickedSafe, isCorrect };

    if (isCorrect) {
      this.sortCorrect += 1;
      this.sortStreak += 1;
      this.sortBestStreakThisRun = Math.max(this.sortBestStreakThisRun, this.sortStreak);
      gameAudio.playGood();
    } else {
      this.sortStreak = 0;
      gameAudio.playNudge();
    }

    const grade = this.getGrade();
    this.sortLearnedRules.push({
      icon: card.icon,
      studentId: card.studentId,
      text: pickText(card.ruleSummary, grade),
    });
    this.recordLearnedRule(card.id);
    this.callbacks.persist();
    this.callbacks.onStateChange();
  }

  private finishSpeedSort(): void {
    const prog = this.ensureProgress();
    prog.sortPlays += 1;
    prog.sortBestCorrect = Math.max(prog.sortBestCorrect, this.sortCorrect);
    prog.sortBestStreak = Math.max(prog.sortBestStreak, this.sortBestStreakThisRun);
    this.callbacks.persist();
    gameAudio.playStamp();
    this.view = 'sort_result';
    this.callbacks.onStateChange();
  }

  private renderSpeedSortResult(page: HTMLElement): void {
    const total = this.sortDeck.length;
    const praise =
      this.sortCorrect === total
        ? 'パーフェクト！すべての カードを ばっちり しわけられたね！'
        : this.sortCorrect >= Math.ceil(total * 0.7)
          ? 'すごく よく できたね！あんぜんルールが しっかり 身についているよ！'
          : 'さいごまで ちょうせん えらい！おぼえた ルールを つぎに いかそう！';

    page.innerHTML = `
      <section class="mg-result-card pop-in">
        <div class="mg-result-badge">🎉 きょうの チャレンジ かんりょう！</div>
        <h2 class="mg-result-title">あんぜん・きけん スピードしわけ</h2>
        <div class="mg-result-six-row">
          ${STUDENT_IDS.map((id) => {
            const st = STUDENT_PROFILES[id];
            return `<img class="mg-result-char bounce-smile" src="${st.sprite}" alt="${escapeHtml(st.alt)}" />`;
          }).join('')}
        </div>
        <p class="mg-result-praise">${escapeHtml(praise)}</p>

        <div class="mg-result-stats">
          <div class="mg-stat-pill">
            <span>きょうの せいかい</span>
            <strong>${this.sortCorrect} / ${total} 問</strong>
          </div>
          <div class="mg-stat-pill">
            <span>れんぞく せいかい</span>
            <strong>${this.sortBestStreakThisRun} れんぞく</strong>
          </div>
          <div class="mg-stat-pill">
            <span>おぼえた ルール</span>
            <strong>${this.sortLearnedRules.length} こ</strong>
          </div>
        </div>

        <div class="mg-learned-box">
          <h3>📘 きょう おぼえた あんぜんルール</h3>
          <ul class="mg-learned-list">
            ${this.sortLearnedRules
              .map((item) => {
                const st = STUDENT_PROFILES[item.studentId];
                return `
                  <li>
                    <span class="mg-learned-tag" style="background:${st.color};">${escapeHtml(st.name)}</span>
                    <span>${item.icon} ${escapeHtml(item.text)}</span>
                  </li>
                `;
              })
              .join('')}
          </ul>
        </div>

        <div class="mg-result-actions">
          <button type="button" class="btn-primary" id="sort-replay">🔄 もういちど あそぶ</button>
          <button type="button" class="btn-secondary" id="sort-to-quiz">🎯 6人のクイズも やってみる</button>
          <button type="button" class="btn-secondary" id="sort-to-hub">🧭 たんけんマップへ</button>
        </div>
      </section>
    `;

    page.querySelector('#sort-replay')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.startSpeedSort();
      this.callbacks.onStateChange();
    });
    page.querySelector('#sort-to-quiz')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.startStudentQuiz();
      this.callbacks.onStateChange();
    });
    page.querySelector('#sort-to-hub')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.callbacks.onExitToHub();
    });
  }

  private renderStudentQuiz(page: HTMLElement): void {
    const grade = this.getGrade();
    const q = this.quizQuestions[this.quizIndex];
    if (!q) {
      this.finishStudentQuiz();
      return;
    }
    const student = STUDENT_PROFILES[q.studentId];
    const total = this.quizQuestions.length;
    const progressPct = Math.round(((this.quizIndex + (this.quizAnswered ? 1 : 0)) / total) * 100);

    page.innerHTML = `
      <div class="mg-play-header">
        <button type="button" class="btn-secondary mg-mini-back" id="quiz-exit">◀ コーナーへ</button>
        <div class="mg-progress-block">
          <div class="mg-progress-meta">
            <strong>🎯 6人の ネットあんぜんクイズ（${grade === 'low' ? '1〜3年' : '4〜6年'}）</strong>
            <span>${this.quizIndex + 1} / ${total} 問目</span>
          </div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" style="width:${progressPct}%"></div>
          </div>
        </div>
        <div class="mg-theme-pill" style="background:${student.color};">
          ${q.themeIcon} ${escapeHtml(q.themeLabel)}
        </div>
      </div>

      <div class="mg-quiz-roster">
        ${this.quizQuestions
          .map((item, idx) => {
            const st = STUDENT_PROFILES[item.studentId];
            const stateCls = idx === this.quizIndex ? 'is-active' : idx < this.quizIndex ? 'is-done' : '';
            return `
              <div class="mg-roster-dot ${stateCls}" style="--char-accent:${st.color};">
                <img src="${st.sprite}" alt="${escapeHtml(st.alt)}" loading="eager" decoding="sync" />
                <span>${escapeHtml(st.name)}</span>
              </div>
            `;
          })
          .join('')}
      </div>

      <section class="mg-stage-card pop-in">
        <div class="mg-presenter-row" style="--char-accent:${student.color};--char-bg:${student.tintBg};">
          <div class="mg-presenter-avatar">
            <img src="${student.sprite}" alt="${escapeHtml(student.alt)}" class="${this.quizAnswered?.isCorrect ? 'bounce-smile' : ''}" />
          </div>
          <div class="mg-presenter-bubble">
            <span class="char-speech-name" style="background:${student.color};">
              ${escapeHtml(student.name)} の とくいテーマ：${q.themeIcon} ${escapeHtml(q.themeLabel)}
            </span>
            <p class="mg-presenter-line">${escapeHtml(pickText(q.introLine, grade))}</p>
          </div>
        </div>

        <h3 class="mg-quiz-question">Q${this.quizIndex + 1}. ${escapeHtml(pickText(q.question, grade))}</h3>

        <div class="mg-quiz-options">
          ${q.options
            .map((opt, idx) => {
              const letters = ['A', 'B', 'C'];
              let cls = 'mg-quiz-opt';
              if (this.quizAnswered) {
                if (opt.isCorrect) cls += ' is-correct';
                else if (this.quizAnswered.optionId === opt.id) cls += ' is-wrong';
                else cls += ' is-muted';
              }
              return `
                <button type="button" class="${cls}" data-opt-id="${opt.id}" ${this.quizAnswered ? 'disabled' : ''}>
                  <span class="mg-opt-letter">${letters[idx] ?? idx + 1}</span>
                  <span class="mg-opt-text">${escapeHtml(pickText(opt.label, grade))}</span>
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          this.quizAnswered
            ? `
              <div class="mg-feedback-box ${this.quizAnswered.isCorrect ? 'is-good' : 'is-nudge'} pop-in">
                <div class="mg-feedback-head">
                  <span class="mg-feedback-mark">
                    ${this.quizAnswered.isCorrect ? '◎ せいかい！さすがだね！' : '💡 なるほど！ここが ポイントだよ！'}
                  </span>
                </div>
                <p class="mg-feedback-one-line">${escapeHtml(pickText(q.explanation, grade))}</p>
                <div class="mg-rule-callout">📌 おぼえるルール：${escapeHtml(pickText(q.ruleSummary, grade))}</div>
              </div>
              <div class="mg-next-row">
                <button type="button" class="btn-primary mg-next-btn" id="btn-quiz-next">
                  ${this.quizIndex + 1 < total ? 'つぎの クラスメイトへ ▶' : '🎉 まとめを みる！ ▶'}
                </button>
              </div>
            `
            : ''
        }
      </section>
    `;

    page.querySelector('#quiz-exit')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.view = 'menu';
      this.callbacks.onStateChange();
    });

    page.querySelectorAll('[data-opt-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const optId = (btn as HTMLElement).dataset.optId ?? '';
        this.handleQuizAnswer(q, optId);
      });
    });

    page.querySelector('#btn-quiz-next')?.addEventListener('click', () => {
      gameAudio.playTap();
      if (this.quizIndex + 1 < total) {
        this.quizIndex += 1;
        this.quizAnswered = null;
        this.callbacks.onStateChange();
      } else {
        this.finishStudentQuiz();
      }
    });
  }

  private handleQuizAnswer(q: StudentQuizQuestion, optionId: string): void {
    if (this.quizAnswered) return;
    const picked = q.options.find((o) => o.id === optionId);
    if (!picked) return;
    const isCorrect = picked.isCorrect;
    this.quizAnswered = { optionId, isCorrect };

    if (isCorrect) {
      this.quizCorrect += 1;
      gameAudio.playGood();
    } else {
      gameAudio.playNudge();
    }

    const grade = this.getGrade();
    this.quizLearnedRules.push({
      icon: q.themeIcon,
      studentId: q.studentId,
      theme: q.themeLabel,
      text: pickText(q.ruleSummary, grade),
    });
    this.recordLearnedRule(q.id);
    this.callbacks.persist();
    this.callbacks.onStateChange();
  }

  private finishStudentQuiz(): void {
    const prog = this.ensureProgress();
    prog.quizPlays += 1;
    prog.quizBestCorrect = Math.max(prog.quizBestCorrect, this.quizCorrect);
    this.callbacks.persist();
    gameAudio.playStamp();
    this.view = 'quiz_result';
    this.callbacks.onStateChange();
  }

  private renderStudentQuizResult(page: HTMLElement): void {
    const total = this.quizQuestions.length;
    const grade = this.getGrade();
    const praise =
      this.quizCorrect === total
        ? '全問せいかい！6人の あんぜんルールを ぜんぶ マスターしたね！'
        : this.quizCorrect >= 4
          ? 'とっても よく 考えたね！6つの テーマの 大切な ポイントが ばっちり！'
          : '6人の クイズに さいごまで ちょうせん えらい！おぼえた ルールを まいにちに いかそう！';

    page.innerHTML = `
      <section class="mg-result-card pop-in">
        <div class="mg-result-badge">🌟 きょうの チャレンジ かんりょう！</div>
        <h2 class="mg-result-title">6人の ネットあんぜんクイズ（${grade === 'low' ? '1〜3年生' : '4〜6年生'}）</h2>
        <div class="mg-result-six-row">
          ${STUDENT_IDS.map((id) => {
            const st = STUDENT_PROFILES[id];
            return `<img class="mg-result-char bounce-smile" src="${st.sprite}" alt="${escapeHtml(st.alt)}" />`;
          }).join('')}
        </div>
        <p class="mg-result-praise">${escapeHtml(praise)}</p>

        <div class="mg-result-stats">
          <div class="mg-stat-pill">
            <span>きょうの せいかい</span>
            <strong>${this.quizCorrect} / ${total} 問</strong>
          </div>
          <div class="mg-stat-pill">
            <span>チャレンジした テーマ</span>
            <strong>6つの テーマ</strong>
          </div>
        </div>

        <div class="mg-learned-box">
          <h3>📘 6人と おぼえた あんぜんルール</h3>
          <ul class="mg-learned-list">
            ${this.quizLearnedRules
              .map((item) => {
                const st = STUDENT_PROFILES[item.studentId];
                return `
                  <li>
                    <span class="mg-learned-tag" style="background:${st.color};">${escapeHtml(st.name)}（${escapeHtml(item.theme)}）</span>
                    <span>${item.icon} ${escapeHtml(item.text)}</span>
                  </li>
                `;
              })
              .join('')}
          </ul>
        </div>

        <div class="mg-result-actions">
          <button type="button" class="btn-primary" id="quiz-replay">🔄 もういちど ちょうせん</button>
          <button type="button" class="btn-secondary" id="quiz-to-sort">⚡ スピードしわけで あそぶ</button>
          <button type="button" class="btn-secondary" id="quiz-to-hub">🧭 たんけんマップへ</button>
        </div>
      </section>
    `;

    page.querySelector('#quiz-replay')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.startStudentQuiz();
      this.callbacks.onStateChange();
    });
    page.querySelector('#quiz-to-sort')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.startSpeedSort();
      this.callbacks.onStateChange();
    });
    page.querySelector('#quiz-to-hub')?.addEventListener('click', () => {
      gameAudio.playTap();
      this.callbacks.onExitToHub();
    });
  }
}

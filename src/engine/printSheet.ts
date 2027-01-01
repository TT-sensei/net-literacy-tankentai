import {
  getDiscussionItems,
  getStageCurriculumMeta,
  SIX_POWERS,
} from '../data/curriculumMeta';
import { PERSPECTIVE_META, YEAR_PROGRESSION } from '../storage';
import type {
  EvalPerspective,
  GradeLevel,
  LessonFormat,
  SchoolYear,
  StageDefinition,
} from '../types';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildPrintWorksheet(
  stage: StageDefinition,
  grade: GradeLevel,
  savedReflection: string,
  schoolYear: SchoolYear = grade === 'high' ? 5 : 2,
  lessonFormat: LessonFormat = '45min',
): void {
  const container = document.getElementById('print-sheet');
  if (!container) return;

  const yearInfo = YEAR_PROGRESSION[schoolYear];
  const meta = getStageCurriculumMeta(stage.id);
  const pMain = SIX_POWERS[meta.primaryPower];
  const pSub = SIX_POWERS[meta.secondaryPower];
  const plan = meta.lessonPlans[lessonFormat];
  const yearFocusText = meta.yearFocus[schoolYear];
  const discussionItems = getDiscussionItems(stage.id, grade);

  const gradeLabel = `${schoolYear}年生（${yearInfo.stageLabel}だんかい） ／ ${
    grade === 'low' ? 'てい学年（1〜3年）' : '中・高学年（4〜6年）'
  }`;

  const knowledgeHtml = stage.knowledgePoints
    .map((kp) => `<li>${escapeHtml(kp[grade])}</li>`)
    .join('');

  const useWellActionsHtml = meta.useWellActions
    .map((act) => `<li>${escapeHtml(act[grade])}</li>`)
    .join('');

  const discussionHtml = discussionItems
    .map(
      (item, idx) => `
      <div class="print-question-box">
        <div class="print-q-title">話し合い ${idx + 1}［${escapeHtml(item.roleTag)}］：${escapeHtml(item.question)}</div>
        <div class="print-q-starter">💬 話すヒント：${escapeHtml(item.starter)}</div>
        <div class="print-lines">
          <div class="print-line"></div>
          <div class="print-line"></div>
        </div>
      </div>`,
    )
    .join('');

  const reflectionPrompt = stage.reflection.prompts.map((p) => p[grade]).join(' ／ ');
  const perspKeys: EvalPerspective[] = ['knowledge', 'awareness', 'judgment', 'explanation'];
  const perspCheckHtml = perspKeys
    .map((k) => {
      const m = PERSPECTIVE_META[k];
      return `<div class="print-persp-item"><strong>${m.label}</strong>（${escapeHtml(m.desc)}）：［ ◎ ・ ○ ・ △ ］</div>`;
    })
    .join('');

  container.innerHTML = `
    <div class="print-page">
      <header class="print-header">
        <div class="print-brand">TT-sensei ネットリテラシーたんけんたい　じゅぎょうようワークシート（${escapeHtml(plan.formatLabel)}）</div>
        <div class="print-meta-row">
          <span>STAGE ${String(stage.number).padStart(2, '0')}：${escapeHtml(stage.category)}</span>
          <span>たいしょう：${escapeHtml(gradeLabel)}</span>
        </div>
        <h1 class="print-title">${escapeHtml(stage.title)}</h1>
        <div class="print-student-info">
          <span>（　　）年（　　）組　ばんごう（　　）</span>
          <span>なまえ：＿＿＿＿＿＿＿＿＿＿＿＿＿＿＿</span>
          <span>日づけ：　　月　　日</span>
        </div>
      </header>

      <section class="print-section">
        <h2>1. きょうの めあて（${escapeHtml(pMain.label)} ・ ${escapeHtml(pSub.label)}）</h2>
        <p class="print-objective">${escapeHtml(stage.objective[grade])}</p>
        <p class="print-year-focus"><strong>🎒 ${schoolYear}年生の 注目ポイント：</strong>${escapeHtml(yearFocusText)}</p>
      </section>

      <section class="print-section">
        <h2>2. たいせつな ポイント ＆ もっとよく使うコツ（じょうほう活用）</h2>
        <ul class="print-list">${knowledgeHtml}</ul>
        <div class="print-usewell-box">
          <div class="print-usewell-title">✨ もっとよく使うコツ：${escapeHtml(meta.useWellTip[grade])}</div>
          <ul class="print-list print-list-compact">${useWellActionsHtml}</ul>
        </div>
      </section>

      <section class="print-section">
        <h2>3. ペア・グループで 話し合ってみよう</h2>
        ${discussionHtml}
        <div class="print-question-box print-friend-box">
          <div class="print-q-title">🤝 友だちの考えで「いいな」「なるほど！」と思ったこと</div>
          <div class="print-lines">
            <div class="print-line"></div>
          </div>
        </div>
      </section>

      <section class="print-section">
        <h2>4. 4かんてんセルフチェック（ちしき・きづき・はんだん・せつめい）</h2>
        <div class="print-persp-grid">${perspCheckHtml}</div>
      </section>

      <section class="print-section">
        <h2>5. じぶんの ふりかえり ＆ あしたから やってみること</h2>
        <p class="print-sub">${escapeHtml(reflectionPrompt)}</p>
        <div class="print-reflection-box">
          ${savedReflection ? `<p class="print-saved-text">${escapeHtml(savedReflection)}</p>` : ''}
          <div class="print-line"></div>
          <div class="print-line"></div>
        </div>
      </section>

      <footer class="print-footer">
        <span>※ じつざいするこじんじょうほう・パスワードはワークシートにも書きこまないようにしましょう。</span>
        <span>TT-sensei ネットリテラシーたんけんたい</span>
      </footer>
    </div>
  `;
}

export function triggerWorksheetPrint(
  stage: StageDefinition,
  grade: GradeLevel,
  savedReflection: string,
  schoolYear: SchoolYear = grade === 'high' ? 5 : 2,
  lessonFormat: LessonFormat = '45min',
): void {
  buildPrintWorksheet(stage, grade, savedReflection, schoolYear, lessonFormat);
  window.print();
}

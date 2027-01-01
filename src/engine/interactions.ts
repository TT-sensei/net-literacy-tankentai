import { gameAudio } from '../audio';
import { getStageCurriculumMeta, SIX_POWERS } from '../data/curriculumMeta';
import { createSceneFigureElement, getStepSceneArt } from '../data/sceneArt';
import { PERSPECTIVE_META } from '../storage';
import {
  getStageCast,
  getStepCast,
  renderCharSpeechHtml,
  resolveChatStudent,
  STUDENT_PROFILES,
} from '../ui/characters';
import type {
  ChoiceStep,
  ClassificationStep,
  DiscoveryStep,
  EditingStep,
  EvalPerspective,
  FourStageFeedback,
  GradeLevel,
  GradeText,
  InvestigationStep,
  PlanningStep,
  Rating,
  StageStep,
} from '../types';

export interface StepEvaluationEvent {
  stepId: string;
  perspective: EvalPerspective;
  firstTryGood: boolean;
  hintsUsed: number;
}

export interface StepRenderCallbacks {
  stageId?: string;
  accentColor?: string;
  onComplete: (evalEvent?: StepEvaluationEvent) => void;
}

export function getStepPerspective(step: StageStep): EvalPerspective {
  if (step.perspective) return step.perspective;
  switch (step.type) {
    case 'discovery':
    case 'investigation':
      return 'awareness';
    case 'editing':
      return 'explanation';
    case 'choice':
    case 'classification':
    case 'planning':
    default:
      return 'judgment';
  }
}

export function pickText(text: GradeText, grade: GradeLevel): string {
  return text[grade];
}

export function ratingMeta(rating: Rating): {
  symbol: string;
  label: string;
  cssClass: string;
  emoji: string;
} {
  switch (rating) {
    case 'excellent':
      return { symbol: '◎', label: 'てきせつ', cssClass: 'rating-excellent', emoji: '😄' };
    case 'good':
      return { symbol: '○', label: 'よい', cssClass: 'rating-good', emoji: '🙂' };
    case 'think':
      return { symbol: '△', label: '考えよう', cssClass: 'rating-think', emoji: '🤔' };
    case 'retry':
      return { symbol: '×', label: '見直そう', cssClass: 'rating-retry', emoji: '💡' };
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderChatAvatarHtml(sender: string, fallbackEmoji: string): string {
  const student = resolveChatStudent(sender);
  if (student) {
    return `<div class="chat-avatar has-photo" style="border-color:${student.color};"><img src="${student.sprite}" alt="${escapeHtml(student.alt)}" /></div>`;
  }
  return `<div class="chat-avatar">${fallbackEmoji}</div>`;
}

function createProgressiveHintBox(
  hints: [GradeText, GradeText, GradeText],
  grade: GradeLevel,
  onHintUsed?: () => void,
  stageId?: string,
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'hint-box-wrap';
  let revealedCount = 0;
  const cast = getStageCast(stageId ?? '');

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn-hint';
  btn.textContent = grade === 'low' ? '💡 ヒントを みる（0 / 3）' : '💡 みんなのヒントを見る（0 / 3）';

  const list = document.createElement('div');
  list.className = 'hint-list';

  btn.addEventListener('click', () => {
    gameAudio.playTap();
    if (revealedCount < hints.length) {
      revealedCount += 1;
      onHintUsed?.();
      const buddyId = cast[(revealedCount - 1) % cast.length];
      const buddy = STUDENT_PROFILES[buddyId];
      const item = document.createElement('div');
      item.className = 'hint-item pop-in';
      item.innerHTML = `<img class="hint-char-mini" src="${buddy.sprite}" alt="${escapeHtml(buddy.alt)}" /><span class="hint-num" style="background:${buddy.color};">${escapeHtml(buddy.name)}のヒント${revealedCount}</span><span>${escapeHtml(
        pickText(hints[revealedCount - 1], grade),
      )}</span>`;
      list.appendChild(item);
      btn.textContent =
        revealedCount >= hints.length
          ? '💡 ヒントをぜんぶ見たよ（3 / 3）'
          : `💡 つぎのヒントを見る（${revealedCount} / 3）`;
      if (revealedCount >= hints.length) {
        btn.disabled = true;
      }
    }
  });

  wrap.appendChild(btn);
  wrap.appendChild(list);
  return wrap;
}

export function renderFeedbackPanel(
  feedback: FourStageFeedback,
  grade: GradeLevel,
  opts: {
    stageId?: string;
    onRetry?: () => void;
    onNext: () => void;
    allowProceedOnRetry?: boolean;
  },
): HTMLElement {
  const meta = ratingMeta(feedback.rating);
  const isPositive = feedback.rating === 'excellent' || feedback.rating === 'good';
  const cast = getStageCast(opts.stageId ?? '');
  const cheerBuddy = cast[0];
  const nudgeBuddy = cast[1] ?? cast[0];
  const curr = opts.stageId ? getStageCurriculumMeta(opts.stageId) : null;
  const powerBannerHtml =
    curr && isPositive
      ? (() => {
          const p1 = SIX_POWERS[curr.primaryPower];
          const p2 = SIX_POWERS[curr.secondaryPower];
          return `<div class="fb-power-strip">
            <span class="fb-power-label">🌟 のびた力：</span>
            <span class="six-power-chip" style="--sp-color:${p1.color};">${p1.icon} ${p1.label}</span>
            <span class="six-power-chip" style="--sp-color:${p2.color};">${p2.icon} ${p2.label}</span>
          </div>`;
        })()
      : '';

  if (isPositive) {
    gameAudio.playGood();
  } else {
    gameAudio.playNudge();
  }

  const reactionHtml =
    feedback.rating === 'excellent'
      ? renderCharSpeechHtml(
          cheerBuddy,
          grade === 'low'
            ? 'やったー！ ばっちり はんだん できたね！'
            : 'やったー！ とてもよいはんだんができたね！',
          { compact: true, tone: 'good' },
        )
      : feedback.rating === 'good'
        ? renderCharSpeechHtml(
            cheerBuddy,
            grade === 'low'
              ? 'いい かんがえだね！ ほかの えらびかたも ためしてみる？'
              : 'よい見方だね！ もっとよいほうほうがないかも考えてみよう！',
            { compact: true, tone: 'good' },
          )
        : renderCharSpeechHtml(
            nudgeBuddy,
            grade === 'low'
              ? 'だいじょうぶ！ いっしょに もういちど べつの えらびかたを かんがえてみよう！'
              : 'だいじょうぶだよ！ りゆうを読んで、もういちどべつのえらび方を考えてみよう！',
            { compact: true, tone: 'nudge' },
          );

  const card = document.createElement('div');
  card.className = `feedback-card pop-in ${meta.cssClass}`;
  card.innerHTML = `
    <div class="feedback-header">
      <div class="smiley-badge ${isPositive ? 'bounce-smile' : ''}">
        <span class="smiley-face">${meta.emoji}</span>
        <span class="rating-pill">${meta.symbol} ${meta.label}</span>
      </div>
      <div class="feedback-headline">${escapeHtml(pickText(feedback.headline, grade))}</div>
    </div>
    ${reactionHtml}
    ${powerBannerHtml}
    <div class="feedback-grid">
      <div class="fb-cell">
        <div class="fb-label">① 行動のけっか</div>
        <div class="fb-text">${escapeHtml(pickText(feedback.result, grade))}</div>
      </div>
      <div class="fb-cell">
        <div class="fb-label">② 相手へのえいきょう</div>
        <div class="fb-text">${escapeHtml(pickText(feedback.impact, grade))}</div>
      </div>
      <div class="fb-cell">
        <div class="fb-label">③ なぜ問題・大切なのか</div>
        <div class="fb-text">${escapeHtml(pickText(feedback.reason, grade))}</div>
      </div>
      <div class="fb-cell fb-cell-next">
        <div class="fb-label">④ 次にできること</div>
        <div class="fb-text">${escapeHtml(pickText(feedback.nextAction, grade))}</div>
      </div>
    </div>
  `;

  const actions = document.createElement('div');
  actions.className = 'feedback-actions';

  if (opts.onRetry && (!isPositive || feedback.rating === 'good')) {
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = isPositive ? 'btn-secondary' : 'btn-retry';
    retryBtn.textContent = isPositive ? '🔄 べつのえらび方もためす' : '🔄 もういちど考える';
    retryBtn.addEventListener('click', () => {
      gameAudio.playTap();
      opts.onRetry?.();
    });
    actions.appendChild(retryBtn);
  }

  if (isPositive || opts.allowProceedOnRetry) {
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = isPositive ? 'btn-primary' : 'btn-secondary';
    nextBtn.textContent = isPositive ? 'つぎへ すすむ！ ▶' : 'このまま つぎへ ▶';
    nextBtn.addEventListener('click', () => {
      gameAudio.playTap();
      opts.onNext();
    });
    actions.appendChild(nextBtn);
  }

  card.appendChild(actions);
  return card;
}

export function renderStep(
  container: HTMLElement,
  step: StageStep,
  grade: GradeLevel,
  callbacks: StepRenderCallbacks,
): void {
  container.innerHTML = '';
  const header = document.createElement('div');
  header.className = 'step-header';
  const typeBadgeMap: Record<StageStep['type'], string> = {
    choice: 'せんたく・ぶんき',
    discovery: '発見チャレンジ',
    classification: 'ぶんるいチャレンジ',
    investigation: 'ちょうさチャレンジ',
    editing: 'へんしゅうチャレンジ',
    planning: '計画チャレンジ',
  };
  const persp = getStepPerspective(step);
  const perspMeta = PERSPECTIVE_META[persp];
  header.innerHTML = `
    <div class="step-pill-row">
      <span class="step-type-pill">${typeBadgeMap[step.type]}</span>
      <span class="step-persp-pill" style="background:${perspMeta.color}20;border-color:${perspMeta.color};color:${perspMeta.color};">
        ${perspMeta.icon} かんてん：${perspMeta.label}
      </span>
    </div>
    <h3 class="step-title">${escapeHtml(pickText(step.title, grade))}</h3>
    <p class="step-prompt">${escapeHtml(pickText(step.prompt, grade))}</p>
  `;
  container.appendChild(header);

  const sceneArt = getStepSceneArt(callbacks.stageId ?? '', step);
  if (sceneArt) {
    container.appendChild(
      createSceneFigureElement(sceneArt, {
        grade,
        variant: 'step',
        badgeText: '🎨 ばめんイラスト',
        accentColor: callbacks.accentColor,
        cast: getStepCast(callbacks.stageId ?? '', step.id),
      }),
    );
  }

  const body = document.createElement('div');
  body.className = 'step-body';
  container.appendChild(body);

  switch (step.type) {
    case 'choice':
      renderChoiceStep(body, step, grade, callbacks);
      break;
    case 'discovery':
      renderDiscoveryStep(body, step, grade, callbacks);
      break;
    case 'classification':
      renderClassificationStep(body, step, grade, callbacks);
      break;
    case 'investigation':
      renderInvestigationStep(body, step, grade, callbacks);
      break;
    case 'editing':
      renderEditingStep(body, step, grade, callbacks);
      break;
    case 'planning':
      renderPlanningStep(body, step, grade, callbacks);
      break;
  }
}

// ---------------------------------------------------------------------------
// 1. せんたく・ぶんき型 (Choice / Branching)
// ---------------------------------------------------------------------------
function renderChoiceStep(
  container: HTMLElement,
  step: ChoiceStep,
  grade: GradeLevel,
  callbacks: StepRenderCallbacks,
): void {
  const feedbackSlot = document.createElement('div');
  feedbackSlot.className = 'feedback-slot';

  const chatList = document.createElement('div');
  if (step.chatMessages && step.chatMessages.length > 0) {
    const phone = document.createElement('div');
    phone.className = 'chat-simulator';
    const chatHeaderTitle = step.chatTitle ?? '💬 5年1組 グループチャット（かくう）';
    phone.innerHTML = `<div class="chat-sim-bar"><span>${escapeHtml(chatHeaderTitle)}</span><span class="chat-sim-tag">たいけんがめん</span></div>`;
    chatList.className = 'chat-messages';
    for (const msg of step.chatMessages) {
      const bubble = document.createElement('div');
      bubble.className = 'chat-row';
      bubble.innerHTML = `
        ${renderChatAvatarHtml(msg.sender, msg.avatar)}
        <div class="chat-content">
          <div class="chat-sender">${escapeHtml(msg.sender)}</div>
          <div class="chat-bubble">${escapeHtml(pickText(msg.text, grade))}</div>
        </div>
      `;
      chatList.appendChild(bubble);
    }
    phone.appendChild(chatList);
    container.appendChild(phone);
  }

  if (step.visualCard) {
    const vcard = document.createElement('div');
    vcard.className = 'scenario-visual-card';
    if (step.visualCard.accent) {
      vcard.style.borderColor = step.visualCard.accent;
    }
    vcard.innerHTML = `
      <div class="svc-badge" style="background:${step.visualCard.accent || '#3898EC'}">${escapeHtml(step.visualCard.badge)}</div>
      <div class="svc-title">${escapeHtml(step.visualCard.title)}</div>
      <div class="svc-body">${escapeHtml(pickText(step.visualCard.body, grade)).replace(/\n/g, '<br>')}</div>
    `;
    container.appendChild(vcard);
  }

  const filteredOptions = step.options.filter((opt) => {
    if (grade === 'low' && opt.highOnly) return false;
    if (grade === 'high' && opt.lowOnly) return false;
    return true;
  });

  const choicesWrap = document.createElement('div');
  choicesWrap.className = 'choice-list';

  const resetView = () => {
    feedbackSlot.innerHTML = '';
    choicesWrap.querySelectorAll('button').forEach((b) => {
      b.disabled = false;
      b.classList.remove('is-selected');
    });
    // Remove dynamically appended chat reactions
    chatList.querySelectorAll('.chat-dynamic').forEach((el) => el.remove());
  };

  let hadAttempt = false;
  let firstTryGood = false;
  let hintsUsed = 0;

  filteredOptions.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn';
    btn.innerHTML = `<span class="choice-num">${idx + 1}</span><span class="choice-label">${escapeHtml(
      pickText(opt.label, grade),
    )}</span>`;
    btn.addEventListener('click', () => {
      gameAudio.playTap();
      const isGood = opt.feedback.rating === 'excellent' || opt.feedback.rating === 'good';
      if (!hadAttempt) {
        hadAttempt = true;
        firstTryGood = isGood;
      }
      resetView();
      btn.classList.add('is-selected');

      if (opt.chatReply && step.chatMessages) {
        const selfRow = document.createElement('div');
        selfRow.className = 'chat-row chat-row-self chat-dynamic pop-in';
        selfRow.innerHTML = `
          <div class="chat-content">
            <div class="chat-sender">じぶん</div>
            <div class="chat-bubble chat-bubble-self">${escapeHtml(opt.chatReply)}</div>
          </div>
        `;
        chatList.appendChild(selfRow);

        if (opt.reactionMessages) {
          for (const r of opt.reactionMessages) {
            const reactRow = document.createElement('div');
            reactRow.className = 'chat-row chat-dynamic pop-in';
            reactRow.innerHTML = `
              ${renderChatAvatarHtml(r.sender, r.avatar)}
              <div class="chat-content">
                <div class="chat-sender">${escapeHtml(r.sender)}</div>
                <div class="chat-bubble">${escapeHtml(r.text)}</div>
              </div>
            `;
            chatList.appendChild(reactRow);
          }
        }
        chatList.scrollTop = chatList.scrollHeight;
      }

      feedbackSlot.innerHTML = '';
      feedbackSlot.appendChild(
        renderFeedbackPanel(opt.feedback, grade, {
          stageId: callbacks.stageId,
          onRetry: () => resetView(),
          onNext: () =>
            callbacks.onComplete({
              stepId: step.id,
              perspective: getStepPerspective(step),
              firstTryGood,
              hintsUsed,
            }),
          allowProceedOnRetry: false,
        }),
      );
      feedbackSlot.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    choicesWrap.appendChild(btn);
  });

  container.appendChild(choicesWrap);
  container.appendChild(createProgressiveHintBox(step.hints, grade, () => (hintsUsed += 1), callbacks.stageId));
  container.appendChild(feedbackSlot);
}

// ---------------------------------------------------------------------------
// 2. 発見型 (Discovery: Photo hotspots OR Email inbox inspection)
// ---------------------------------------------------------------------------
function renderDiscoveryStep(
  container: HTMLElement,
  step: DiscoveryStep,
  grade: GradeLevel,
  callbacks: StepRenderCallbacks,
): void {
  if (step.subtype === 'photo' && step.hotspots) {
    renderPhotoDiscovery(container, step, grade, callbacks);
  } else if (step.subtype === 'email' && step.emails) {
    renderEmailDiscovery(container, step, grade, callbacks);
  }
}

function renderPhotoDiscovery(
  container: HTMLElement,
  step: DiscoveryStep,
  grade: GradeLevel,
  callbacks: StepRenderCallbacks,
): void {
  const hotspots = step.hotspots || [];
  const targetCount = grade === 'low' ? (step.minFindLow ?? hotspots.length) : (step.minFindHigh ?? hotspots.length);
  const foundIds = new Set<string>();
  let hintsUsed = 0;

  const counterBar = document.createElement('div');
  counterBar.className = 'discovery-counter';
  const updateCounter = () => {
    counterBar.innerHTML = `<span>🔎 みつけた数：<strong>${foundIds.size} / ${hotspots.length}</strong></span>
      <span class="discovery-goal">（${targetCount}こ みつけたら クリア！）</span>`;
  };
  updateCounter();
  container.appendChild(counterBar);

  const stageBg =
    step.photoScene === 'stage9'
      ? 'assets/sprites/photo_stage9.webp'
      : step.photoScene === 'stage6'
        ? 'assets/sprites/photo_stage6.webp'
        : 'assets/sprites/photo_stage2.webp';
  const photoFrame = document.createElement('div');
  photoFrame.className = 'photo-discovery-frame';

  const photoHtml =
    step.photoScene === 'stage9'
      ? `
      <img class="photo-bg-img" src="${stageBg}" alt="SNSとうこう前のサンプル写真" />
      <img class="photo-char photo-char-left" src="${STUDENT_PROFILES.riku.sprite}" alt="${STUDENT_PROFILES.riku.alt}" />
      <img class="photo-char photo-char-right" src="${STUDENT_PROFILES.kai.sprite}" alt="${STUDENT_PROFILES.kai.alt}" />
      <div class="photo-diegetic-tag tag-location-s9">📍 いちじょうほうON：みどり市 さくら町</div>
      <div class="photo-diegetic-tag tag-sns-badge-s9">📷 ピカフォト（かくうSNS）</div>
      <div class="photo-diegetic-tag tag-envelope-s9">✉️ 〒000-0000<br>さくら町3-2 山田</div>
      <div class="photo-diegetic-tag tag-caption-s9">💬 とうこう文：きょうから3日間、家族で旅行！家はるすだよ✈️</div>
    `
      : step.photoScene === 'stage6'
        ? `
      <img class="photo-bg-img" src="${stageBg}" alt="ライブはいしんプレビューはいけい" />
      <img class="photo-char photo-char-left" src="${STUDENT_PROFILES.saku.sprite}" alt="${STUDENT_PROFILES.saku.alt}" />
      <img class="photo-char photo-char-right" src="${STUDENT_PROFILES.tsuki.sprite}" alt="${STUDENT_PROFILES.tsuki.alt}" />
      <img class="photo-car-img" src="assets/sprites/parked_car.webp" alt="ちゅうしゃ中の車" />
      <div class="photo-diegetic-tag tag-live-s6">🔴 LIVE はいしんプレビュー</div>
      <div class="photo-diegetic-tag tag-school-s6">あおぞら小</div>
      <div class="photo-diegetic-tag tag-nameplate-s6">たなか</div>
      <div class="photo-diegetic-tag tag-nametag-s6">さとう</div>
      <div class="photo-diegetic-tag tag-carplate-s6">みどり 12-34</div>
    `
        : `
      <img class="photo-bg-img" src="${stageBg}" alt="学校前のサンプル写真" />
      <img class="photo-char photo-char-left" src="${STUDENT_PROFILES.sora.sprite}" alt="${STUDENT_PROFILES.sora.alt}" />
      <img class="photo-char photo-char-right" src="${STUDENT_PROFILES.nami.sprite}" alt="${STUDENT_PROFILES.nami.alt}" />
      <div class="photo-diegetic-tag tag-gps-s2">📍 GPSいちじょうほう：みどり市さくら町</div>
      <div class="photo-diegetic-tag tag-school-s2">みどり小</div>
      <div class="photo-diegetic-tag tag-crest-s2">🛡️校章</div>
      <div class="photo-diegetic-tag tag-nametag-s2">さとう ゆうと</div>
      <div class="photo-diegetic-tag tag-houseplate-s2">ひょうさつ：さとう</div>
      <div class="photo-diegetic-tag tag-pole-s2">電柱：さくら町2-5</div>
    `;

  photoFrame.innerHTML = photoHtml;

  const foundLog = document.createElement('div');
  foundLog.className = 'found-log';

  const feedbackSlot = document.createElement('div');
  feedbackSlot.className = 'feedback-slot';

  hotspots.forEach((hs) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'photo-hotspot';
    btn.style.left = `${hs.x}%`;
    btn.style.top = `${hs.y}%`;
    btn.style.width = `${hs.w}%`;
    btn.style.height = `${hs.h}%`;
    btn.setAttribute('aria-label', pickText(hs.label, grade));
    btn.innerHTML = `<span class="hotspot-ring"></span>`;

    btn.addEventListener('click', () => {
      if (foundIds.has(hs.id)) return;
      foundIds.add(hs.id);
      gameAudio.playDiscover();
      btn.classList.add('is-found');
      btn.innerHTML = `<span class="hotspot-check">✔</span>`;
      updateCounter();

      const item = document.createElement('div');
      item.className = 'found-card pop-in';
      item.innerHTML = `
        <div class="found-card-title">✔ ${escapeHtml(pickText(hs.label, grade))}</div>
        <div class="found-card-desc">${escapeHtml(pickText(hs.explanation, grade))}</div>
      `;
      foundLog.prepend(item);

      if (foundIds.size >= targetCount && feedbackSlot.childElementCount === 0) {
        feedbackSlot.appendChild(
          renderFeedbackPanel(step.summaryFeedback, grade, {
            stageId: callbacks.stageId,
            onNext: () =>
              callbacks.onComplete({
                stepId: step.id,
                perspective: getStepPerspective(step),
                firstTryGood: hintsUsed === 0,
                hintsUsed,
              }),
          }),
        );
      }
    });
    photoFrame.appendChild(btn);
  });

  container.appendChild(photoFrame);
  container.appendChild(foundLog);
  container.appendChild(createProgressiveHintBox(step.hints, grade, () => (hintsUsed += 1), callbacks.stageId));
  container.appendChild(feedbackSlot);
}

function renderEmailDiscovery(
  container: HTMLElement,
  step: DiscoveryStep,
  grade: GradeLevel,
  callbacks: StepRenderCallbacks,
): void {
  const emails = step.emails || [];
  let activeEmailId = emails[0]?.id ?? '';
  const tappedParts = new Set<string>();
  const judgedEmails: Record<string, string> = {};
  let hadMistake = false;
  let hintsUsed = 0;

  const inboxLayout = document.createElement('div');
  inboxLayout.className = 'email-inbox';

  const listCol = document.createElement('div');
  listCol.className = 'email-list';

  const detailCol = document.createElement('div');
  detailCol.className = 'email-detail';

  const feedbackSlot = document.createElement('div');
  feedbackSlot.className = 'feedback-slot';

  const levelMeta = [
    { id: 'danger', label: '🔴 きけん', color: '#E63946' },
    { id: 'caution', label: '🟡 ようかくにん', color: '#FF9F1C' },
    { id: 'safeish', label: '🟢 ひかくてきもんだいが少ない', color: '#2EC4B6' },
  ];

  const checkAllDone = () => {
    const allCorrect = emails.every((em) => judgedEmails[em.id] === em.expectedLevel);
    if (allCorrect && feedbackSlot.childElementCount === 0) {
      feedbackSlot.appendChild(
        renderFeedbackPanel(step.summaryFeedback, grade, {
          stageId: callbacks.stageId,
          onNext: () =>
            callbacks.onComplete({
              stepId: step.id,
              perspective: getStepPerspective(step),
              firstTryGood: !hadMistake,
              hintsUsed,
            }),
        }),
      );
    }
  };

  const renderEmailUI = () => {
    listCol.innerHTML = '';
    emails.forEach((em, idx) => {
      const done = judgedEmails[em.id] === em.expectedLevel;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `email-tab ${em.id === activeEmailId ? 'is-active' : ''} ${done ? 'is-done' : ''}`;
      item.innerHTML = `
        <div class="email-tab-top">
          <span>メール ${idx + 1}</span>
          <span>${done ? '✅ ちょうさかんりょう' : '📩 みかんりょう'}</span>
        </div>
        <div class="email-tab-subj">${escapeHtml(em.subject)}</div>
      `;
      item.addEventListener('click', () => {
        gameAudio.playTap();
        activeEmailId = em.id;
        renderEmailUI();
      });
      listCol.appendChild(item);
    });

    const active = emails.find((e) => e.id === activeEmailId);
    if (!active) return;

    const currentJudge = judgedEmails[active.id];
    const isCorrect = currentJudge === active.expectedLevel;

    detailCol.innerHTML = `
      <div class="email-meta">
        <div><strong>そうしんもと：</strong>${escapeHtml(active.from)}</div>
        <div><strong>けんめい：</strong>${escapeHtml(active.subject)}</div>
      </div>
      <div class="email-body-box">${escapeHtml(active.body)}</div>
      <div class="email-sub-title">① 気になる部分をタップして調べよう</div>
      <div class="email-parts"></div>
      <div class="email-part-note"></div>
      <div class="email-sub-title">② このメールのきけんどをえらぼう</div>
      <div class="email-judge-row"></div>
      <div class="email-judge-msg"></div>
    `;

    const partsWrap = detailCol.querySelector('.email-parts') as HTMLElement;
    const partNote = detailCol.querySelector('.email-part-note') as HTMLElement;

    active.suspiciousParts.forEach((part) => {
      const pbtn = document.createElement('button');
      pbtn.type = 'button';
      pbtn.className = `email-part-chip ${tappedParts.has(part.id) ? 'is-tapped' : ''}`;
      pbtn.textContent = `🔎 「${part.text}」`;
      pbtn.addEventListener('click', () => {
        tappedParts.add(part.id);
        gameAudio.playDiscover();
        pbtn.classList.add('is-tapped');
        partNote.innerHTML = `<div class="email-clue-note pop-in">💡 ${escapeHtml(
          pickText(part.reason, grade),
        )}</div>`;
      });
      partsWrap.appendChild(pbtn);
    });

    const judgeRow = detailCol.querySelector('.email-judge-row') as HTMLElement;
    const judgeMsg = detailCol.querySelector('.email-judge-msg') as HTMLElement;

    if (currentJudge) {
      judgeMsg.innerHTML = isCorrect
        ? `<div class="judge-ok pop-in">◎ せいかい！ ${escapeHtml(pickText(active.explanation, grade))}</div>`
        : `<div class="judge-ng pop-in">🤔 もういちどメールの中身をよく読んでえらんでみよう！</div>`;
    }

    levelMeta.forEach((lm) => {
      const jbtn = document.createElement('button');
      jbtn.type = 'button';
      jbtn.className = `judge-btn ${currentJudge === lm.id ? 'is-selected' : ''}`;
      jbtn.textContent = lm.label;
      jbtn.addEventListener('click', () => {
        judgedEmails[active.id] = lm.id;
        if (lm.id === active.expectedLevel) {
          gameAudio.playGood();
        } else {
          hadMistake = true;
          gameAudio.playNudge();
        }
        renderEmailUI();
        checkAllDone();
      });
      judgeRow.appendChild(jbtn);
    });
  };

  renderEmailUI();
  inboxLayout.appendChild(listCol);
  inboxLayout.appendChild(detailCol);
  container.appendChild(inboxLayout);
  container.appendChild(createProgressiveHintBox(step.hints, grade, () => (hintsUsed += 1), callbacks.stageId));
  container.appendChild(feedbackSlot);
}

// ---------------------------------------------------------------------------
// 3. ぶんるい型 (Classification: Tap-to-classify items)
// ---------------------------------------------------------------------------
function renderClassificationStep(
  container: HTMLElement,
  step: ClassificationStep,
  grade: GradeLevel,
  callbacks: StepRenderCallbacks,
): void {
  if (step.note) {
    const note = document.createElement('div');
    note.className = 'step-note-banner';
    note.textContent = pickText(step.note, grade);
    container.appendChild(note);
  }

  const selections: Record<string, string> = {};
  let hadMistake = false;
  let hintsUsed = 0;

  const listWrap = document.createElement('div');
  listWrap.className = 'classify-list';

  const checkBtn = document.createElement('button');
  checkBtn.type = 'button';
  checkBtn.className = 'btn-primary classify-check-btn';
  checkBtn.textContent = 'ぜんぶえらんだ！答え合わせをする ✔';
  checkBtn.disabled = true;

  const feedbackSlot = document.createElement('div');
  feedbackSlot.className = 'feedback-slot';

  const renderRows = (showResults: boolean) => {
    listWrap.innerHTML = '';
    step.items.forEach((item) => {
      const picked = selections[item.id];
      const isOk = picked ? item.acceptedCategories.includes(picked) : false;

      const row = document.createElement('div');
      row.className = `classify-row ${showResults ? (isOk ? 'row-ok' : 'row-ng') : ''}`;

      const labelEl = document.createElement('div');
      labelEl.className = 'classify-item-label';
      labelEl.textContent = pickText(item.label, grade);
      row.appendChild(labelEl);

      const catBtns = document.createElement('div');
      catBtns.className = 'classify-cat-btns';

      step.categories.forEach((cat) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `classify-cat-btn ${picked === cat.id ? 'is-selected' : ''}`;
        if (picked === cat.id) {
          b.style.background = cat.color;
          b.style.color = '#fff';
          b.style.borderColor = '#4A2E1B';
        }
        b.textContent = `${cat.icon} ${cat.label}`;
        b.addEventListener('click', () => {
          gameAudio.playTap();
          selections[item.id] = cat.id;
          feedbackSlot.innerHTML = '';
          renderRows(false);
          checkBtn.disabled = Object.keys(selections).length < step.items.length;
        });
        catBtns.appendChild(b);
      });
      row.appendChild(catBtns);

      if (showResults) {
        const exp = document.createElement('div');
        exp.className = `classify-exp ${isOk ? 'exp-ok' : 'exp-ng'}`;
        exp.textContent = `${isOk ? '◎' : '△ 見直そう：'} ${pickText(item.explanation, grade)}`;
        row.appendChild(exp);
      }

      listWrap.appendChild(row);
    });
  };

  renderRows(false);

  checkBtn.addEventListener('click', () => {
    renderRows(true);
    const wrongCount = step.items.filter(
      (item) => !item.acceptedCategories.includes(selections[item.id] || ''),
    ).length;

    feedbackSlot.innerHTML = '';
    if (wrongCount === 0) {
      feedbackSlot.appendChild(
        renderFeedbackPanel(step.summaryFeedback, grade, {
          stageId: callbacks.stageId,
          onNext: () =>
            callbacks.onComplete({
              stepId: step.id,
              perspective: getStepPerspective(step),
              firstTryGood: !hadMistake,
              hintsUsed,
            }),
        }),
      );
    } else {
      hadMistake = true;
      gameAudio.playNudge();
      const nudge = document.createElement('div');
      nudge.className = 'classify-nudge pop-in';
      nudge.innerHTML = `
        <strong>🤔 あと ${wrongCount} ことも もういちど 見直してみよう！</strong>
        <p>赤いわくのかいせつを読んで、ぴったりのぶんるいをえらび直してみてね。</p>
      `;
      feedbackSlot.appendChild(nudge);
    }
  });

  container.appendChild(listWrap);
  container.appendChild(checkBtn);
  container.appendChild(createProgressiveHintBox(step.hints, grade, () => (hintsUsed += 1), callbacks.stageId));
  container.appendChild(feedbackSlot);
}

// ---------------------------------------------------------------------------
// 4. ちょうさ型 (Investigation: Open evidence cards, then judge)
// ---------------------------------------------------------------------------
function renderInvestigationStep(
  container: HTMLElement,
  step: InvestigationStep,
  grade: GradeLevel,
  callbacks: StepRenderCallbacks,
): void {
  const openedIds = new Set<string>();
  let hadAttempt = false;
  let firstTryGood = false;
  let hintsUsed = 0;

  const cardsWrap = document.createElement('div');
  cardsWrap.className = 'investigation-grid';

  const questionBox = document.createElement('div');
  questionBox.className = 'investigation-question';

  const feedbackSlot = document.createElement('div');
  feedbackSlot.className = 'feedback-slot';

  const updateQuestionArea = () => {
    const allOpened = step.sources.every((s) => openedIds.has(s.id));
    if (!allOpened) {
      questionBox.innerHTML = `<div class="inv-lock-note">🔎 まずは上のカードをぜんぶタップして中身を調べよう！（${openedIds.size} / ${step.sources.length}）</div>`;
      return;
    }

    questionBox.innerHTML = `<div class="inv-q-title">📌 ${escapeHtml(pickText(step.question, grade))}</div>`;
    const optWrap = document.createElement('div');
    optWrap.className = 'choice-list';

    const filtered = step.options.filter((o) => {
      if (grade === 'low' && o.highOnly) return false;
      if (grade === 'high' && o.lowOnly) return false;
      return true;
    });

    filtered.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'choice-btn';
      btn.innerHTML = `<span class="choice-num">${idx + 1}</span><span class="choice-label">${escapeHtml(
        pickText(opt.label, grade),
      )}</span>`;
      btn.addEventListener('click', () => {
        gameAudio.playTap();
        const isGood = opt.feedback.rating === 'excellent' || opt.feedback.rating === 'good';
        if (!hadAttempt) {
          hadAttempt = true;
          firstTryGood = isGood;
        }
        optWrap.querySelectorAll('button').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        feedbackSlot.innerHTML = '';
        feedbackSlot.appendChild(
          renderFeedbackPanel(opt.feedback, grade, {
            stageId: callbacks.stageId,
            onRetry: () => {
              feedbackSlot.innerHTML = '';
              btn.classList.remove('is-selected');
            },
            onNext: () =>
              callbacks.onComplete({
                stepId: step.id,
                perspective: getStepPerspective(step),
                firstTryGood,
                hintsUsed,
              }),
          }),
        );
      });
      optWrap.appendChild(btn);
    });
    questionBox.appendChild(optWrap);
  };

  step.sources.forEach((src) => {
    const card = document.createElement('div');
    card.className = 'inv-card';
    card.innerHTML = `
      <div class="inv-card-head">
        <span class="inv-tag">${escapeHtml(src.tag)}</span>
        <span class="inv-status">タップしてちょうさ 🔎</span>
      </div>
      <div class="inv-card-title">${escapeHtml(src.title)}</div>
      <div class="inv-card-content">${escapeHtml(pickText(src.content, grade)).replace(/\n/g, '<br>')}</div>
      <div class="inv-clues hidden"></div>
    `;

    const cluesEl = card.querySelector('.inv-clues') as HTMLElement;
    const statusEl = card.querySelector('.inv-status') as HTMLElement;

    src.clues.forEach((c) => {
      const row = document.createElement('div');
      row.className = 'inv-clue-row';
      row.innerHTML = `<span class="inv-clue-k">${escapeHtml(c.label)}：</span><span>${escapeHtml(
        pickText(c.value, grade),
      )}</span>`;
      cluesEl.appendChild(row);
    });

    card.addEventListener('click', () => {
      if (!openedIds.has(src.id)) {
        openedIds.add(src.id);
        gameAudio.playDiscover();
        card.classList.add('is-opened');
        cluesEl.classList.remove('hidden');
        statusEl.textContent = '✅ ちょうさずみ';
        updateQuestionArea();
      }
    });
    cardsWrap.appendChild(card);
  });

  updateQuestionArea();
  container.appendChild(cardsWrap);
  container.appendChild(questionBox);
  container.appendChild(createProgressiveHintBox(step.hints, grade, () => (hintsUsed += 1), callbacks.stageId));
  container.appendChild(feedbackSlot);
}

// ---------------------------------------------------------------------------
// 5. へんしゅう型 (Editing: Revise a draft message or citation with live preview)
// ---------------------------------------------------------------------------
function renderEditingStep(
  container: HTMLElement,
  step: EditingStep,
  grade: GradeLevel,
  callbacks: StepRenderCallbacks,
): void {
  const editorCard = document.createElement('div');
  editorCard.className = 'editor-preview-card';
  editorCard.innerHTML = `
    <div class="editor-label">${escapeHtml(step.originalLabel)}</div>
    <div class="editor-text-box" id="editor-live-box">${escapeHtml(step.originalText)}</div>
    <div class="editor-sub">${escapeHtml(pickText(step.contextHint, grade))}</div>
  `;
  container.appendChild(editorCard);

  const liveBox = editorCard.querySelector('#editor-live-box') as HTMLElement;
  const feedbackSlot = document.createElement('div');
  feedbackSlot.className = 'feedback-slot';

  const optWrap = document.createElement('div');
  optWrap.className = 'choice-list';

  let hadAttempt = false;
  let firstTryGood = false;
  let hintsUsed = 0;

  step.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'choice-btn';
    btn.innerHTML = `<span class="choice-num">${idx + 1}</span><span class="choice-label">${escapeHtml(
      pickText(opt.label, grade),
    )}</span>`;
    btn.addEventListener('click', () => {
      gameAudio.playTap();
      const isGood = opt.feedback.rating === 'excellent' || opt.feedback.rating === 'good';
      if (!hadAttempt) {
        hadAttempt = true;
        firstTryGood = isGood;
      }
      optWrap.querySelectorAll('button').forEach((b) => b.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      liveBox.textContent = opt.previewText;
      liveBox.classList.add('is-updated');

      feedbackSlot.innerHTML = '';
      feedbackSlot.appendChild(
        renderFeedbackPanel(opt.feedback, grade, {
          stageId: callbacks.stageId,
          onRetry: () => {
            feedbackSlot.innerHTML = '';
            liveBox.textContent = step.originalText;
            liveBox.classList.remove('is-updated');
            btn.classList.remove('is-selected');
          },
          onNext: () =>
            callbacks.onComplete({
              stepId: step.id,
              perspective: getStepPerspective(step),
              firstTryGood,
              hintsUsed,
            }),
        }),
      );
    });
    optWrap.appendChild(btn);
  });

  container.appendChild(optWrap);
  container.appendChild(createProgressiveHintBox(step.hints, grade, () => (hintsUsed += 1), callbacks.stageId));
  container.appendChild(feedbackSlot);
}

// ---------------------------------------------------------------------------
// 6. 計画型 (Planning: Tap-to-place schedule builder)
// ---------------------------------------------------------------------------
function renderPlanningStep(
  container: HTMLElement,
  step: PlanningStep,
  grade: GradeLevel,
  callbacks: StepRenderCallbacks,
): void {
  const assignments: Record<string, string> = {};
  let selectedActivityId: string = step.activities[0]?.id ?? '';
  let hadMistake = false;
  let hintsUsed = 0;

  const paletteWrap = document.createElement('div');
  paletteWrap.className = 'plan-palette';

  const timetableWrap = document.createElement('div');
  timetableWrap.className = 'plan-timetable';

  const checkBtn = document.createElement('button');
  checkBtn.type = 'button';
  checkBtn.className = 'btn-primary classify-check-btn';
  checkBtn.textContent = 'この時間わりでチェックする！ ⏰';
  checkBtn.disabled = true;

  const feedbackSlot = document.createElement('div');
  feedbackSlot.className = 'feedback-slot';

  const openSlots = step.slots.filter((s) => !s.fixedActivity);

  const renderPalette = () => {
    paletteWrap.innerHTML = `<div class="plan-step-hint">① いれたい行動をタップしてえらぼう：</div>`;
    const row = document.createElement('div');
    row.className = 'plan-act-row';
    step.activities.forEach((act) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `plan-act-chip ${selectedActivityId === act.id ? 'is-selected' : ''}`;
      btn.style.borderColor = act.color;
      if (selectedActivityId === act.id) {
        btn.style.background = act.color;
        btn.style.color = '#fff';
      }
      btn.textContent = `${act.icon} ${act.label}`;
      btn.addEventListener('click', () => {
        gameAudio.playTap();
        selectedActivityId = act.id;
        renderPalette();
      });
      row.appendChild(btn);
    });
    paletteWrap.appendChild(row);
  };

  const renderTimetable = () => {
    timetableWrap.innerHTML = `<div class="plan-step-hint">② 下のあいている時間たいをタップしてはいちしよう：</div>`;
    step.slots.forEach((slot) => {
      const row = document.createElement('div');
      row.className = `plan-slot-row ${slot.fixedActivity ? 'is-fixed' : 'is-open'}`;

      const timeEl = document.createElement('div');
      timeEl.className = 'plan-time';
      timeEl.textContent = slot.time;
      row.appendChild(timeEl);

      if (slot.fixedActivity) {
        const fixedEl = document.createElement('div');
        fixedEl.className = 'plan-fixed-box';
        fixedEl.textContent = `${slot.fixedIcon || ''} ${slot.fixedActivity}`;
        row.appendChild(fixedEl);
      } else {
        const assignedId = assignments[slot.id];
        const act = step.activities.find((a) => a.id === assignedId);
        const slotBtn = document.createElement('button');
        slotBtn.type = 'button';
        slotBtn.className = `plan-slot-btn ${act ? 'has-act' : ''}`;
        if (act) {
          slotBtn.style.background = act.color;
          slotBtn.style.color = '#fff';
          slotBtn.textContent = `${act.icon} ${act.label}（タップでへんこう）`;
        } else {
          slotBtn.textContent = '＋ タップしてここに入れる';
        }
        slotBtn.addEventListener('click', () => {
          gameAudio.playTap();
          assignments[slot.id] = selectedActivityId;
          feedbackSlot.innerHTML = '';
          renderTimetable();
          checkBtn.disabled = openSlots.some((s) => !assignments[s.id]);
        });
        row.appendChild(slotBtn);
      }
      timetableWrap.appendChild(row);
    });
  };

  checkBtn.addEventListener('click', () => {
    const fb = step.evaluate(assignments);
    const isGood = fb.rating === 'excellent' || fb.rating === 'good';
    if (!isGood) hadMistake = true;
    feedbackSlot.innerHTML = '';
    feedbackSlot.appendChild(
      renderFeedbackPanel(fb, grade, {
        stageId: callbacks.stageId,
        onRetry: () => {
          feedbackSlot.innerHTML = '';
        },
        onNext: () =>
          callbacks.onComplete({
            stepId: step.id,
            perspective: getStepPerspective(step),
            firstTryGood: !hadMistake,
            hintsUsed,
          }),
      }),
    );
  });

  renderPalette();
  renderTimetable();
  container.appendChild(paletteWrap);
  container.appendChild(timetableWrap);
  container.appendChild(checkBtn);
  container.appendChild(createProgressiveHintBox(step.hints, grade, () => (hintsUsed += 1)));
  container.appendChild(feedbackSlot);
}

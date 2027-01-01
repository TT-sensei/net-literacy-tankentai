import type { GradeLevel, GradeText, StageStep } from '../types';
import { STUDENT_PROFILES, type StudentId } from '../ui/characters';

export interface SceneArtEntry {
  src: string;
  alt: string;
  caption?: GradeText;
  hasNativeCast?: boolean;
}

export const STAGE_SCENE_ART: Record<string, SceneArtEntry> = {
  'stage-01': {
    src: 'assets/scenes/stage01_scene.webp',
    alt: '教室でタブレットを見ながらメッセージのつたわり方を考える小学生たち',
    caption: {
      low: 'もじだけの やりとり、どんな きもちが つたわるかな？',
      high: '文字だけのメッセージで、相手の気持ちがどうつたわるか考えてみよう',
    },
  },
  'stage-02': {
    src: 'assets/scenes/stage02_scene.webp',
    alt: '学校の校門前でスマートフォンを使ってきねん写真をとる小学生たち',
    caption: {
      low: 'しゃしんの なかに、どんな ひみつが うつっているかな？',
      high: '1まいの写真から読み取れるこじんじょうほうや手がかりをかくにんしよう',
    },
  },
  'stage-03': {
    src: 'assets/scenes/stage03_scene.webp',
    alt: 'パソコンの画面をむしめがねで調べながらカギやメールをかくにんする小学生たち',
    caption: {
      low: 'あやしい メールと だいじな パスワードを チェックしよう！',
      high: 'ふしんなメールやパスワード・けんげんのあんぜんせいをしっかりみきわめよう',
    },
  },
  'stage-04': {
    src: 'assets/scenes/stage04_scene.webp',
    alt: '学校の図書室でタブレットとずかんをみくらべてニュースを調べる小学生たち',
    caption: {
      low: 'その ニュース、ほんとうかな？ ほんや じょうほうで しらべよう！',
      high: 'ネットのニュースや数字・写真をふくすうのじょうほうげんでたしかめよう',
    },
  },
  'stage-05': {
    src: 'assets/scenes/stage05_scene.webp',
    alt: '図工室でタブレットや絵の具を使って作品づくりを楽しむ小学生たち',
    caption: {
      low: 'えや おんがく、ぶんしょうの ルールを まもって つくろう！',
      high: 'ちょさくけんや正しいいんよう、ライセンスを守ってそうさくを楽しもう',
    },
  },
  'stage-06': {
    src: 'assets/scenes/stage06_scene.webp',
    alt: '教室で読書中の友だちに写真をとっていいか声をかける男の子',
    caption: {
      low: 'しゃしんを とる まえ、のせる まえに ひと声 かけよう！',
      high: 'とるがわ・とられるがわ・公開するがわの立場からマナーを考えよう',
    },
  },
  'stage-07': {
    src: 'assets/scenes/stage07_scene.webp',
    alt: '夕方の部屋で時計を見ながらタブレットとのつき合い方を考える男の子',
    caption: {
      low: 'べんきょう・あそび・やすむ じかんの バランスを かんがえよう！',
      high: 'ゲームや動画の時間・かきん・こうこくとの上手なつき合い方を考えよう',
    },
  },
  'stage-08': {
    src: 'assets/scenes/stage08_scene.webp',
    alt: '教室でタブレットのAIロボットと地図帳をみくらべながら学ぶ小学生たち',
    caption: {
      low: 'AIの こたえを ほんや じぶんで たしかめながら つかおう！',
      high: 'AIのとくい・ふとくいをりかいして、かしこく安全に活用しよう',
    },
  },
  'stage-09': {
    src: 'assets/scenes/stage09_scene.webp',
    alt: 'まどの外にタワーが見える部屋でスマホの写真をかくにんする小学生たち',
    caption: {
      low: 'SNSに のせる まえに、かおや うしろを しっかり チェック！',
      high: 'SNSとうこう前の写りこみやこうかいはんい、プライバシーほごをかくにんしよう',
    },
  },
  'stage-10': {
    src: 'assets/scenes/stage10_scene.webp',
    alt: '教室で2台のタブレットのおすすめ画面を見くらべる小学生たち',
    caption: {
      low: '2人の「おすすめ」がちがうのは どうしてかな？ ひみつを さぐろう！',
      high: '人によってちがう「おすすめ」のしくみと、ひろく調べるくふうをまなぼう',
    },
  },
};

export const STEP_SCENE_ART: Record<string, SceneArtEntry> = {
  // Stage 01
  's1-1': STAGE_SCENE_ART['stage-01'],
  's1-2': {
    src: 'assets/scenes/step_s1_sad_friend.webp',
    alt: '発表にしっぱいして落ちこむ友だちと、やさしくきづかうクラスメイト',
    caption: {
      low: 'おちこんでいる ともだちに、どんな へんしんを する？',
      high: '落ちこんでいる友だちの気持ちによりそうへんしんを考えよう',
    },
  },
  's1-3': {
    src: 'assets/scenes/step_s1_sad_friend.webp',
    alt: '教室でスマホを見ながらこまった様子を見せる小学生たち',
    caption: {
      low: 'なかまはずれを みつけたとき、あなたに できる ことは？',
      high: 'グループチャットでのなかまはずれに対して取れる行動を考えよう',
    },
  },
  's1-4': STAGE_SCENE_ART['stage-01'],
  's1-5': {
    src: 'assets/scenes/step_s1_stranger.webp',
    alt: 'タブレットのあやしい通知におどろくつきと、落ち着いて声をかけるかい',
    caption: {
      low: 'しらない ひとから「あおうよ」と きたら どうする？',
      high: 'ネットで知り合った相手からのさそいには大人にそうだんして身を守ろう',
    },
  },

  // Stage 02
  's2-2': STAGE_SCENE_ART['stage-02'],
  's2-3': STAGE_SCENE_ART['stage-02'],
  's2-4': {
    src: 'assets/scenes/step_s2_friends_photo.webp',
    alt: '公園でとった写真をスマホで見ながら話し合う小学生たち',
    caption: {
      low: 'いちど ネットに だした しゃしんは どう なるかな？',
      high: '一度公開したじょうほうの広がり方と、とうこう前のかくにんの大切さを考えよう',
    },
  },
  's2-5': {
    src: 'assets/scenes/step_s2_friends_photo.webp',
    alt: '公園でとった写真をSNSにのせてよいか友だちにかくにんする男の子',
    caption: {
      low: 'ともだちが うつった しゃしん、のせる まえに きこう！',
      high: '友だちととった写真をとうこうする前に相手のきょかをかくにんしよう',
    },
  },

  // Stage 03
  's3-1': STAGE_SCENE_ART['stage-03'],
  's3-2': {
    src: 'assets/scenes/step_s3_phishing.webp',
    alt: 'タブレットのあやしいたから箱の通知をむしめがねで調べるかい・りく・つき',
    caption: {
      low: 'うますぎる はなしや あやしい メールを みぬこう！',
      high: 'さしだし人や文面のいわかんからふしんなメールのきけんどをみきわめよう',
    },
  },
  's3-3': {
    src: 'assets/scenes/step_s3_phishing.webp',
    alt: 'タブレットのアプリ画面をしんちょうに調べる小学生たち',
    caption: {
      low: 'アプリが もとめる けんげん、ほんとうに ひつようかな？',
      high: 'アプリのきのうとようきゅうされるけんげんが合っているかかくにんしよう',
    },
  },
  's3-4': STAGE_SCENE_ART['stage-03'],

  // Stage 04
  's4-1': STAGE_SCENE_ART['stage-04'],
  's4-2': STAGE_SCENE_ART['stage-04'],
  's4-3': STAGE_SCENE_ART['stage-04'],
  's4-4': {
    src: 'assets/scenes/step_s4_news_check.webp',
    alt: 'タブレットのおどろきのニュースを見て、本やしりょうでたしかめようとする小学生たち',
    caption: {
      low: 'しゃしん 1まい だけで ぜんぶが わかるかな？',
      high: '写真のとり方や切り取り方でいんしょうがかわることに注目しよう',
    },
  },
  's4-5': {
    src: 'assets/scenes/step_s4_news_check.webp',
    alt: 'ライオンがにげたというおどろきのニュースを広める前に立ち止まってかくにんする小学生たち',
    caption: {
      low: 'おどろく ニュース、ひろめる まえに ちょっと ストップ！',
      high: 'きんきゅうに見えるじょうほうほど、かくさんする前に公式発表でうらづけを取ろう',
    },
  },

  // Stage 05
  's5-1': STAGE_SCENE_ART['stage-05'],
  's5-2': STAGE_SCENE_ART['stage-05'],
  's5-3': STAGE_SCENE_ART['stage-05'],
  's5-4': {
    src: 'assets/scenes/step_s5_video_bgm.webp',
    alt: 'ヘッドホンをしてタブレットで動画に合うBGMそざいをえらぶ小学生たち',
    caption: {
      low: 'どうがに つける おんがくも、つかう ルールを たしかめよう！',
      high: '動画のBGMをえらぶときはりようじょうけんとけんりひょうきをかならずかくにんしよう',
    },
  },

  // Stage 06
  's6-1': STAGE_SCENE_ART['stage-06'],
  's6-2': {
    src: 'assets/scenes/step_s2_friends_photo.webp',
    alt: 'とった写真をSNSに公開してよいか友だちにかくにんする場面',
    caption: {
      low: '「とって いい」と「ネットに のせて いい」は おなじかな？',
      high: 'さつえいのきょかとSNS公開のきょかのちがいを考えよう',
    },
  },
  's6-3': {
    src: 'assets/scenes/step_s6_video_clip.webp',
    alt: '校庭で転んだ友だちを助ける場面の一部だけがカメラわくで切り取られているイラスト',
    caption: {
      low: 'みじかく きりぬいた どうが、ぜんたいを みると ちがうかも？',
      high: '一部分だけを切り取った動画では本来のじょうきょうがごかいされることがある',
    },
  },

  // Stage 07
  's7-1': STAGE_SCENE_ART['stage-07'],
  's7-2': {
    src: 'assets/scenes/step_s7_game_shop.webp',
    alt: 'リビングでゲームのアイテムこうにゅう画面を見て、そら・かい・つきがいっしょに考える場面',
    caption: {
      low: 'ゲームの おかいもの、タップ する まえに おうちのひとへ そうだん！',
      high: 'ゲーム内かきんは本当のお金がかかることをりかいし、かならずほごしゃにそうだんしよう',
    },
  },
  's7-3': {
    src: 'assets/scenes/step_s7_game_shop.webp',
    alt: 'きらきら光るゲームショップ画面の前で立ち止まって考える男の子',
    caption: {
      low: '「いまだけ！のこり1こ！」の こうこくに あせらないで！',
      high: '急がせるこうこくの仕組みを知り、落ち着いてひつようせいをはんだんしよう',
    },
  },
  's7-4': STAGE_SCENE_ART['stage-07'],

  // Stage 08
  's8-1': STAGE_SCENE_ART['stage-08'],
  's8-2': STAGE_SCENE_ART['stage-08'],
  's8-3': STAGE_SCENE_ART['stage-08'],
  's8-4': {
    src: 'assets/scenes/step_s8_ai_homework.webp',
    alt: 'つくえに向かってAIロボットと向き合いながら考える女の子',
    caption: {
      low: 'とても リアルな がぞう、ほんものか AIか みわける ヒントは？',
      high: 'AIが作ったリアルながぞうをみきわめるしてんとかくにんほうほうを知ろう',
    },
  },
  's8-5': {
    src: 'assets/scenes/step_s8_ai_homework.webp',
    alt: '夏休みのつくえで本とノートを広げ、自分の考えを書き進める女の子とAIロボット',
    caption: {
      low: 'かんそうぶんは じぶんの ことばで かくのが だいじ！',
      high: 'AIをヒントとして活かしつつ、自分の考えを自分の言葉でひょうげんしよう',
    },
  },

  // Stage 09
  's9-b': STAGE_SCENE_ART['stage-09'],
  's9-c': {
    src: 'assets/scenes/step_s9_ask_delete.webp',
    alt: '公園の帰り道で友だちにやさしく写真のさくじょをおねがいする女の子ときづく男の子',
    caption: {
      low: 'ともだちが のせてしまった しゃしん、どうやって つたえる？',
      high: '相手をせめずにりゆうをていねいにつたえ、こまったときは大人にそうだんしよう',
    },
  },

  // Stage 10
  's10-1': STAGE_SCENE_ART['stage-10'],
  's10-2': {
    src: 'assets/scenes/step_s10_bubble.webp',
    alt: 'ねこの動画のあわ（バブル）の中でタブレットを見る女の子と、外で本やちきゅうぎを見てひろく調べる友だち',
    caption: {
      low: 'おすすめの「あわ」の そとにも、いろいろな じょうほうが あるよ！',
      high: 'おすすめだけを見つづけると見方がせまくなるため、外の世界にも目を向けよう',
    },
  },
  's10-3': STAGE_SCENE_ART['stage-10'],
};

export function getStageSceneArt(stageId: string): SceneArtEntry | undefined {
  return STAGE_SCENE_ART[stageId];
}

export function getStepSceneArt(stageId: string, step: StageStep): SceneArtEntry | undefined {
  // Interactive photo discovery steps already display their own full 16:9 hotspot scene
  if (step.type === 'discovery' && step.subtype === 'photo') {
    return undefined;
  }
  if (step.sceneImage) {
    return { src: step.sceneImage, alt: '場面イラスト' };
  }
  return STEP_SCENE_ART[step.id] ?? STAGE_SCENE_ART[stageId];
}

export function getAllSceneImagePaths(): string[] {
  const unique = new Set<string>();
  Object.values(STAGE_SCENE_ART).forEach((entry) => unique.add(entry.src));
  Object.values(STEP_SCENE_ART).forEach((entry) => unique.add(entry.src));
  return Array.from(unique);
}

export function createSceneFigureElement(
  art: SceneArtEntry,
  opts: {
    grade: GradeLevel;
    variant: 'intro' | 'step' | 'knowledge';
    badgeText?: string;
    accentColor?: string;
    cast?: StudentId[];
  },
): HTMLElement {
  const figure = document.createElement('figure');
  figure.className = `scene-art-figure scene-art-${opts.variant}`;
  if (opts.accentColor) {
    figure.style.setProperty('--scene-accent', opts.accentColor);
  }

  const frame = document.createElement('div');
  frame.className = 'scene-art-frame';

  const img = document.createElement('img');
  img.className = 'scene-art-img';
  img.src = art.src;
  img.alt = art.alt;
  img.loading = 'eager';

  img.addEventListener('error', () => {
    figure.classList.add('is-hidden-fallback');
  });

  frame.appendChild(img);

  const hasNativeCast =
    art.hasNativeCast || /assets\/scenes\/.+\.(png|webp)$/.test(art.src);

  if (!hasNativeCast && opts.cast && opts.cast.length > 0) {
    const overlay = document.createElement('div');
    overlay.className = `scene-cast-overlay cast-count-${Math.min(opts.cast.length, 3)}`;
    opts.cast.slice(0, 3).forEach((id, idx) => {
      const student = STUDENT_PROFILES[id];
      const slot = document.createElement('div');
      slot.className = `scene-cast-member pos-${idx}`;
      const spImg = document.createElement('img');
      spImg.src = student.sprite;
      spImg.alt = student.alt;
      spImg.loading = 'eager';
      const tag = document.createElement('span');
      tag.className = 'scene-cast-tag';
      tag.style.background = student.color;
      tag.textContent = student.name;
      slot.appendChild(spImg);
      slot.appendChild(tag);
      overlay.appendChild(slot);
    });
    frame.appendChild(overlay);
  }

  if (opts.badgeText) {
    const badge = document.createElement('span');
    badge.className = 'scene-art-badge';
    badge.textContent = opts.badgeText;
    frame.appendChild(badge);
  }

  figure.appendChild(frame);

  if (art.caption && opts.variant !== 'knowledge') {
    const caption = document.createElement('figcaption');
    caption.className = 'scene-art-caption';
    caption.textContent = art.caption[opts.grade];
    figure.appendChild(caption);
  }

  return figure;
}

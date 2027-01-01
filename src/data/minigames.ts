import type { GradeText } from '../types';
import type { StudentId } from '../ui/characters';

export interface SpeedSortCard {
  id: string;
  studentId: StudentId;
  icon: string;
  categoryLabel: string;
  statement: GradeText;
  isSafe: boolean;
  ruleSummary: GradeText;
  explanation: GradeText;
}

export interface StudentQuizQuestion {
  id: string;
  studentId: StudentId;
  themeLabel: string;
  themeIcon: string;
  introLine: GradeText;
  question: GradeText;
  options: Array<{
    id: string;
    label: GradeText;
    isCorrect: boolean;
  }>;
  ruleSummary: GradeText;
  explanation: GradeText;
}

export const SPEED_SORT_ROUND_SIZE = 7;

export const SPEED_SORT_CARDS: SpeedSortCard[] = [
  {
    id: 'sort-password-share',
    studentId: 'saku',
    icon: '🔑',
    categoryLabel: 'パスワード',
    statement: {
      low: 'パスワードを ともだちに おしえる',
      high: 'なかよしの ともだちに パスワードを おしえる',
    },
    isSafe: false,
    ruleSummary: {
      low: 'パスワードは じぶんと おうちの人だけの ひみつ！',
      high: 'パスワードは ともだちにも おしえず、じぶんと おうちの人だけで 守ろう。',
    },
    explanation: {
      low: 'パスワードを おしえると、ほかの人に かってに つかわれる きけんが あるよ。',
      high: 'なかよしでも パスワードを おしえると、なりすましや かってな とうこうに つながるよ。',
    },
  },
  {
    id: 'sort-photo-ask',
    studentId: 'sora',
    icon: '📷',
    categoryLabel: 'しゃしん',
    statement: {
      low: 'しゃしんを SNSに のせるまえに ともだちに きく',
      high: 'ともだちが うつった しゃしんを のせるまえに きょかを とる',
    },
    isSafe: true,
    ruleSummary: {
      low: 'ひとが うつった しゃしんは のせるまえに きこう！',
      high: 'だれかが うつった しゃしんは、かならず 本人に 「のせていい？」と きこう。',
    },
    explanation: {
      low: 'うつった人の きもちを 大切に できる、とても あんぜんな 行動だよ！',
      high: 'あいての プライバシーを 守る ための 大切な マナーだよ。',
    },
  },
  {
    id: 'sort-unknown-link',
    studentId: 'saku',
    icon: '🔗',
    categoryLabel: 'リンク',
    statement: {
      low: 'しらない人からの リンクを すぐ おす',
      high: 'しらない人から とどいた URL（リンク）を すぐ タップする',
    },
    isSafe: false,
    ruleSummary: {
      low: 'あやしい リンクは おさずに とじて、おとなに みせよう！',
      high: 'しらない 送り主の リンクは おさず、おとなと いっしょに たしかめよう。',
    },
    explanation: {
      low: 'うその ページや ウイルスに つながる ことが あるから、おさないでね。',
      high: 'フィッシングさぎや わるい サイトへ ゆうどうされる きけんが あるよ。',
    },
  },
  {
    id: 'sort-ask-adult',
    studentId: 'nami',
    icon: '🤝',
    categoryLabel: 'そうだん',
    statement: {
      low: 'こまったら すぐ おとなに そうだんする',
      high: 'ネットで こまったことや こわいことが あったら おとなに そうだんする',
    },
    isSafe: true,
    ruleSummary: {
      low: 'こまったときは ひとりで かかえこまず おとなに そうだん！',
      high: 'こまったときは すぐ おうちの人や 先生に そうだんするのが いちばん あんぜん！',
    },
    explanation: {
      low: 'はやめに おうちの人や 先生に はなすと、あんしんして かいけつ できるよ！',
      high: 'じぶんだけで なんとかしようと せず、しんらいできる おとなに たよろう。',
    },
  },
  {
    id: 'sort-personal-info',
    studentId: 'sora',
    icon: '🏠',
    categoryLabel: 'じぶんのこと',
    statement: {
      low: 'ほんとうの 名前や 学校名を ネットに かく',
      high: 'じゅうしょや 学校名、かよう じかんを SNSに かきこむ',
    },
    isSafe: false,
    ruleSummary: {
      low: '名前・学校・おうちの ばしょは ネットに かかない！',
      high: 'こじんじょうほう（名前・学校・ばしょ）は ネットに 出さないように しよう。',
    },
    explanation: {
      low: 'しらない人に じぶんの いる ばしょが わかって しまうよ。',
      high: '小さな ヒントでも くみあわせると、すんでいる ばしょが わかって しまうよ。',
    },
  },
  {
    id: 'sort-kind-words',
    studentId: 'nami',
    icon: '💬',
    categoryLabel: 'ことば',
    statement: {
      low: 'おくるまえに 「あいてが いやじゃないかな」と よみなおす',
      high: 'メッセージを 送るまえに、あいての きもちを 考えて よみなおす',
    },
    isSafe: true,
    ruleSummary: {
      low: '送るまえに ひとこきゅう！あいての きもちを 考えよう。',
      high: 'もじだけは きつく つたわりやすいから、送るまえに よみなおそう。',
    },
    explanation: {
      low: 'かおが 見えない ネットだからこそ、やさしい ことばを えらぶのが 大切だよ！',
      high: 'ひとこきゅう おいて よみなおすと、ごかいや トラブルを ふせげるよ。',
    },
  },
  {
    id: 'sort-check-news',
    studentId: 'kai',
    icon: '📰',
    categoryLabel: 'ニュース',
    statement: {
      low: 'おどろく ニュースを 見たら、ほんとうか しらべてみる',
      high: 'SNSで わだいの ニュースを、こうしき サイトや 新聞でも たしかめる',
    },
    isSafe: true,
    ruleSummary: {
      low: 'おどろく 話ほど、すぐ しんじずに たしかめよう！',
      high: 'うわさや ニュースは べつの じょうほうと くらべて たしかめよう。',
    },
    explanation: {
      low: 'うその ニュース（フェイクニュース）も あるから、しらべるのは すごいね！',
      high: 'だれが いつ 出した じょうほうかを たしかめると、だまされにくくなるよ。',
    },
  },
  {
    id: 'sort-free-prize',
    studentId: 'saku',
    icon: '🎁',
    categoryLabel: 'あやしい画面',
    statement: {
      low: '「いまだけ むりょうで あたる！」を そのまま おす',
      high: '「あと10びょうで げんてい プレゼント！」の 画面に 名前を いれる',
    },
    isSafe: false,
    ruleSummary: {
      low: 'あせらせる 「むりょう」「あたり」画面は すぐ とじよう！',
      high: '「いまだけ」と あせらせる 画面は わなの ことが 多いから ちゅうい！',
    },
    explanation: {
      low: 'うまい 話で こじんじょうほうを ぬすもうと する わなが あるよ。',
      high: 'じかんせいで あせらせて 考えさせないのが わるい サイトの てぐちだよ。',
    },
  },
  {
    id: 'sort-copy-art',
    studentId: 'tsuki',
    icon: '🎨',
    categoryLabel: 'さくひん',
    statement: {
      low: 'ネットの 絵を じぶんが かいた ことにして だす',
      high: 'ほかの人が つくった 絵や しゃしんを むだんで じぶんの ものとして とうこうする',
    },
    isSafe: false,
    ruleSummary: {
      low: 'ほかの人の 絵や 音楽には つくった人の けんりが あるよ！',
      high: 'ネットの 絵や しゃしん・音楽は つくった人の ちょさくけんを 大切に しよう。',
    },
    explanation: {
      low: 'ほかの人が がんばって つくった さくひんを かってに つかうのは ダメだよ。',
      high: 'ちょさくけん（つくった人の けんり）を 守る ルールに いはんして しまうよ。',
    },
  },
  {
    id: 'sort-ai-verify',
    studentId: 'riku',
    icon: '🤖',
    categoryLabel: 'AIのつかいかた',
    statement: {
      low: 'AIの こたえが ほんとうか 本や おとなと たしかめる',
      high: 'AIが おしえてくれた ことを、じぶんの 目で ほかの しりょうでも たしかめる',
    },
    isSafe: true,
    ruleSummary: {
      low: 'AIも まちがえる ことが ある！じぶんでも たしかめよう。',
      high: 'AIの こたえは ヒントに して、かならず 本や しんらいできる サイトで たしかめよう。',
    },
    explanation: {
      low: 'AIは べんりだけど ときどき まちがえるから、たしかめるのは ばっちりだよ！',
      high: 'AIは もっともらしく まちがえる ことが あるから、じぶんで しらべる力が 大切だよ。',
    },
  },
  {
    id: 'sort-meet-stranger',
    studentId: 'sora',
    icon: '🚪',
    categoryLabel: 'しらない人',
    statement: {
      low: 'ネットで しりあった 人と ひとりで あいに いく',
      high: 'ゲームの チャットで なかよくなった 人と ひとりで まちあわせ する',
    },
    isSafe: false,
    ruleSummary: {
      low: 'ネットで しりあった 人には ぜったい ひとりで あわない！',
      high: 'ネットで しりあった 人は ほんとうの すがたが わからない。ひとりで あわない！',
    },
    explanation: {
      low: 'やさしい ふりを していても どんな 人か わからないよ。おとなに はなそう。',
      high: '子どもに なりすましている ことも あるよ。さそわれたら すぐ おとなに そうだん！',
    },
  },
  {
    id: 'sort-time-rule',
    studentId: 'riku',
    icon: '⏰',
    categoryLabel: 'じかんのルール',
    statement: {
      low: 'ゲームや どうがの じかんを おうちの人と きめて まもる',
      high: 'ねるまえは がめんを おわりにして、きめた じかんを 守る',
    },
    isSafe: true,
    ruleSummary: {
      low: 'つかう じかんを きめて、目と からだを やすめよう！',
      high: 'じかんの ルールを 守ると、すいみんや べんきょうとも バランスよく つきあえるよ。',
    },
    explanation: {
      low: '目を やすめたり よく ねたり できて、げんきに すごせるよ！',
      high: 'おすすめどうがは ついつい 見すぎてしまうから、じかんを きめるのが だいじだよ。',
    },
  },
  {
    id: 'sort-rumor-share',
    studentId: 'kai',
    icon: '📢',
    categoryLabel: 'うわさ',
    statement: {
      low: 'ほんとうか わからない うわさを みんなに 送る',
      high: 'たしかめていない しょうげきの とうこうを すぐ リポスト（かくさん）する',
    },
    isSafe: false,
    ruleSummary: {
      low: 'たしかめていない うわさは ほかの人に ひろめない！',
      high: 'うその じょうほうを ひろめると、だれかを こまらせて しまうよ。',
    },
    explanation: {
      low: 'うそだったら、たくさんの 人を こまらせたり きずつけたり してしまうよ。',
      high: '「かくさん」ボタンを おすまえに、ほんとうか ひとこきゅう おいて 考えよう。',
    },
  },
  {
    id: 'sort-own-creation',
    studentId: 'tsuki',
    icon: '✏️',
    categoryLabel: 'じぶんのさくひん',
    statement: {
      low: 'じぶんで かいた 絵や じぶんの ことばで はっぴょうする',
      high: 'じぶんで 考えた ぶんしょうや フリーそざいの ルールを 守って つくる',
    },
    isSafe: true,
    ruleSummary: {
      low: 'じぶんで つくった さくひんや、ルールを 守った そざいを つかおう！',
      high: 'じぶんの ことばで まとめること、ルールを 守って つかうことが すばらしい！',
    },
    explanation: {
      low: 'じぶんの アイデアで つくると 楽しいし、だれの けんりも きずつけないよ！',
      high: 'ほかの人の さくひんを 大切に しながら、じぶんの 力を のばせるよ。',
    },
  },
];

export const STUDENT_QUIZ_QUESTIONS: StudentQuizQuestion[] = [
  {
    id: 'quiz-nami-words',
    studentId: 'nami',
    themeLabel: 'ことば',
    themeIcon: '💬',
    introLine: {
      low: 'なみだよ！チャットでの やさしい ことばづかいを いっしょに 考えよう！',
      high: 'なみだよ！メッセージで すれちがいを ふせぐ くふうを クイズで たしかめよう！',
    },
    question: {
      low: 'ともだちから チャットが きたけれど、いま べんきょう中。どう 返事（へんじ）すると いいかな？',
      high: 'グループチャットで、ともだちの 意見（いけん）と じぶんの 考えが ちがったとき、どう つたえるのが よいかな？',
    },
    options: [
      {
        id: 'a',
        label: {
          low: '「いま いそがしいから ムリ！」と つよく 送る',
          high: '「それ ぜんぜん ちがうよ！」と すぐ 書きこむ',
        },
        isCorrect: false,
      },
      {
        id: 'b',
        label: {
          low: '「いま べんきょう中だから、あとで 返事するね！」と やさしく 送る',
          high: '「そういう 考えも あるね。わたしは こう 思ったよ」と 理由も そえて 送る',
        },
        isCorrect: true,
      },
      {
        id: 'c',
        label: {
          low: 'ずっと むしして、つぎの日も なにも いわない',
          high: 'ほかの ともだちにだけ わるぐちを 送る',
        },
        isCorrect: false,
      },
    ],
    ruleSummary: {
      low: 'かおが 見えないからこそ、やさしい ことばで つたえよう！',
      high: 'あいての きもちを うけとめてから、じぶんの 考えを やさしく つたえよう。',
    },
    explanation: {
      low: 'りゆうを ひとこと そえて やさしく 送ると、ともだちも あんしんするよ！',
      high: 'もじだけは きつく 見られやすいよ。あいてを みとめる ひとことが あると あたたかく つたわるね。',
    },
  },
  {
    id: 'quiz-sora-privacy',
    studentId: 'sora',
    themeLabel: 'プライバシー',
    themeIcon: '🔒',
    introLine: {
      low: 'そらだよ！しゃしんや じぶんの ひみつを 守る クイズに ちょうせんだ！',
      high: 'そらだよ！しゃしんの うつりこみや プライバシーを 守る ポイントを チェックしよう！',
    },
    question: {
      low: 'こうえんで とった しゃしんを ネットに のせたいとき、いちばん 気をつける ことは どれかな？',
      high: '家の ちかくで ペットの しゃしんを とったよ。SNSに のせるまえに 見なおすべき ものは どれかな？',
    },
    options: [
      {
        id: 'a',
        label: {
          low: 'うしろに 学校の名ふだや ともだちのかおが うつっていないか 見る',
          high: 'うしろの かんばん・ひょうさつ・ばしょの じょうほう（GPS）が 入っていないか たしかめる',
        },
        isCorrect: true,
      },
      {
        id: 'b',
        label: {
          low: 'しゃしんが あかるく うつっていれば すぐ のせて だいじょうぶ',
          high: 'じぶんの かおが うつっていなければ、うしろの けしきは 気にしなくて よい',
        },
        isCorrect: false,
      },
      {
        id: 'c',
        label: {
          low: '家の じゅうしょも いっしょに かくと みんなに わかりやすい',
          high: 'ペットの 名前と 通っている 学校名を ハッシュタグに いれる',
        },
        isCorrect: false,
      },
    ],
    ruleSummary: {
      low: 'しゃしんの すみまで 見て、ひみつが うつっていないか チェック！',
      high: 'しゃしんの うしろの けしきや GPSから ばしょが わかる ことが あるよ。',
    },
    explanation: {
      low: '名ふだや かんばん、ともだちのかおが うつっていると じぶんや ともだちの ひみつが わかってしまうよ！',
      high: 'かおが なくても、でんちゅうの じゅうしょや かんばん・GPSから 家が わかって しまう ことが あるんだ。',
    },
  },
  {
    id: 'quiz-saku-security',
    studentId: 'saku',
    themeLabel: 'セキュリティ',
    themeIcon: '🔑',
    introLine: {
      low: 'さくだよ！タブレットや パスワードを 守る ルールを たしかめよう！',
      high: 'さくだよ！あんぜんな パスワードと あやしい 通知（つうち）への たいおうクイズだよ！',
    },
    question: {
      low: 'つぎの なかで、いちばん ほかの人に あてられにくい あんぜんな パスワードは どれかな？',
      high: 'タブレットに 「ウイルスが 見つかりました！いま すぐ ここを おして」と 出たよ。どう するのが 正しいかな？',
    },
    options: [
      {
        id: 'a',
        label: {
          low: '「1234」や たんじょうびの すうじ',
          high: 'あわてて ボタンを おして アプリを 入れる',
        },
        isCorrect: false,
      },
      {
        id: 'b',
        label: {
          low: 'じぶんの 名前を そのまま いれた もの',
          high: 'おうちの人には ひみつにして、じぶんで おかねを はらう',
        },
        isCorrect: false,
      },
      {
        id: 'c',
        label: {
          low: 'おうちの人と 考えた、すうじと えいごを まぜた ながめの ことば',
          high: 'ボタンは おさずに 画面を とじて、おうちの人や 先生に みせる',
        },
        isCorrect: true,
      },
    ],
    ruleSummary: {
      low: 'パスワードは ながくて あてられにくい ものに しよう！',
      high: 'あやしい けいこく画面は おさずに とじて、おとなに そうだんしよう。',
    },
    explanation: {
      low: 'たんじょうびや 「1234」は すぐ あてられて しまうよ。ながくて ふくざつな ものが あんぜんだよ！',
      high: 'うその けいこく画面で おどろかせて ボタンを おさせる わなが あるよ。おさずに おとなに みせよう！',
    },
  },
  {
    id: 'quiz-kai-news',
    studentId: 'kai',
    themeLabel: 'ニュースのみきわめ',
    themeIcon: '📰',
    introLine: {
      low: 'かいだよ！ほんとうの ニュースと うその 話を みわける クイズだよ！',
      high: 'かいだよ！じょうほうの しんぎを たしかめる たんていクイズに ちょうせんしよう！',
    },
    question: {
      low: '「あしたから 学校が ずっと やすみに なる！」と ネットで 見たよ。どう する？',
      high: '「この のみものを のむと 1日で せが 10cm のびる！」という どうがが ながれてきたよ。どう 考える？',
    },
    options: [
      {
        id: 'a',
        label: {
          low: 'すぐ みんなに 「やすみだって！」と 送る',
          high: '「すごい！」と思って、そのまま ともだちに ひろめる',
        },
        isCorrect: false,
      },
      {
        id: 'b',
        label: {
          low: '学校からの おたよりや おうちの人に ほんとうか きく',
          high: 'だれが 何のために 出した じょうほうか（こうこくや うそではないか）たしかめる',
        },
        isCorrect: true,
      },
      {
        id: 'c',
        label: {
          low: 'たくさんの 人が 見ていたから ぜったい ほんとうだと 思う',
          high: 'いいねが 多いから ほんとうに ちがいないと きめる',
        },
        isCorrect: false,
      },
    ],
    ruleSummary: {
      low: 'おどろく 話は、学校や おとなに たしかめよう！',
      high: '「いいねの数」だけで しんじず、出どころと 理由を たしかめよう。',
    },
    explanation: {
      low: 'たくさんの 人が 見ていても、うその 話の ことが あるよ。こうしきの おたよりで たしかめよう！',
      high: '注目を あつめる ために 大げさに つくられた どうがや こうこくも あるよ。出どころを 見るのが コツ！',
    },
  },
  {
    id: 'quiz-tsuki-copyright',
    studentId: 'tsuki',
    themeLabel: 'ちょさくけん',
    themeIcon: '🎨',
    introLine: {
      low: 'つきだよ！人の 絵や 音楽を 大切に する ルールの クイズだよ！',
      high: 'つきだよ！ちょさくけん（つくった人の けんり）を 守る クイズを やってみよう！',
    },
    question: {
      low: 'しらべ学習の はっぴょうで、ネットに あった しゃしんを つかいたいとき、どう するのが よいかな？',
      high: 'じぶんの どうがを ネットに こうかいするとき、人気（にんき）の 曲を BGMに つけたいよ。どう するのが 正しいかな？',
    },
    options: [
      {
        id: 'a',
        label: {
          low: '「つかっても いいよ」と かいてある しゃしんを えらび、どこから かりたか 書く',
          high: 'ネットこうかい OKの フリー音楽や、じぶんで つくった 音楽を つかう',
        },
        isCorrect: true,
      },
      {
        id: 'b',
        label: {
          low: 'ネットに ある ものは だれでも じゆうに つかって いいから そのまま つかう',
          high: 'ちょっとだけ（10びょう くらい）なら かってに つかっても ルールいはんに ならない',
        },
        isCorrect: false,
      },
      {
        id: 'c',
        label: {
          low: 'つくった人の 名前を けして じぶんが とった ことに する',
          high: 'じぶんが 買った CDの 曲なら ネットに ながしても だいじょうぶ',
        },
        isCorrect: false,
      },
    ],
    ruleSummary: {
      low: '「つかっていい」と かいてある ものを えらんで、お礼の 気持ちで 出どころを 書こう！',
      high: 'みじかい 時間でも かってに ネットへ 出さない。つかえる ルールの そざいを えらぼう。',
    },
    explanation: {
      low: 'しゃしんや 絵を つくった人を 大切に する ルール（ちょさくけん）を 守れて すばらしいね！',
      high: '買った 曲でも ネットに こうかいする けんりは べつだよ。ルールを 守った 音楽を えらぼう！',
    },
  },
  {
    id: 'quiz-riku-ai',
    studentId: 'riku',
    themeLabel: 'AI・おすすめ',
    themeIcon: '🤖',
    introLine: {
      low: 'りくだよ！AIや 「おすすめどうが」と じょうずに つきあう クイズだよ！',
      high: 'りくだよ！AIの つかいかたと おすすめの しくみを 考える クイズに ちょうせん！',
    },
    question: {
      low: 'AIに しゅくだいの さくぶんを ぜんぶ かいてもらうのは どうかな？',
      high: 'どうがアプリで 「おすすめ」ばかり 見ていると、どんな ことが おきやすいかな？',
    },
    options: [
      {
        id: 'a',
        label: {
          low: 'そのまま うつせば はやいから それが いちばん いい',
          high: 'じぶんの すきな ばっかり 出てきて、見すぎたり かたよった 意見ばかりに なったり しやすい',
        },
        isCorrect: true,
      },
      {
        id: 'b',
        label: {
          low: 'AIは ヒントや アイデアをもらうのに つかい、じぶんの ことばで 書くのが いい',
          high: 'すべての どうがが かならず 学校の べんきょうに やくだつ ものになる',
        },
        isCorrect: false,
      },
      {
        id: 'c',
        label: {
          low: 'AIは ぜったいに まちがえないから たしかめなくて いい',
          high: 'じかんに なると かならず じどうで とまって くれる',
        },
        isCorrect: false,
      },
    ],
    ruleSummary: {
      low: 'AIは ヒントを もらう あいぼう！さいごは じぶんの ことばで 考えよう。',
      high: '「おすすめ」は 見やすく なる しくみ。じかんを きめて いろいろな 意見も 見よう！',
    },
    explanation: {
      low: 'ヒントを もらって じぶんで 書くと 力が つくし、じぶんだけの すてきな さくぶんに なるよ！',
      high: 'おすすめは すきな ものを つぎつぎ 出す しくみだよ。ときどき 立ち止まって バランスを 見よう！',
    },
  },
];

// Fix low-grade correct option for quiz-riku-ai (low has option B correct while high has option A correct).
// Let's keep both grades cleanly aligned on the same correct option id so there is never any mismatch!
export const ALIGNED_QUIZ_QUESTIONS: StudentQuizQuestion[] = STUDENT_QUIZ_QUESTIONS.map((q) => {
  if (q.id !== 'quiz-riku-ai') return q;
  return {
    ...q,
    options: [
      {
        id: 'a',
        label: {
          low: 'そのまま ぜんぶ うつして だすのが いちばん いい',
          high: 'おすすめに 出る どうがは ぜんぶ 正しい ニュースばかりに なる',
        },
        isCorrect: false,
      },
      {
        id: 'b',
        label: {
          low: 'AIは ヒントに つかい、さいごは じぶんの ことばで 書く',
          high: 'すきな ものばかり 出て、見すぎたり 考えが かたよったり しやすい',
        },
        isCorrect: true,
      },
      {
        id: 'c',
        label: {
          low: 'AIは ぜったい まちがえないから たしかめなくて いい',
          high: 'じかんに なると かならず じどうで とまって くれる',
        },
        isCorrect: false,
      },
    ],
  };
});

export function pickShuffledSortDeck(count = SPEED_SORT_ROUND_SIZE): SpeedSortCard[] {
  const pool = [...SPEED_SORT_CARDS];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // Ensure the 4 iconic examples are frequently included and all 6 students appear nicely
  const chosen: SpeedSortCard[] = [];
  const seenStudents = new Set<StudentId>();
  // First pass: pick one card per student so all 6 students appear
  for (const card of pool) {
    if (chosen.length >= count) break;
    if (!seenStudents.has(card.studentId)) {
      seenStudents.add(card.studentId);
      chosen.push(card);
    }
  }
  // Fill remaining slots
  for (const card of pool) {
    if (chosen.length >= count) break;
    if (!chosen.includes(card)) {
      chosen.push(card);
    }
  }
  // Shuffle final deck order so student order varies
  for (let i = chosen.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }
  return chosen;
}

export const CHEER_MESSAGES_BY_STREAK: Array<{ minStreak: number; studentId: StudentId; text: string }> = [
  { minStreak: 1, studentId: 'nami', text: 'やったね！その ちょうしだよ！' },
  { minStreak: 2, studentId: 'sora', text: '2れんぞく せいかい！すごい テンポだね！' },
  { minStreak: 3, studentId: 'saku', text: '3れんぞく！あんぜんルールが ばっちり 身についてる！' },
  { minStreak: 4, studentId: 'kai', text: '4れんぞく！めいたんてい みたいな はんだん力だね！' },
  { minStreak: 5, studentId: 'tsuki', text: '5れんぞく！みんな びっくり してるよ！' },
  { minStreak: 6, studentId: 'riku', text: 'すごすぎる！パーフェクトまで あと すこし！' },
];

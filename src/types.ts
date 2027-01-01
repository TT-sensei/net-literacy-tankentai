export type GradeLevel = 'low' | 'high';
export type SchoolYear = 1 | 2 | 3 | 4 | 5 | 6;
export type AppMode = 'mission' | 'lesson';
export type LessonFormat = '15min' | '45min';
export type Rating = 'excellent' | 'good' | 'think' | 'retry';
export type EvalPerspective = 'knowledge' | 'awareness' | 'judgment' | 'explanation';
export type SixPowerId = 'notice' | 'judge' | 'verify' | 'communicate' | 'protect' | 'utilize';

export interface PerspectiveScores {
  knowledge: number;   // 知識：基本的な仕組みや用語の理解 (0-100)
  awareness: number;   // 気付き：危険や問題の発見 (0-100)
  judgment: number;    // 判断：状況に応じた行動選択 (0-100)
  explanation: number; // 説明：判断の理由を説明する力 (0-100)
}

export interface YearProgressionInfo {
  year: SchoolYear;
  grade: GradeLevel;
  stageLabel: string;
  focusSummary: string;
}

export type InteractionType =
  | 'choice'
  | 'discovery'
  | 'classification'
  | 'investigation'
  | 'editing'
  | 'planning';

export interface GradeText {
  low: string;
  high: string;
}

export interface FourStageFeedback {
  rating: Rating;
  headline: GradeText;
  result: GradeText;      // 行動の結果
  impact: GradeText;      // 相手への影響
  reason: GradeText;      // なぜ問題なのか
  nextAction: GradeText;  // 次にできること
}

export interface ChoiceOption {
  id: string;
  label: GradeText;
  lowOnly?: boolean;
  highOnly?: boolean;
  chatReply?: string;
  reactionMessages?: Array<{ sender: string; avatar: string; text: string }>;
  feedback: FourStageFeedback;
}

export interface ChatMessage {
  sender: string;
  avatar: string;
  text: GradeText;
  isSelf?: boolean;
}

export interface ChoiceStep {
  id: string;
  type: 'choice';
  perspective?: EvalPerspective;
  sceneImage?: string;
  title: GradeText;
  prompt: GradeText;
  contextStyle?: 'chat' | 'message' | 'video' | 'game_shop' | 'general';
  chatTitle?: string;
  chatMessages?: ChatMessage[];
  visualCard?: {
    badge: string;
    title: string;
    body: GradeText;
    accent?: string;
  };
  options: ChoiceOption[];
  hints: [GradeText, GradeText, GradeText];
}

export interface PhotoHotspot {
  id: string;
  label: GradeText;
  /** Percentage coordinates (0-100) relative to the 16:9 photo container */
  x: number;
  y: number;
  w: number;
  h: number;
  risk: 'high' | 'medium';
  explanation: GradeText;
  overlayTag?: string;
}

export interface EmailItem {
  id: string;
  from: string;
  subject: string;
  body: string;
  suspiciousParts: Array<{
    id: string;
    text: string;
    reason: GradeText;
  }>;
  expectedLevel: 'danger' | 'caution' | 'safeish';
  explanation: GradeText;
}

export interface DiscoveryStep {
  id: string;
  type: 'discovery';
  perspective?: EvalPerspective;
  sceneImage?: string;
  title: GradeText;
  prompt: GradeText;
  subtype: 'photo' | 'email';
  photoScene?: 'stage2' | 'stage6' | 'stage9';
  hotspots?: PhotoHotspot[];
  emails?: EmailItem[];
  minFindLow?: number;
  minFindHigh?: number;
  summaryFeedback: FourStageFeedback;
  hints: [GradeText, GradeText, GradeText];
}

export interface ClassificationItem {
  id: string;
  label: GradeText;
  detail?: GradeText;
  acceptedCategories: string[];
  bestCategory: string;
  explanation: GradeText;
}

export interface ClassificationCategory {
  id: string;
  label: string;
  color: string;
  icon: string;
}

export interface ClassificationStep {
  id: string;
  type: 'classification';
  perspective?: EvalPerspective;
  sceneImage?: string;
  title: GradeText;
  prompt: GradeText;
  categories: ClassificationCategory[];
  items: ClassificationItem[];
  note?: GradeText;
  summaryFeedback: FourStageFeedback;
  hints: [GradeText, GradeText, GradeText];
}

export interface InvestigationSource {
  id: string;
  title: string;
  tag: string;
  content: GradeText;
  clues: Array<{
    label: string;
    value: GradeText;
  }>;
  isReliable?: boolean;
}

export interface InvestigationStep {
  id: string;
  type: 'investigation';
  perspective?: EvalPerspective;
  sceneImage?: string;
  title: GradeText;
  prompt: GradeText;
  sources: InvestigationSource[];
  question: GradeText;
  options: ChoiceOption[];
  hints: [GradeText, GradeText, GradeText];
}

export interface EditingPartOption {
  id: string;
  label: GradeText;
  previewText: string;
  feedback: FourStageFeedback;
}

export interface EditingStep {
  id: string;
  type: 'editing';
  perspective?: EvalPerspective;
  sceneImage?: string;
  title: GradeText;
  prompt: GradeText;
  originalLabel: string;
  originalText: string;
  contextHint: GradeText;
  options: EditingPartOption[];
  hints: [GradeText, GradeText, GradeText];
}

export interface ScheduleActivity {
  id: string;
  label: string;
  icon: string;
  color: string;
  category: 'study' | 'media' | 'rest' | 'life';
}

export interface ScheduleSlot {
  id: string;
  time: string;
  fixedActivity?: string;
  fixedIcon?: string;
}

export interface PlanningStep {
  id: string;
  type: 'planning';
  perspective?: EvalPerspective;
  sceneImage?: string;
  title: GradeText;
  prompt: GradeText;
  slots: ScheduleSlot[];
  activities: ScheduleActivity[];
  evaluate: (assignments: Record<string, string>) => FourStageFeedback;
  hints: [GradeText, GradeText, GradeText];
}

export type StageStep =
  | ChoiceStep
  | DiscoveryStep
  | ClassificationStep
  | InvestigationStep
  | EditingStep
  | PlanningStep;

export interface QuizQuestion {
  id: string;
  question: GradeText;
  options: Array<{
    id: string;
    label: GradeText;
    isCorrect: boolean;
    lowOnly?: boolean;
    highOnly?: boolean;
  }>;
  hints: [GradeText, GradeText, GradeText];
  explanation: GradeText;
}

export interface ReflectionConfig {
  prompts: GradeText[];
  lowChoices: string[];
  highPlaceholder: string;
  closingMessage: GradeText;
}

export interface StageDefinition {
  id: string;
  number: number;
  category: string;
  title: string;
  powerBadge: string;
  icon: string;
  accentColor: string;
  sceneImage?: string;
  stickerName: string;
  stickerIcon: string;
  objective: GradeText;
  introStory: GradeText;
  steps: StageStep[];
  knowledgePoints: GradeText[];
  quiz: QuizQuestion[];
  reflection: ReflectionConfig;
  discussionPrompts: string[];
  teacherNotes: string[];
}

export interface StageProgress {
  cleared: boolean;
  attempts: number;
  bestQuizScore: number;
  quizTotal: number;
  perspectives: PerspectiveScores;
  reflectionDone: boolean;
  reflectionText: string;
  lastPlayedAt: string;
}

export interface MinigameProgress {
  sortPlays: number;
  sortBestCorrect: number;
  sortBestStreak: number;
  quizPlays: number;
  quizBestCorrect: number;
  learnedRules: string[];
}

export interface LearningRecord {
  schemaVersion: number;
  grade: GradeLevel;
  schoolYear: SchoolYear;
  mode: AppMode;
  lessonFormat: LessonFormat;
  stages: Record<string, StageProgress>;
  minigames?: MinigameProgress;
}

export interface GameStateSnapshot {
  screen: 'title' | 'hub' | 'stage' | 'records' | 'minigame';
  mode: AppMode;
  lessonFormat: LessonFormat;
  grade: GradeLevel;
  schoolYear: SchoolYear;
  activeStageId: string | null;
  phase: string;
  clearedCount: number;
  totalStages: number;
  score: number;
  lives: number;
  perspectives: PerspectiveScores;
  player: {
    rank: string;
    stickers: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  openStage(stageNumber: number): void;
  openRecords(): void;
  openMinigames(mode?: 'menu' | 'sort' | 'quiz'): void;
  setMode(mode: AppMode): void;
  setLessonFormat(format: LessonFormat): void;
  setGrade(grade: GradeLevel): void;
  setSchoolYear(year: SchoolYear): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}

export type SkillAxis = 'aim' | 'rhythm' | 'logic' | 'reflex' | 'agility';

export type DifficultyId = 'chill' | 'standard' | 'hyper' | 'adaptive' | 'progressive';

export type ThemeMode = 'day' | 'night';

export type GameCategory = 'academy' | 'dexterity2d' | 'action3d' | 'circuit' | 'boardparty';

export type HubTabId = 'academy' | 'neurolab' | 'boardparty' | 'dexterity2d' | 'action3d' | 'all';

export type AcademySubFilter = 'all' | 'neuro' | 'music' | 'iq' | 'strategy';

export type InstrumentTimbre =
  | 'piano'
  | 'organ'
  | 'soft'
  | 'bell'
  | 'guitar'
  | 'bass'
  | 'ukulele'
  | 'marimba'
  | 'flute';

export type DrumPieceId =
  | 'kick'
  | 'snare'
  | 'hihat_closed'
  | 'hihat_open'
  | 'tom_high'
  | 'tom_low'
  | 'crash'
  | 'ride';

export type GameModeId =
  | 'aim3d'
  | 'runner3d'
  | 'cube3d'
  | 'parkour3d'
  | 'flight3d'
  | 'rhythm2d'
  | 'bullet2d'
  | 'puzzle2d'
  | 'twinstick2d'
  | 'parry2d'
  | 'tetris2d'
  | 'memory2d'
  | 'snake2d'
  | 'sniper2d'
  | 'track2d'
  | 'schulte2d'
  | 'nback2d'
  | 'pulse2d'
  | 'osu2d'
  // Academias Guiadas (16)
  | 'chess2d'
  | 'checkers2d'
  | 'poker2d'
  | 'rubik3d'
  | 'piano2d'
  | 'drums2d'
  | 'strings2d'
  | 'band2d'
  | 'raven2d'
  | 'sudoku2d'
  | 'hanoi2d'
  | 'spatial3d'
  | 'nonogram2d'
  | 'logicseq2d'
  | 'memorypath2d'
  | 'wordbomb2d'
  // Mesa y Fiesta (11): vs bots o Pass & Play
  | 'uno2d'
  | 'jenga3d'
  | 'sapo3d'
  | 'cacho2d'
  | 'tutifruti2d'
  | 'battleship2d'
  | 'connect4_2d'
  | 'domino2d'
  | 'impostor2d'
  | 'charades2d'
  | 'partycards2d'
  // NeuroLab (7 disciplinas científicas NeuroNation++)
  | 'mackworth2d'
  | 'chainmath2d'
  | 'colorcraze2d'
  | 'mot2d'
  | 'pathfinder2d'
  | 'symbolspeed2d'
  | 'verbal2d'
  // Circuitos
  | 'gauntlet'
  | 'ranked';

export type StandaloneGameId = Exclude<GameModeId, 'gauntlet' | 'ranked'>;

export interface ControlHint {
  keys: string[];
  touch: string;
  action: string;
  tone?: 'default' | 'primary' | 'danger';
}

export interface GuideExampleFrame {
  svg: string;
  caption: string;
}

export interface GuideExampleSpec {
  frames: GuideExampleFrame[];
}

export interface GameGuideSpec {
  objective: string;
  howToPlay: string[];
  sectionTutorials?: { name: string; tip: string }[];
  controls: ControlHint[];
  example: GuideExampleSpec;
  practice: string;
  challenge: string;
}

export interface GameDescriptor {
  id: GameModeId;
  title: string;
  subtitle: string;
  dimension: '3D' | '2D' | '2D + 3D';
  category: GameCategory;
  axis: SkillAxis | 'all';
  accent: string;
  accentSoft: string;
  controlsPC: string;
  controlsTouch: string;
  description: string;
  keywords?: string[];
  supportsInfinite?: boolean;
  academyGroup?: Exclude<AcademySubFilter, 'all'>;
  /** 'boardparty' lo muestra en la pestaña Mesa y Fiesta sin cambiar su categoría. */
  tags?: string[];
  guide: GameGuideSpec;
}

export interface RunMetrics {
  modeId: GameModeId;
  difficulty: DifficultyId;
  peakIntensity: number;
  infiniteMode?: boolean;
  score: number;
  maxCombo: number;
  accuracy?: number; // 0..100
  avgReactionMs?: number;
  hits?: number;
  misses?: number;
  grazes?: number;
  puzzlesSolved?: number;
  wavesCleared?: number;
  /** Puzzles por movimientos (Hanói): el resumen muestra MOVIMIENTOS en vez de COMBO MÁX. */
  moves?: number;
  optimalMoves?: number;
  /** Partida en grupo (Pass & Play): suma XP ligera y no toca radar, récords ni racha. */
  partySession?: boolean;
  durationSec: number;
  survived: boolean;
  axisPerformances: Partial<Record<SkillAxis, number>>;
}

export interface RunRecord {
  id: string;
  modeId: GameModeId;
  difficulty: DifficultyId;
  infiniteMode?: boolean;
  score: number;
  rank: string;
  timestamp: number;
  durationSec: number;
}

export interface UserSettings {
  volume: number; // 0..1
  muted: boolean;
  aimSensitivity: number; // 0.3..2.5
  touchControls: 'auto' | 'always' | 'off';
  screenShake: boolean;
  reduceMotion?: boolean;
  difficulty: DifficultyId;
  infiniteModeDefault?: boolean;
  theme: ThemeMode;
  hubTab?: HubTabId;
  academySubFilter?: AcademySubFilter;
  skipGuideFor?: Partial<Record<GameModeId, boolean>>;
}

/** Lógica pura de la pestaña Mesa y Fiesta (se prueba sin DOM). */
export function isBoardPartyGame(desc: Pick<GameDescriptor, 'tags'>): boolean {
  return Boolean(desc.tags?.includes('boardparty'));
}

export type NeuroPillar = 'memory' | 'attention' | 'speed' | 'reasoning';

export type NeuroPillarScores = Record<NeuroPillar, number>;

export interface NeuroHistoryEntry {
  day: string;
  neuroScore: number;
  pillars: NeuroPillarScores;
  avgReactionMs: number;
  p90ReactionMs: number;
  sessions: number;
}

export interface NeuroDailyStep {
  modeId: StandaloneGameId;
  pillar: NeuroPillar;
  completed: boolean;
  score?: number;
  reactionMs?: number;
}

export interface NeuroDailyPlan {
  day: string;
  steps: NeuroDailyStep[];
  activePauseDone: boolean;
}

export interface NeuroCourseProgress {
  startedAt: number;
  completedDays: number[];
  currentLevel: number;
}

export interface NeuroProfile {
  pillars: NeuroPillarScores;
  neuroScore: number;
  baselineCompleted: boolean;
  history: NeuroHistoryEntry[];
  dailyPlan: NeuroDailyPlan;
  courses: Record<string, NeuroCourseProgress>;
  microLevelByMode: Record<string, number>;
  reactionHistoryMs?: number[];
}

export interface PlayerProfile {
  xp: number;
  level: number;
  ratings: Record<SkillAxis, number>; // 0..1000
  bestScores: Record<GameModeId, number>;
  bestInfiniteScores: Record<GameModeId, number>;
  playCounts: Record<GameModeId, number>;
  history: RunRecord[];
  dailyStreak: number;
  lastPlayedDay: string;
  dailyCompletedIds: StandaloneGameId[];
  settings: UserSettings;
  neuro?: NeuroProfile;
  updatedAt: number;
}

export interface GameContext {
  container: HTMLElement;
  isTouch: boolean;
  practiceMode?: boolean;
  infiniteMode?: boolean;
  settings: UserSettings;
  difficulty: DifficultyId;
  getIntensity: () => number;
  setHud: (hud: Partial<HudState>) => void;
  setControls?: (controls: ControlHint[]) => void;
  onOpenGuide?: () => void;
  damage: (amount?: number) => number;
  heal: (amount?: number) => void;
  addScore: (points: number, comboIncrement?: number) => void;
  breakCombo: () => void;
  finish: (metrics: Omit<RunMetrics, 'modeId' | 'durationSec' | 'difficulty' | 'peakIntensity'>) => void;
  toast: (text: string, tone?: 'good' | 'warn' | 'bad' | 'accent') => void;
}

export interface HudState {
  score: number;
  combo: number;
  shields: number;
  maxShields: number;
  timeLeftSec: number | null;
  phaseLabel: string;
  dimension: '2D' | '3D';
  accent: string;
  subStat: string;
  intensity: number;
}

export interface MiniGame {
  readonly id: StandaloneGameId;
  mount(ctx: GameContext): void;
  update(dt: number, elapsed: number): void;
  onResize(): void;
  setPaused(paused: boolean): void;
  getMetrics(): Omit<RunMetrics, 'modeId' | 'durationSec' | 'difficulty' | 'peakIntensity'>;
  destroy(): void;
}

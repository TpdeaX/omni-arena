import { axisTrainLine, GAME_CATALOG } from '../catalog';
import { synthAudio } from '../audio/SynthAudio';
import { GameContext, MiniGame, RunMetrics, SkillAxis, StandaloneGameId } from '../types';
import { renderControlHintRow } from '../ui/GuideOverlay';
import { Aim3DGame } from './Aim3DGame';
import { BandEnsembleGame } from './BandEnsembleGame';
import { BlitzStacker2DGame } from './BlitzStacker2DGame';
import { BulletHell2DGame } from './BulletHell2DGame';
import { CheckersAcademyGame } from './CheckersAcademyGame';
import { ChessAcademyGame } from './ChessAcademyGame';
import { buildCircuitOrder, FIXED_CIRCUIT_ORDER } from './circuitOrder';
import { DrumsAcademyGame } from './DrumsAcademyGame';
import { DualNBack2DGame } from './DualNBack2DGame';
import { FlashParry2DGame } from './FlashParry2DGame';
import { FlightPortals3DGame } from './FlightPortals3DGame';
import { HanoiLogic2DGame } from './HanoiLogic2DGame';
import { LaserTrack2DGame } from './LaserTrack2DGame';
import { LogicSeq2DGame } from './LogicSeq2DGame';
import { MemoryGrid2DGame } from './MemoryGrid2DGame';
import { MemoryPath2DGame } from './MemoryPath2DGame';
import { NeonSnake2DGame } from './NeonSnake2DGame';
import { NonogramLogic2DGame } from './NonogramLogic2DGame';
import { OrbitBreaker3DGame } from './OrbitBreaker3DGame';
import { PianoEar2DGame } from './PianoEar2DGame';
import { PokerAcademyGame } from './PokerAcademyGame';
import { PrecisionTarget2DGame } from './PrecisionTarget2DGame';
import { PuzzleMatrix2DGame } from './PuzzleMatrix2DGame';
import { RavenMatrix2DGame } from './RavenMatrix2DGame';
import { Rhythm2DGame } from './Rhythm2DGame';
import { RubikCube3DGame } from './RubikCube3DGame';
import { Runner3DGame } from './Runner3DGame';
import { SchulteGrid2DGame } from './SchulteGrid2DGame';
import { SkyVault3DGame } from './SkyVault3DGame';
import { SonicRing2DGame } from './SonicRing2DGame';
import { SpatialRotation3DGame } from './SpatialRotation3DGame';
import { StringsAcademyGame } from './StringsAcademyGame';
import { SudokuGuide2DGame } from './SudokuGuide2DGame';
import { TwinStick2DGame } from './TwinStick2DGame';
import { MackworthClock2DGame } from './MackworthClock2DGame';
import { ChainMath2DGame } from './ChainMath2DGame';
import { ColorCraze2DGame } from './ColorCraze2DGame';
import { MultipleObjectTrack2DGame } from './MultipleObjectTrack2DGame';
import { Pathfinder2DGame } from './Pathfinder2DGame';
import { SymbolSpeed2DGame } from './SymbolSpeed2DGame';
import { VerbalFluency2DGame } from './VerbalFluency2DGame';
import { WordBomb2DGame } from './WordBomb2DGame';
import { Osu2DGame } from './Osu2DGame';
import { Battleship2DGame } from './Battleship2DGame';
import { CachoPeruano2DGame } from './CachoPeruano2DGame';
import { CharadesParty2DGame } from './CharadesParty2DGame';
import { Connect42DGame } from './Connect42DGame';
import { Domino2DGame } from './Domino2DGame';
import { ImpostorParty2DGame } from './ImpostorParty2DGame';
import { Jenga3DGame } from './Jenga3DGame';
import { PartyPrompts2DGame } from './PartyPrompts2DGame';
import { SapoPeruano3DGame } from './SapoPeruano3DGame';
import { TutiFruti2DGame } from './TutiFruti2DGame';
import { UnoParty2DGame } from './UnoParty2DGame';

export function createMiniGame(id: StandaloneGameId, isSlice: boolean): MiniGame {
  switch (id) {
    case 'aim3d':
      return new Aim3DGame(isSlice);
    case 'runner3d':
      return new Runner3DGame(isSlice);
    case 'cube3d':
      return new OrbitBreaker3DGame(isSlice);
    case 'parkour3d':
      return new SkyVault3DGame(isSlice);
    case 'flight3d':
      return new FlightPortals3DGame(isSlice);
    case 'rhythm2d':
      return new Rhythm2DGame(isSlice);
    case 'pulse2d':
      return new SonicRing2DGame(isSlice);
    case 'parry2d':
      return new FlashParry2DGame(isSlice);
    case 'bullet2d':
      return new BulletHell2DGame(isSlice);
    case 'puzzle2d':
      return new PuzzleMatrix2DGame(isSlice);
    case 'schulte2d':
      return new SchulteGrid2DGame(isSlice);
    case 'nback2d':
      return new DualNBack2DGame(isSlice);
    case 'tetris2d':
      return new BlitzStacker2DGame(isSlice);
    case 'twinstick2d':
      return new TwinStick2DGame(isSlice);
    case 'track2d':
      return new LaserTrack2DGame(isSlice);
    case 'memory2d':
      return new MemoryGrid2DGame(isSlice);
    case 'snake2d':
      return new NeonSnake2DGame(isSlice);
    case 'sniper2d':
      return new PrecisionTarget2DGame(isSlice);
    case 'osu2d':
      return new Osu2DGame(isSlice);
    // 15 Academias Guiadas
    case 'chess2d':
      return new ChessAcademyGame(isSlice);
    case 'checkers2d':
      return new CheckersAcademyGame(isSlice);
    case 'poker2d':
      return new PokerAcademyGame(isSlice);
    case 'rubik3d':
      return new RubikCube3DGame(isSlice);
    case 'piano2d':
      return new PianoEar2DGame(isSlice);
    case 'drums2d':
      return new DrumsAcademyGame(isSlice);
    case 'strings2d':
      return new StringsAcademyGame(isSlice);
    case 'band2d':
      return new BandEnsembleGame(isSlice);
    case 'raven2d':
      return new RavenMatrix2DGame(isSlice);
    case 'sudoku2d':
      return new SudokuGuide2DGame(isSlice);
    case 'hanoi2d':
      return new HanoiLogic2DGame(isSlice);
    case 'spatial3d':
      return new SpatialRotation3DGame(isSlice);
    case 'nonogram2d':
      return new NonogramLogic2DGame(isSlice);
    case 'logicseq2d':
      return new LogicSeq2DGame(isSlice);
    case 'memorypath2d':
      return new MemoryPath2DGame(isSlice);
    case 'wordbomb2d':
      return new WordBomb2DGame(isSlice);
    // 7 Disciplinas NeuroLab (NeuroNation++)
    case 'mackworth2d':
      return new MackworthClock2DGame(isSlice);
    case 'chainmath2d':
      return new ChainMath2DGame(isSlice);
    case 'colorcraze2d':
      return new ColorCraze2DGame(isSlice);
    case 'mot2d':
      return new MultipleObjectTrack2DGame(isSlice);
    case 'pathfinder2d':
      return new Pathfinder2DGame(isSlice);
    case 'symbolspeed2d':
      return new SymbolSpeed2DGame(isSlice);
    case 'verbal2d':
      return new VerbalFluency2DGame(isSlice);
    // 11 juegos de Mesa y Fiesta (siempre partida completa, nunca tramo de circuito)
    case 'uno2d':
      return new UnoParty2DGame();
    case 'jenga3d':
      return new Jenga3DGame();
    case 'sapo3d':
      return new SapoPeruano3DGame();
    case 'cacho2d':
      return new CachoPeruano2DGame();
    case 'tutifruti2d':
      return new TutiFruti2DGame();
    case 'battleship2d':
      return new Battleship2DGame();
    case 'connect4_2d':
      return new Connect42DGame();
    case 'domino2d':
      return new Domino2DGame();
    case 'impostor2d':
      return new ImpostorParty2DGame();
    case 'charades2d':
      return new CharadesParty2DGame();
    case 'partycards2d':
      return new PartyPrompts2DGame();
  }
}

const TRANSITION_WAIT_SEC = 8;

export class GauntletOrchestrator {
  private ctx!: GameContext;
  private isRanked: boolean;
  private readonly sliceDuration = 15;
  // Ranked keeps the fixed order (comparable calibrations); the free circuit shuffles per run.
  private readonly order: StandaloneGameId[];

  private activeGame: MiniGame | null = null;
  private shiftBannerEl: HTMLDivElement | null = null;
  private countdownTextEl: HTMLSpanElement | null = null;
  private countdownRingEl: SVGCircleElement | null = null;

  private phaseIndex = 0;
  private phaseElapsed = 0;
  private shiftCooldown = 0;
  // First cycle: the banner waits for "Listo" (no countdown) so the player can read it.
  private waitForReady = false;
  private totalElapsed = 0;
  private paused = false;
  private destroyed = false;

  private axisBuckets: Partial<Record<SkillAxis, number[]>> = {};
  private totalHits = 0;
  private totalMisses = 0;
  private totalGrazes = 0;
  private totalPuzzles = 0;
  private bestCombo = 0;
  private totalScore = 0;

  constructor(isRanked: boolean) {
    this.isRanked = isRanked;
    this.order = isRanked ? FIXED_CIRCUIT_ORDER : buildCircuitOrder();
  }

  public mount(ctx: GameContext): void {
    this.ctx = ctx;

    this.shiftBannerEl = document.createElement('div');
    this.shiftBannerEl.className = 'oa-shift-banner is-hidden';
    this.shiftBannerEl.addEventListener('click', () => {
      if (this.shiftCooldown > 0 && !this.paused && !this.destroyed) {
        this.dismissShiftBanner();
      }
    });
    this.ctx.container.appendChild(this.shiftBannerEl);

    window.addEventListener('keydown', this.onKeyDown);
    this.launchPhase(0);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.paused || this.destroyed || this.shiftCooldown <= 0) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      this.dismissShiftBanner();
    }
  };

  private dismissShiftBanner(): void {
    this.shiftCooldown = 0;
    this.shiftBannerEl?.classList.add('is-hidden');
    if (!this.paused) {
      this.activeGame?.setPaused(false);
    }
  }

  private launchPhase(idx: number): void {
    if (this.activeGame) {
      this.collectMetrics(this.activeGame.getMetrics());
      this.activeGame.destroy();
      this.activeGame = null;
    }

    const modeId = this.order[idx % this.order.length];
    const desc = GAME_CATALOG[modeId];

    this.shiftCooldown = TRANSITION_WAIT_SEC;
    this.waitForReady = idx < this.order.length;
    synthAudio.shiftTransition();
    this.ctx.setControls?.(desc.guide.controls);

    if (this.shiftBannerEl) {
      this.shiftBannerEl.style.setProperty('--shift-accent', desc.accent);
      const topControls = desc.guide.controls
        .slice(0, 3)
        .map((c) => renderControlHintRow(c, this.ctx.isTouch))
        .join('');
      const reduceMotion = Boolean(this.ctx.settings.reduceMotion);
      const ringSvg = reduceMotion || this.waitForReady
        ? ''
        : `<svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="18" cy="18" r="15" fill="none" stroke="var(--border-strong)" stroke-width="3"/>
            <circle id="oa-shift-ring" cx="18" cy="18" r="15" fill="none" stroke="${desc.accent}" stroke-width="3" stroke-dasharray="94.2" stroke-dashoffset="0" transform="rotate(-90 18 18)"/>
          </svg>`;

      this.shiftBannerEl.innerHTML = `
        <div class="oa-shift-dim">${desc.dimension}</div>
        <div class="oa-shift-title">${desc.title}</div>
        <p class="oa-shift-goal">${desc.guide.objective}</p>
        <span class="oa-train-line">${axisTrainLine(desc.axis)}</span>
        <div class="oa-guide-hints">${topControls}</div>
        <div class="oa-shift-actions">
          <button type="button" class="oa-btn oa-btn-primary oa-shift-ready-btn" id="oa-shift-ready">
            ${this.ctx.isTouch ? 'Listo (Tocar)' : 'Listo (Espacio)'}
          </button>
          ${ringSvg}
          <span class="oa-shift-countdown" id="oa-shift-cd">${
            this.waitForReady
              ? `${this.ctx.isTouch ? 'Toca' : 'Pulsa'} Listo cuando estés`
              : `${TRANSITION_WAIT_SEC}s`
          }</span>
        </div>
      `;
      this.shiftBannerEl.classList.remove('is-hidden');
      this.countdownTextEl = this.shiftBannerEl.querySelector('#oa-shift-cd');
      this.countdownRingEl = this.shiftBannerEl.querySelector('#oa-shift-ring');
      this.shiftBannerEl.querySelector('#oa-shift-ready')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!this.paused && !this.destroyed) {
          synthAudio.uiClick();
          this.dismissShiftBanner();
        }
      });
    }

    const sliceCtx: GameContext = {
      ...this.ctx,
      addScore: (pts, comboInc) => {
        this.totalScore += pts;
        this.ctx.addScore(pts, comboInc);
      },
      finish: (metrics) => {
        if (!metrics.survived) {
          this.collectMetrics(metrics);
          this.ctx.finish(this.buildFinalMetrics(false));
        }
      },
    };

    const game = createMiniGame(modeId, true);
    this.activeGame = game;
    game.mount(sliceCtx);
    game.setPaused(true);

    if (this.shiftBannerEl) {
      this.ctx.container.appendChild(this.shiftBannerEl);
    }

    const cycle = Math.floor(idx / this.order.length) + 1;
    const prefix = this.isRanked ? `FASE ${idx + 1}/${this.order.length}` : `CICLO ${cycle}`;
    this.ctx.setHud({
      phaseLabel: `${prefix} · ${desc.title}`,
      dimension: desc.dimension as '2D' | '3D',
      accent: desc.accent,
      timeLeftSec: this.isRanked
        ? Math.max(0, this.order.length * this.sliceDuration - this.totalElapsed)
        : this.sliceDuration,
    });
  }

  private collectMetrics(
    m: Omit<RunMetrics, 'modeId' | 'durationSec' | 'difficulty' | 'peakIntensity'>
  ): void {
    this.bestCombo = Math.max(this.bestCombo, m.maxCombo);
    this.totalHits += m.hits ?? 0;
    this.totalMisses += m.misses ?? 0;
    this.totalGrazes += m.grazes ?? 0;
    this.totalPuzzles += m.puzzlesSolved ?? 0;
    for (const [k, val] of Object.entries(m.axisPerformances)) {
      const axis = k as SkillAxis;
      if (typeof val === 'number') {
        if (!this.axisBuckets[axis]) this.axisBuckets[axis] = [];
        this.axisBuckets[axis]!.push(val);
      }
    }
  }

  private buildFinalMetrics(
    survived: boolean
  ): Omit<RunMetrics, 'modeId' | 'durationSec' | 'difficulty' | 'peakIntensity'> {
    if (this.activeGame) {
      this.collectMetrics(this.activeGame.getMetrics());
    }
    const axisPerformances: Partial<Record<SkillAxis, number>> = {};
    for (const [k, arr] of Object.entries(this.axisBuckets)) {
      const axis = k as SkillAxis;
      if (arr && arr.length > 0) {
        axisPerformances[axis] = Math.round(arr.reduce((a, b) => a + b, 0) / arr.length);
      }
    }
    const totalAttempts = this.totalHits + this.totalMisses;
    const accuracy = totalAttempts > 0 ? (this.totalHits / totalAttempts) * 100 : undefined;

    return {
      score: this.totalScore,
      maxCombo: this.bestCombo,
      accuracy,
      hits: this.totalHits,
      misses: this.totalMisses,
      grazes: this.totalGrazes,
      puzzlesSolved: this.totalPuzzles,
      wavesCleared: this.phaseIndex + 1,
      survived,
      axisPerformances,
    };
  }

  public update(dt: number): void {
    if (this.paused || this.destroyed) return;

    if (this.shiftCooldown > 0) {
      if (this.waitForReady) return;
      this.shiftCooldown = Math.max(0, this.shiftCooldown - dt);
      if (this.countdownTextEl) {
        this.countdownTextEl.textContent = `${Math.ceil(this.shiftCooldown)}s`;
      }
      if (this.countdownRingEl) {
        const ratio = 1 - this.shiftCooldown / TRANSITION_WAIT_SEC;
        this.countdownRingEl.setAttribute('stroke-dashoffset', (94.2 * ratio).toFixed(1));
      }
      if (this.shiftCooldown <= 0) {
        this.dismissShiftBanner();
      }
      return;
    }

    this.phaseElapsed += dt;
    this.totalElapsed += dt;

    if (this.isRanked) {
      const totalGoal = this.order.length * this.sliceDuration;
      this.ctx.setHud({ timeLeftSec: Math.max(0, totalGoal - this.totalElapsed) });
      if (this.totalElapsed >= totalGoal) {
        this.ctx.finish(this.buildFinalMetrics(true));
        return;
      }
    } else {
      this.ctx.setHud({ timeLeftSec: Math.max(0, this.sliceDuration - this.phaseElapsed) });
    }

    this.activeGame?.update(dt, this.phaseElapsed);

    if (this.phaseElapsed >= this.sliceDuration) {
      this.phaseElapsed = 0;
      this.phaseIndex += 1;
      if (!this.isRanked && this.phaseIndex % 5 === 0) {
        this.ctx.heal(1);
        this.ctx.toast('RACHA DE FASES +1 ESCUDO', 'good');
      }
      this.launchPhase(this.phaseIndex);
    }
  }

  public onResize(): void {
    this.activeGame?.onResize();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (this.shiftCooldown <= 0) {
      this.activeGame?.setPaused(paused);
    }
  }

  public getMetrics(): Omit<RunMetrics, 'modeId' | 'durationSec' | 'difficulty' | 'peakIntensity'> {
    return this.buildFinalMetrics(true);
  }

  public destroy(): void {
    this.destroyed = true;
    window.removeEventListener('keydown', this.onKeyDown);
    this.activeGame?.destroy();
    this.activeGame = null;
    this.shiftBannerEl?.remove();
  }
}

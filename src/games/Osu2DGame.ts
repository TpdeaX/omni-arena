import { synthAudio } from '../audio/SynthAudio';
import { GameContext, MiniGame, RunMetrics } from '../types';
import {
  CatchFruit,
  createOsuGeneratorState,
  judgeOsuTiming,
  ManiaNote,
  OsuGeneratorState,
  OsuModeId,
  OsuNote,
  scheduleCatchFruitsAhead,
  scheduleManiaNotesAhead,
  scheduleOsuNotesAhead,
  scheduleTaikoNotesAhead,
  TaikoNote,
} from './osu/osuBeatmap';

interface HitBurst {
  x: number;
  y: number;
  label: string;
  color: string;
  life: number;
  maxLife: number;
  ring: boolean;
}

const COMBO_COLORS = ['#00E5FF', '#FF4D38', '#FFB800', '#8B5CF6'];
const MANIA_KEYS = ['KeyD', 'KeyF', 'KeyJ', 'KeyK'];
const MANIA_LABELS = ['D', 'F', 'J', 'K'];
const BASS_SEQ = [65.41, 65.41, 77.78, 87.31, 65.41, 65.41, 98.0, 87.31];

const MODE_LABELS: Record<OsuModeId, string> = {
  standard: 'STANDARD',
  taiko: 'TAIKO',
  catch: 'CATCH',
  mania: 'MANIA 4K',
};

export class Osu2DGame implements MiniGame {
  public readonly id = 'osu2d' as const;

  private ctx!: GameContext;
  private wrapper!: HTMLDivElement;
  private modeBar!: HTMLDivElement;
  private canvas!: HTMLCanvasElement;
  private g!: CanvasRenderingContext2D;

  private width = 800;
  private height = 480;
  private dpr = 1;

  private osuMode: OsuModeId = 'standard';

  // Mode queues
  private stdNotes: OsuNote[] = [];
  private taikoNotes: TaikoNote[] = [];
  private catchFruits: CatchFruit[] = [];
  private maniaNotes: ManiaNote[] = [];
  private genState!: OsuGeneratorState;

  private bursts: HitBurst[] = [];
  private cursorTrail: { x: number; y: number; life: number }[] = [];

  // Input state
  private pointerX = 400;
  private pointerY = 240;
  private pointerDown = false;
  private keysHeld = new Set<string>();

  // Taiko drum flash
  private taikoDonFlash = 0;
  private taikoKatFlash = 0;

  // Catcher state (normalized 0.1..0.9)
  private catcherX = 0.5;
  private catchDashTimer = 0;

  // Mania lane flash
  private maniaFlash = [0, 0, 0, 0];

  private bpm = 118;
  private beatDur = 60 / 118;
  private startIntensity = 1.0;
  private approachTime = 1.1;
  private circleRadius = 36;
  private readonly standaloneDuration = 60;

  private elapsedReal = 0;
  private trackTime = 0;
  private lastAudioBeat = -1;

  private hits = 0;
  private count300 = 0;
  private count100 = 0;
  private count50 = 0;
  private misses = 0;
  private offsetAbsSum = 0;
  private combo = 0;
  private maxCombo = 0;
  private score = 0;

  private isGauntletSlice = false;
  private paused = false;
  private destroyed = false;

  constructor(isGauntletSlice = false) {
    this.isGauntletSlice = isGauntletSlice;
  }

  public mount(ctx: GameContext): void {
    this.ctx = ctx;
    this.wrapper = document.createElement('div');
    this.wrapper.className = 'oa-stage oa-stage-2d oa-osu-stage';
    this.ctx.container.appendChild(this.wrapper);

    this.modeBar = document.createElement('div');
    this.modeBar.className = 'oa-osu-modebar';
    this.modeBar.setAttribute('role', 'group');
    this.modeBar.setAttribute('aria-label', 'Modos de Osu!');
    this.modeBar.innerHTML = (['standard', 'taiko', 'catch', 'mania'] as OsuModeId[])
      .map(
        (m) =>
          `<button type="button" class="oa-osu-mode-btn ${m === this.osuMode ? 'active' : ''}" data-mode="${m}">${MODE_LABELS[m]}</button>`
      )
      .join('');
    this.wrapper.appendChild(this.modeBar);

    this.modeBar.querySelectorAll<HTMLButtonElement>('.oa-osu-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.mode as OsuModeId;
        this.switchOsuMode(next);
      });
    });

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'oa-canvas-2d';
    this.wrapper.appendChild(this.canvas);
    this.g = this.canvas.getContext('2d')!;

    this.onResize();
    synthAudio.ensure();

    this.startIntensity = ctx.getIntensity();
    this.bpm = Math.round(108 + (this.startIntensity - 0.78) * 52);
    this.bpm = Math.max(102, Math.min(148, this.bpm));
    this.beatDur = 60 / this.bpm;
    this.approachTime = Math.max(0.78, Math.min(1.3, 1.18 - (this.startIntensity - 1.0) * 0.35));
    this.circleRadius = Math.max(26, Math.min(40, Math.round(36 - (this.startIntensity - 1.0) * 8)));

    this.resetModeQueue();

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);

    this.syncModeHudAndControls();
  }

  private resetModeQueue(): void {
    this.stdNotes = [];
    this.taikoNotes = [];
    this.catchFruits = [];
    this.maniaNotes = [];
    this.bursts = [];
    this.genState = createOsuGeneratorState(this.trackTime + 0.9);
    this.scheduleCurrentMode(this.trackTime + 5.0);
  }

  private switchOsuMode(next: OsuModeId): void {
    if (this.osuMode === next || this.paused || this.destroyed) return;
    this.osuMode = next;
    this.modeBar.querySelectorAll<HTMLButtonElement>('.oa-osu-mode-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === next);
    });
    this.resetModeQueue();
    this.syncModeHudAndControls();
    synthAudio.uiClick();
  }

  private syncModeHudAndControls(): void {
    const acc = this.computeAccuracy();
    const effBpm = Math.round(this.bpm * this.getTempoScale());
    this.ctx.setHud({
      dimension: '2D',
      phaseLabel: `OSU! ${MODE_LABELS[this.osuMode]}`,
      accent: '#EC4899',
      timeLeftSec: this.isGauntletSlice || this.ctx.infiniteMode ? null : this.standaloneDuration,
      subStat: `${effBpm} BPM · PREC ${acc}% · 300×${this.count300}`,
    });

    if (this.ctx.setControls) {
      if (this.osuMode === 'standard') {
        this.ctx.setControls([
          { keys: ['Clic', 'Z', 'X'], touch: 'Tocar círculo', action: 'Golpear círculos y sliders', tone: 'primary' },
          { keys: ['Girar'], touch: 'Girar dedo', action: 'Completar Spinners', tone: 'default' },
        ]);
      } else if (this.osuMode === 'taiko') {
        this.ctx.setControls([
          { keys: ['F', 'J'], touch: 'Tocar centro (Rojo)', action: 'Golpear Don (rojo)', tone: 'primary' },
          { keys: ['D', 'K'], touch: 'Tocar borde (Azul)', action: 'Golpear Kat (azul)', tone: 'default' },
        ]);
      } else if (this.osuMode === 'catch') {
        this.ctx.setControls([
          { keys: ['A / D', '← / →'], touch: 'Deslizar bandeja', action: 'Mover receptor', tone: 'primary' },
          { keys: ['Shift'], touch: 'Movimiento rápido', action: 'Dash para frutas lejanas', tone: 'default' },
        ]);
      } else {
        this.ctx.setControls([
          { keys: ['D', 'F', 'J', 'K'], touch: 'Tocar carril', action: 'Acertar notas y mantener largas', tone: 'primary' },
        ]);
      }
    }
  }

  private getTempoScale(): number {
    if (!this.ctx.infiniteMode && this.ctx.difficulty !== 'progressive') {
      return 1;
    }
    return Math.min(1.42, 1 + this.elapsedReal * 0.0045);
  }

  private toPx(nx: number, ny: number): { x: number; y: number } {
    return { x: nx * this.width, y: ny * this.height };
  }

  private isInputHeld(): boolean {
    return this.pointerDown || this.keysHeld.has('KeyZ') || this.keysHeld.has('KeyX');
  }

  private scheduleCurrentMode(untilTime: number): void {
    const dynIntensity = this.startIntensity * this.getTempoScale();
    if (this.osuMode === 'standard') {
      scheduleOsuNotesAhead(this.stdNotes, this.genState, untilTime, this.beatDur, dynIntensity);
    } else if (this.osuMode === 'taiko') {
      scheduleTaikoNotesAhead(this.taikoNotes, this.genState, untilTime, this.beatDur, dynIntensity);
    } else if (this.osuMode === 'catch') {
      scheduleCatchFruitsAhead(this.catchFruits, this.genState, untilTime, this.beatDur, dynIntensity);
    } else {
      scheduleManiaNotesAhead(this.maniaNotes, this.genState, untilTime, this.beatDur, dynIntensity);
    }
  }

  // ==================== STANDARD INPUT ====================

  private tryHitStandard(px: number, py: number): void {
    let bestNote: OsuNote | null = null;
    for (const n of this.stdNotes) {
      if (n.judged || n.sliderActive || n.kind === 'spinner') continue;
      if (this.trackTime < n.hitTime - 0.25) break;
      const pos = this.toPx(n.x, n.y);
      if (Math.hypot(px - pos.x, py - pos.y) <= this.circleRadius * 1.2) {
        bestNote = n;
        break;
      }
    }
    if (!bestNote) return;

    const dtSec = this.trackTime - bestNote.hitTime;
    const j = judgeOsuTiming(dtSec);
    const pos = this.toPx(bestNote.x, bestNote.y);

    if (!j.hit || j.grade === 'miss') {
      bestNote.judged = true;
      this.registerMiss(pos.x, pos.y);
      return;
    }

    if (bestNote.kind === 'slider') {
      bestNote.sliderActive = true;
      this.hits += 1;
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      const pts = Math.round(j.pts * 0.5);
      this.score += pts;
      this.ctx.addScore(pts, 1);
      synthAudio.hitmarker(this.combo);
      this.bursts.push({ x: pos.x, y: pos.y, label: j.label, color: j.color, life: 0.45, maxLife: 0.45, ring: true });
      return;
    }

    bestNote.judged = true;
    this.registerHit(j.grade, j.label, j.pts, j.color, Math.abs(dtSec) * 1000, pos.x, pos.y);
  }

  private updateSpinnerProgress(px: number, py: number): void {
    if (!this.isInputHeld()) return;
    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    for (const n of this.stdNotes) {
      if (n.judged || n.kind !== 'spinner') continue;
      if (this.trackTime < n.hitTime || this.trackTime > n.endTime) continue;

      const angle = Math.atan2(py - cy, px - cx);
      if (n.spinnerLastAngle !== undefined) {
        let delta = angle - n.spinnerLastAngle;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        n.spinnerAccumRad = (n.spinnerAccumRad ?? 0) + Math.abs(delta);
        const reqRad = (n.spinnerRequiredSpins ?? 3) * Math.PI * 2;
        n.spinnerProgress = Math.min(1, n.spinnerAccumRad / reqRad);

        if (n.spinnerProgress >= 1) {
          n.judged = true;
          this.registerHit('300', '300!', 450, '#00E5FF', 15, cx, cy);
        }
      }
      n.spinnerLastAngle = angle;
      break;
    }
  }

  // ==================== TAIKO INPUT ====================

  private tryHitTaiko(kind: 'don' | 'kat'): void {
    if (kind === 'don') this.taikoDonFlash = 1;
    else this.taikoKatFlash = 1;

    const hitX = Math.max(96, this.width * 0.18);
    const hitY = this.height * 0.5;

    let target: TaikoNote | null = null;
    for (const n of this.taikoNotes) {
      if (n.judged) continue;
      if (this.trackTime < n.hitTime - 0.24) break;
      target = n;
      break;
    }
    if (!target) return;

    const noteKind = target.kind === 'big_don' ? 'don' : target.kind === 'big_kat' ? 'kat' : target.kind;
    if (noteKind !== kind) {
      target.judged = true;
      this.registerMiss(hitX, hitY);
      return;
    }

    const dtSec = this.trackTime - target.hitTime;
    const j = judgeOsuTiming(dtSec);
    target.judged = true;
    if (!j.hit || j.grade === 'miss') {
      this.registerMiss(hitX, hitY);
      return;
    }
    const mult = target.kind.startsWith('big_') ? 1.5 : 1;
    this.registerHit(j.grade, j.label, Math.round(j.pts * mult), j.color, Math.abs(dtSec) * 1000, hitX, hitY);
  }

  // ==================== MANIA INPUT ====================

  private maniaGeometry() {
    const totalW = Math.min(this.width * 0.78, 420);
    const laneW = totalW / 4;
    const startX = (this.width - totalW) / 2;
    const hitY = this.height - 74;
    return { totalW, laneW, startX, hitY };
  }

  private tryHitMania(lane: number): void {
    this.maniaFlash[lane] = 1;
    const { laneW, startX, hitY } = this.maniaGeometry();
    const cx = startX + lane * laneW + laneW * 0.5;

    let target: ManiaNote | null = null;
    for (const n of this.maniaNotes) {
      if (n.judged || n.holding || n.lane !== lane) continue;
      if (this.trackTime < n.hitTime - 0.24) break;
      target = n;
      break;
    }
    if (!target) return;

    const dtSec = this.trackTime - target.hitTime;
    const j = judgeOsuTiming(dtSec);
    if (!j.hit || j.grade === 'miss') {
      target.judged = true;
      this.registerMiss(cx, hitY);
      return;
    }

    if (target.endTime > target.hitTime) {
      target.holding = true;
      this.hits += 1;
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += Math.round(j.pts * 0.5);
      this.ctx.addScore(Math.round(j.pts * 0.5), 1);
      synthAudio.hitmarker(this.combo);
      return;
    }

    target.judged = true;
    this.registerHit(j.grade, j.label, j.pts, j.color, Math.abs(dtSec) * 1000, cx, hitY);
  }

  // ==================== SHARED SCORING ====================

  private registerHit(
    grade: '300' | '100' | '50',
    label: string,
    pts: number,
    color: string,
    absMs: number,
    px: number,
    py: number
  ): void {
    this.hits += 1;
    if (grade === '300') this.count300 += 1;
    else if (grade === '100') this.count100 += 1;
    else this.count50 += 1;

    this.offsetAbsSum += absMs;
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    const comboMult = 1 + Math.min(1.0, this.combo * 0.025);
    const earned = Math.round(pts * comboMult);
    this.score += earned;
    this.ctx.addScore(earned, 1);

    if (grade === '300') synthAudio.bullseye(this.combo);
    else synthAudio.hitmarker(this.combo);

    this.bursts.push({ x: px, y: py, label, color, life: 0.5, maxLife: 0.5, ring: true });
    this.updateSubStat();
  }

  private registerMiss(px: number, py: number): void {
    this.misses += 1;
    this.combo = 0;
    this.ctx.breakCombo();
    synthAudio.damage();
    this.bursts.push({ x: px, y: py, label: 'X', color: '#EF4444', life: 0.52, maxLife: 0.52, ring: false });
    this.updateSubStat();

    if (!this.ctx.practiceMode) {
      const left = this.ctx.damage(1);
      if (left <= 0) {
        this.ctx.finish(this.getMetrics(false));
      }
    }
  }

  private computeAccuracy(): number {
    const total = this.count300 + this.count100 + this.count50 + this.misses;
    if (total === 0) return 100;
    const weighted = this.count300 * 300 + this.count100 * 100 + this.count50 * 50;
    return Math.round((weighted / (total * 300)) * 100);
  }

  private updateSubStat(): void {
    const acc = this.computeAccuracy();
    const effBpm = Math.round(this.bpm * this.getTempoScale());
    this.ctx.setHud({
      subStat: `${effBpm} BPM · PREC ${acc}% · 300×${this.count300}`,
    });
  }

  // ==================== EVENTS ====================

  private onPointerDown = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerX = ((e.clientX - rect.left) / rect.width) * this.width;
    this.pointerY = ((e.clientY - rect.top) / rect.height) * this.height;
    this.pointerDown = true;
    synthAudio.ensure();

    if (this.osuMode === 'standard') {
      this.tryHitStandard(this.pointerX, this.pointerY);
    } else if (this.osuMode === 'taiko') {
      this.tryHitTaiko(this.pointerX < this.width * 0.5 ? 'don' : 'kat');
    } else if (this.osuMode === 'catch') {
      this.catcherX = Math.max(0.1, Math.min(0.9, this.pointerX / this.width));
    } else {
      const { totalW, laneW, startX } = this.maniaGeometry();
      if (this.pointerX >= startX && this.pointerX <= startX + totalW) {
        const lane = Math.min(3, Math.max(0, Math.floor((this.pointerX - startX) / laneW)));
        this.tryHitMania(lane);
      }
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerX = ((e.clientX - rect.left) / rect.width) * this.width;
    this.pointerY = ((e.clientY - rect.top) / rect.height) * this.height;

    if (this.osuMode === 'standard') {
      this.cursorTrail.push({ x: this.pointerX, y: this.pointerY, life: 0.22 });
      if (this.cursorTrail.length > 22) this.cursorTrail.shift();
      this.updateSpinnerProgress(this.pointerX, this.pointerY);
    } else if (this.osuMode === 'catch' && this.pointerDown) {
      this.catcherX = Math.max(0.1, Math.min(0.9, this.pointerX / this.width));
    }
  };

  private onPointerUp = (): void => {
    this.pointerDown = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.paused || this.destroyed) return;
    if (e.repeat) return;
    this.keysHeld.add(e.code);

    if (this.osuMode === 'standard') {
      if (e.code === 'KeyZ' || e.code === 'KeyX') {
        this.tryHitStandard(this.pointerX, this.pointerY);
      }
    } else if (this.osuMode === 'taiko') {
      if (e.code === 'KeyF' || e.code === 'KeyJ') {
        this.tryHitTaiko('don');
      } else if (e.code === 'KeyD' || e.code === 'KeyK') {
        this.tryHitTaiko('kat');
      }
    } else if (this.osuMode === 'mania') {
      const lane = MANIA_KEYS.indexOf(e.code);
      if (lane !== -1) this.tryHitMania(lane);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  // ==================== UPDATE LOOP ====================

  public update(dt: number): void {
    if (this.paused || this.destroyed) return;

    this.elapsedReal += dt;
    const tempoScale = this.getTempoScale();
    this.trackTime += dt * tempoScale;

    // Musical beat pulse
    const beatIdx = Math.floor(this.trackTime / this.beatDur);
    if (beatIdx > this.lastAudioBeat) {
      this.lastAudioBeat = beatIdx;
      const now = synthAudio.currentTime;
      if (beatIdx % 2 === 0) synthAudio.scheduleKick(now);
      else synthAudio.scheduleSnare(now);
      synthAudio.scheduleHat(now + (this.beatDur * 0.5) / tempoScale);
      synthAudio.scheduleBass(BASS_SEQ[beatIdx % BASS_SEQ.length], now, 0.16);
    }

    this.scheduleCurrentMode(this.trackTime + 4.5);

    if (this.osuMode === 'standard') this.updateStandard(dt);
    else if (this.osuMode === 'taiko') this.updateTaiko(dt);
    else if (this.osuMode === 'catch') this.updateCatch(dt);
    else this.updateMania(dt);

    // Decay bursts & trails
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      this.bursts[i].life -= dt;
      if (this.bursts[i].life <= 0) this.bursts.splice(i, 1);
    }
    for (let i = this.cursorTrail.length - 1; i >= 0; i--) {
      this.cursorTrail[i].life -= dt;
      if (this.cursorTrail[i].life <= 0) this.cursorTrail.splice(i, 1);
    }

    this.draw();

    if (!this.isGauntletSlice && !this.ctx.infiniteMode && this.elapsedReal >= this.standaloneDuration) {
      this.ctx.finish(this.getMetrics(true));
      return;
    }
    if (!this.isGauntletSlice && !this.ctx.infiniteMode) {
      this.ctx.setHud({
        timeLeftSec: Math.max(0, this.standaloneDuration - this.elapsedReal),
      });
    }
  }

  private updateStandard(_dt: number): void {
    for (const n of this.stdNotes) {
      if (n.judged) continue;

      if (n.kind === 'spinner') {
        if (this.trackTime > n.endTime) {
          n.judged = true;
          const prog = n.spinnerProgress ?? 0;
          if (prog >= 0.7) {
            this.registerHit('100', '100', 180, '#22C55E', 60, this.width * 0.5, this.height * 0.5);
          } else {
            this.registerMiss(this.width * 0.5, this.height * 0.5);
          }
        }
        continue;
      }

      if (n.sliderActive && n.kind === 'slider') {
        const dur = Math.max(0.05, n.endTime - n.hitTime);
        const t = Math.max(0, Math.min(1, (this.trackTime - n.hitTime) / dur));
        const sx = n.x + ((n.endX ?? n.x) - n.x) * t;
        const sy = n.y + ((n.endY ?? n.y) - n.y) * t;
        const ballPx = this.toPx(sx, sy);
        if (!this.isInputHeld() || Math.hypot(this.pointerX - ballPx.x, this.pointerY - ballPx.y) > this.circleRadius * 1.9) {
          n.sliderBroken = true;
        }
        if (this.trackTime >= n.endTime) {
          n.judged = true;
          n.sliderActive = false;
          const endPx = this.toPx(n.endX ?? n.x, n.endY ?? n.y);
          if (n.sliderBroken) this.registerHit('100', '100', 100, '#22C55E', 70, endPx.x, endPx.y);
          else this.registerHit('300', '300', 300, '#00E5FF', 20, endPx.x, endPx.y);
        }
        continue;
      }

      if (this.trackTime > n.hitTime + 0.185) {
        n.judged = true;
        const pos = this.toPx(n.x, n.y);
        this.registerMiss(pos.x, pos.y);
        if (this.destroyed) return;
      }
    }
    while (this.stdNotes.length > 0 && this.stdNotes[0].judged) this.stdNotes.shift();
  }

  private updateTaiko(dt: number): void {
    this.taikoDonFlash = Math.max(0, this.taikoDonFlash - dt * 5);
    this.taikoKatFlash = Math.max(0, this.taikoKatFlash - dt * 5);
    const hitX = Math.max(96, this.width * 0.18);
    const hitY = this.height * 0.5;

    for (const n of this.taikoNotes) {
      if (n.judged) continue;
      if (this.trackTime > n.hitTime + 0.185) {
        n.judged = true;
        this.registerMiss(hitX, hitY);
        if (this.destroyed) return;
      }
    }
    while (this.taikoNotes.length > 0 && this.taikoNotes[0].judged) this.taikoNotes.shift();
  }

  private updateCatch(dt: number): void {
    const left = this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA');
    const right = this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD');
    const dashing = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight') || this.catchDashTimer > 0;
    this.catchDashTimer = Math.max(0, this.catchDashTimer - dt);

    const speed = (dashing ? 1.55 : 0.85) * dt;
    if (left) this.catcherX = Math.max(0.08, this.catcherX - speed);
    if (right) this.catcherX = Math.min(0.92, this.catcherX + speed);

    const plateY = this.height - 54;
    const plateHalfW = 0.085;

    for (const f of this.catchFruits) {
      if (f.judged) continue;
      if (this.trackTime >= f.hitTime) {
        f.judged = true;
        const fx = f.x * this.width;
        if (Math.abs(f.x - this.catcherX) <= plateHalfW) {
          if (f.kind === 'hyper') {
            this.catchDashTimer = 1.6;
            this.registerHit('300', 'HYPER!', 320, '#EC4899', 10, fx, plateY);
          } else if (f.kind === 'drop') {
            this.registerHit('100', '+100', 100, '#22C55E', 25, fx, plateY);
          } else {
            this.registerHit('300', '300', 250, '#00E5FF', 15, fx, plateY);
          }
        } else if (f.kind !== 'drop') {
          this.registerMiss(fx, plateY);
          if (this.destroyed) return;
        }
      }
    }
    while (this.catchFruits.length > 0 && this.catchFruits[0].judged) this.catchFruits.shift();
  }

  private updateMania(dt: number): void {
    for (let i = 0; i < 4; i++) {
      this.maniaFlash[i] = Math.max(0, this.maniaFlash[i] - dt * 6);
    }
    const { laneW, startX, hitY } = this.maniaGeometry();

    for (const n of this.maniaNotes) {
      if (n.judged) continue;
      const cx = startX + n.lane * laneW + laneW * 0.5;

      if (n.holding) {
        const held = this.keysHeld.has(MANIA_KEYS[n.lane]) || this.pointerDown;
        if (!held || this.trackTime >= n.endTime) {
          n.judged = true;
          n.holding = false;
          if (this.trackTime >= n.endTime - 0.14) {
            this.registerHit('300', '300', 300, '#00E5FF', 20, cx, hitY);
          } else {
            this.registerHit('100', '100', 100, '#22C55E', 70, cx, hitY);
          }
        }
        continue;
      }

      if (this.trackTime > n.hitTime + 0.185) {
        n.judged = true;
        this.registerMiss(cx, hitY);
        if (this.destroyed) return;
      }
    }
    while (this.maniaNotes.length > 0 && this.maniaNotes[0].judged) this.maniaNotes.shift();
  }

  // ==================== RENDERING ====================

  private draw(): void {
    const g = this.g;
    const w = this.width;
    const h = this.height;
    g.save();
    g.scale(this.dpr, this.dpr);
    g.clearRect(0, 0, w, h);

    const isDay = document.documentElement.getAttribute('data-theme') === 'day';
    const bg = isDay ? '#F4F6FA' : '#0B0F1A';
    const gridColor = isDay ? 'rgba(15, 23, 42, 0.05)' : 'rgba(255, 255, 255, 0.04)';
    const ringBorder = isDay ? '#0F172A' : '#FFFFFF';

    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    g.strokeStyle = gridColor;
    g.lineWidth = 1;
    for (let x = 48; x < w; x += 48) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 48; y < h; y += 48) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }

    if (this.osuMode === 'standard') this.drawStandard(g, isDay, ringBorder);
    else if (this.osuMode === 'taiko') this.drawTaiko(g, isDay, ringBorder);
    else if (this.osuMode === 'catch') this.drawCatch(g, isDay, ringBorder);
    else this.drawMania(g, isDay, ringBorder);

    // Hit bursts
    for (const b of this.bursts) {
      const t = 1 - b.life / b.maxLife;
      g.save();
      g.globalAlpha = Math.max(0, b.life / b.maxLife);
      if (b.ring) {
        g.beginPath();
        g.arc(b.x, b.y, 32 * (1 + t * 0.9), 0, Math.PI * 2);
        g.strokeStyle = b.color;
        g.lineWidth = 3;
        g.stroke();
      }
      g.fillStyle = b.color;
      g.font = '800 20px var(--font-mono, monospace)';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(b.label, b.x, b.y - t * 18);
      g.restore();
    }

    g.restore();
  }

  private drawStandard(g: CanvasRenderingContext2D, isDay: boolean, ringBorder: string): void {
    const visible = this.stdNotes.filter((n) => !n.judged && n.hitTime - this.trackTime <= this.approachTime);
    const r = this.circleRadius;

    // Follow lines
    g.save();
    g.setLineDash([5, 7]);
    g.strokeStyle = isDay ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.22)';
    g.lineWidth = 2;
    for (let i = 0; i < visible.length - 1; i++) {
      const a = visible[i];
      const b = visible[i + 1];
      if (a.kind === 'spinner' || b.kind === 'spinner' || a.colorIdx !== b.colorIdx) continue;
      const pa = this.toPx(a.kind === 'slider' ? (a.endX ?? a.x) : a.x, a.kind === 'slider' ? (a.endY ?? a.y) : a.y);
      const pb = this.toPx(b.x, b.y);
      g.beginPath();
      g.moveTo(pa.x, pa.y);
      g.lineTo(pb.x, pb.y);
      g.stroke();
    }
    g.restore();

    for (let i = visible.length - 1; i >= 0; i--) {
      const n = visible[i];
      const color = COMBO_COLORS[n.colorIdx % COMBO_COLORS.length];

      if (n.kind === 'spinner') {
        const cx = this.width * 0.5;
        const cy = this.height * 0.5;
        const prog = n.spinnerProgress ?? 0;
        const spinR = Math.min(this.width, this.height) * 0.28;
        g.save();
        g.beginPath();
        g.arc(cx, cy, spinR, 0, Math.PI * 2);
        g.strokeStyle = isDay ? 'rgba(15, 23, 42, 0.2)' : 'rgba(255, 255, 255, 0.2)';
        g.lineWidth = 8;
        g.stroke();

        g.beginPath();
        g.arc(cx, cy, spinR, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
        g.strokeStyle = '#00E5FF';
        g.lineWidth = 8;
        g.stroke();

        g.fillStyle = ringBorder;
        g.font = '800 18px var(--font-mono, monospace)';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(`GIRA ${Math.round(prog * 100)}%`, cx, cy);
        g.restore();
        continue;
      }

      const pos = this.toPx(n.x, n.y);
      const timeUntil = n.hitTime - this.trackTime;
      const fadeIn = Math.min(1, Math.max(0.15, 1 - timeUntil / this.approachTime));

      g.save();
      g.globalAlpha = fadeIn;

      if (n.kind === 'slider' && n.endX !== undefined && n.endY !== undefined) {
        const endPos = this.toPx(n.endX, n.endY);
        g.lineCap = 'round';
        g.strokeStyle = ringBorder;
        g.lineWidth = r * 2 + 4;
        g.beginPath();
        g.moveTo(pos.x, pos.y);
        g.lineTo(endPos.x, endPos.y);
        g.stroke();

        g.strokeStyle = isDay ? 'rgba(30, 41, 59, 0.22)' : 'rgba(15, 23, 42, 0.85)';
        g.lineWidth = r * 2 - 4;
        g.beginPath();
        g.moveTo(pos.x, pos.y);
        g.lineTo(endPos.x, endPos.y);
        g.stroke();

        if (n.sliderActive) {
          const dur = Math.max(0.05, n.endTime - n.hitTime);
          const t = Math.max(0, Math.min(1, (this.trackTime - n.hitTime) / dur));
          const bx = pos.x + (endPos.x - pos.x) * t;
          const by = pos.y + (endPos.y - pos.y) * t;
          g.beginPath();
          g.arc(bx, by, r * 1.45, 0, Math.PI * 2);
          g.strokeStyle = color;
          g.lineWidth = 3;
          g.stroke();
          g.beginPath();
          g.arc(bx, by, r * 0.65, 0, Math.PI * 2);
          g.fillStyle = '#FFFFFF';
          g.fill();
        }
      }

      if (!n.sliderActive) {
        g.beginPath();
        g.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        g.fillStyle = color;
        g.fill();
        g.lineWidth = 4;
        g.strokeStyle = ringBorder;
        g.stroke();

        g.fillStyle = '#FFFFFF';
        g.font = `700 ${Math.round(r * 0.72)}px var(--font-mono, monospace)`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(n.comboNum), pos.x, pos.y + 1);

        if (timeUntil > -0.04) {
          const ratio = Math.max(1.0, 1.0 + (Math.max(0, timeUntil) / this.approachTime) * 2.1);
          g.beginPath();
          g.arc(pos.x, pos.y, r * ratio, 0, Math.PI * 2);
          g.strokeStyle = color;
          g.lineWidth = 3;
          g.stroke();
        }
      }

      g.restore();
    }

    if (!this.ctx.isTouch && this.cursorTrail.length > 1) {
      for (const pt of this.cursorTrail) {
        g.beginPath();
        g.arc(pt.x, pt.y, 4 * (pt.life / 0.22), 0, Math.PI * 2);
        g.fillStyle = `rgba(236, 72, 153, ${(pt.life / 0.22) * 0.45})`;
        g.fill();
      }
    }
  }

  private drawTaiko(g: CanvasRenderingContext2D, isDay: boolean, ringBorder: string): void {
    const trackY = this.height * 0.5;
    const hitX = Math.max(96, this.width * 0.18);
    const trackH = 128;

    // Horizontal drum lane
    g.fillStyle = isDay ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.06)';
    g.fillRect(0, trackY - trackH / 2, this.width, trackH);
    g.strokeStyle = ringBorder;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, trackY - trackH / 2);
    g.lineTo(this.width, trackY - trackH / 2);
    g.moveTo(0, trackY + trackH / 2);
    g.lineTo(this.width, trackY + trackH / 2);
    g.stroke();

    // Drum receptor
    g.beginPath();
    g.arc(hitX, trackY, 40, 0, Math.PI * 2);
    g.fillStyle = `rgba(239, 68, 68, ${0.15 + this.taikoDonFlash * 0.5})`;
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = this.taikoKatFlash > 0.1 ? '#00E5FF' : ringBorder;
    g.stroke();

    // Notes scrolling right-to-left
    const speedPx = this.width * 0.46;
    for (let i = this.taikoNotes.length - 1; i >= 0; i--) {
      const n = this.taikoNotes[i];
      if (n.judged) continue;
      const nx = hitX + (n.hitTime - this.trackTime) * speedPx;
      if (nx > this.width + 60 || nx < -60) continue;

      const isDon = n.kind === 'don' || n.kind === 'big_don';
      const nr = n.kind.startsWith('big_') ? 34 : 24;
      g.beginPath();
      g.arc(nx, trackY, nr, 0, Math.PI * 2);
      g.fillStyle = isDon ? '#EF4444' : '#00B4D8';
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = '#FFFFFF';
      g.stroke();
    }

    // Legend at bottom
    g.fillStyle = isDay ? '#334155' : '#94A3B8';
    g.font = '700 13px var(--font-mono, monospace)';
    g.textAlign = 'center';
    g.fillText('ROJO (DON): F / J o clic izq   ·   AZUL (KAT): D / K o clic der', this.width * 0.5, this.height - 28);
  }

  private drawCatch(g: CanvasRenderingContext2D, isDay: boolean, ringBorder: string): void {
    const plateY = this.height - 54;
    const plateW = this.width * 0.17;
    const plateX = this.catcherX * this.width;

    // Catcher tray
    g.fillStyle = this.catchDashTimer > 0 ? '#EC4899' : '#00E5FF';
    g.beginPath();
    g.roundRect(plateX - plateW / 2, plateY - 8, plateW, 16, 8);
    g.fill();
    g.lineWidth = 2.5;
    g.strokeStyle = ringBorder;
    g.stroke();

    // Falling fruits
    const fallWindow = 1.65;
    for (const f of this.catchFruits) {
      if (f.judged) continue;
      const timeLeft = f.hitTime - this.trackTime;
      if (timeLeft > fallWindow || timeLeft < -0.1) continue;

      const progress = 1 - timeLeft / fallWindow;
      const fx = f.x * this.width;
      const fy = -20 + progress * (plateY + 20);
      const fr = f.kind === 'drop' ? 11 : f.kind === 'hyper' ? 24 : 20;

      g.beginPath();
      g.arc(fx, fy, fr, 0, Math.PI * 2);
      g.fillStyle = f.kind === 'hyper' ? '#EC4899' : COMBO_COLORS[f.colorIdx % COMBO_COLORS.length];
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = '#FFFFFF';
      g.stroke();
    }

    g.fillStyle = isDay ? '#334155' : '#94A3B8';
    g.font = '700 13px var(--font-mono, monospace)';
    g.textAlign = 'center';
    g.fillText('A / D o ← / → (Shift = Dash) · En táctil arrastra la bandeja', this.width * 0.5, 26);
  }

  private drawMania(g: CanvasRenderingContext2D, isDay: boolean, ringBorder: string): void {
    const { totalW, laneW, startX, hitY } = this.maniaGeometry();
    const travelSec = 1.25;

    for (let i = 0; i < 4; i++) {
      const lx = startX + i * laneW;
      g.fillStyle =
        this.maniaFlash[i] > 0.05
          ? `rgba(236, 72, 153, ${0.14 + this.maniaFlash[i] * 0.25})`
          : isDay
          ? 'rgba(15, 23, 42, 0.04)'
          : 'rgba(255, 255, 255, 0.03)';
      g.fillRect(lx, 0, laneW, this.height);
      g.strokeStyle = isDay ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.12)';
      g.lineWidth = 1;
      g.strokeRect(lx, 0, laneW, this.height);

      // Receptor
      g.fillStyle = this.maniaFlash[i] > 0.1 ? COMBO_COLORS[i] : 'transparent';
      g.strokeStyle = COMBO_COLORS[i];
      g.lineWidth = 3;
      g.beginPath();
      g.roundRect(lx + 10, hitY - 12, laneW - 20, 24, 6);
      g.fill();
      g.stroke();

      g.fillStyle = ringBorder;
      g.font = '800 14px var(--font-mono, monospace)';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(MANIA_LABELS[i], lx + laneW * 0.5, hitY + 32);
    }

    // Notes
    for (const n of this.maniaNotes) {
      if (n.judged) continue;
      const headProgress = 1 - (n.hitTime - this.trackTime) / travelSec;
      const tailProgress = 1 - (n.endTime - this.trackTime) / travelSec;
      if (headProgress < -0.1) continue;

      const lx = startX + n.lane * laneW;
      const headY = headProgress * hitY;
      const tailY = tailProgress * hitY;

      if (n.endTime > n.hitTime) {
        g.fillStyle = COMBO_COLORS[n.lane];
        g.globalAlpha = 0.45;
        g.fillRect(lx + laneW * 0.28, tailY, laneW * 0.44, Math.max(8, headY - tailY));
        g.globalAlpha = 1;
      }

      g.fillStyle = COMBO_COLORS[n.lane];
      g.beginPath();
      g.roundRect(lx + 10, headY - 11, laneW - 20, 22, 6);
      g.fill();
      g.strokeStyle = '#FFFFFF';
      g.lineWidth = 2;
      g.stroke();
    }

    // Outer frame
    g.strokeStyle = ringBorder;
    g.lineWidth = 2;
    g.strokeRect(startX, 0, totalW, this.height);
  }

  public onResize(): void {
    const rect = this.wrapper.getBoundingClientRect();
    const barH = this.modeBar?.offsetHeight || 42;
    this.width = Math.max(320, Math.round(rect.width || 800));
    this.height = Math.max(280, Math.round((rect.height || 520) - barH - 8));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public destroy(): void {
    this.destroyed = true;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas?.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas?.removeEventListener('pointermove', this.onPointerMove);
    this.wrapper?.remove();
  }

  public getMetrics(survived = true): Omit<RunMetrics, 'modeId' | 'durationSec' | 'difficulty' | 'peakIntensity'> {
    const accuracy = this.computeAccuracy();
    const avgReactionMs =
      this.hits > 0 ? Math.round(this.offsetAbsSum / Math.max(1, this.hits)) : undefined;

    return {
      score: this.score,
      maxCombo: this.maxCombo,
      accuracy,
      avgReactionMs,
      hits: this.hits,
      misses: this.misses,
      survived,
      axisPerformances: {
        rhythm: Math.min(1000, Math.round(accuracy * 6 + this.maxCombo * 12)),
        aim: Math.min(1000, Math.round(accuracy * 5.5 + this.hits * 10)),
      },
    };
  }
}

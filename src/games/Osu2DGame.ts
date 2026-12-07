import { synthAudio } from '../audio/SynthAudio';
import { GameContext, MiniGame, RunMetrics } from '../types';
import {
  createOsuGeneratorState,
  judgeOsuTiming,
  OsuGeneratorState,
  OsuNote,
  scheduleOsuNotesAhead,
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
const BASS_SEQ = [65.41, 65.41, 77.78, 87.31, 65.41, 65.41, 98.0, 87.31];

export class Osu2DGame implements MiniGame {
  public readonly id = 'osu2d' as const;

  private ctx!: GameContext;
  private wrapper!: HTMLDivElement;
  private canvas!: HTMLCanvasElement;
  private g!: CanvasRenderingContext2D;

  private width = 800;
  private height = 520;
  private dpr = 1;

  private notes: OsuNote[] = [];
  private genState!: OsuGeneratorState;
  private bursts: HitBurst[] = [];
  private cursorTrail: { x: number; y: number; life: number }[] = [];

  private pointerX = 400;
  private pointerY = 260;
  private pointerDown = false;
  private keysHeld = new Set<string>();

  private bpm = 118;
  private beatDur = 60 / 118;
  private startIntensity = 1.0;
  private approachTime = 1.1; // seconds before hitTime that approach circle appears
  private circleRadius = 36;
  private readonly standaloneDuration = 55;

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
    this.wrapper.className = 'oa-stage oa-stage-2d';
    this.ctx.container.appendChild(this.wrapper);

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
    this.circleRadius = Math.max(28, Math.min(42, Math.round(38 - (this.startIntensity - 1.0) * 8)));

    this.genState = createOsuGeneratorState(1.2);
    scheduleOsuNotesAhead(this.notes, this.genState, 6.0, this.beatDur, this.startIntensity);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);

    this.ctx.setHud({
      dimension: '2D',
      phaseLabel: 'PULSO CIRCULAR (OSU!)',
      accent: '#EC4899',
      timeLeftSec: this.isGauntletSlice || this.ctx.infiniteMode ? null : this.standaloneDuration,
      subStat: `${this.bpm} BPM · PREC 100%`,
    });
  }

  private getTempoScale(): number {
    if (!this.ctx.infiniteMode && this.ctx.difficulty !== 'progressive') {
      return 1;
    }
    return Math.min(1.42, 1 + this.elapsedReal * 0.0045);
  }

  private toPx(nx: number, ny: number): { x: number; y: number } {
    return {
      x: nx * this.width,
      y: ny * this.height,
    };
  }

  private isInputHeld(): boolean {
    return this.pointerDown || this.keysHeld.has('KeyZ') || this.keysHeld.has('KeyX');
  }

  private tryHitAt(px: number, py: number): void {
    if (this.paused || this.destroyed) return;
    synthAudio.ensure();

    // Find earliest unjudged note within hit window and circle radius
    let bestNote: OsuNote | null = null;
    for (const n of this.notes) {
      if (n.judged || n.sliderActive) continue;
      if (this.trackTime < n.hitTime - 0.25) break;
      const pos = this.toPx(n.x, n.y);
      const dist = Math.hypot(px - pos.x, py - pos.y);
      if (dist <= this.circleRadius * 1.18) {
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
      // Slider head hit! Activate slider tracking until endTime
      bestNote.sliderActive = true;
      this.hits += 1;
      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += Math.round(j.pts * 0.5);
      this.ctx.addScore(Math.round(j.pts * 0.5), 1);
      synthAudio.hitmarker(this.combo);
      this.bursts.push({
        x: pos.x,
        y: pos.y,
        label: j.label,
        color: j.color,
        life: 0.45,
        maxLife: 0.45,
        ring: true,
      });
      return;
    }

    bestNote.judged = true;
    this.registerHit(j.grade, j.label, j.pts, j.color, Math.abs(dtSec) * 1000, pos.x, pos.y);
  }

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

    this.bursts.push({
      x: px,
      y: py,
      label,
      color,
      life: 0.52,
      maxLife: 0.52,
      ring: true,
    });
    this.updateSubStat();
  }

  private registerMiss(px: number, py: number): void {
    this.misses += 1;
    this.combo = 0;
    this.ctx.breakCombo();
    synthAudio.damage();
    this.bursts.push({
      x: px,
      y: py,
      label: 'X',
      color: '#EF4444',
      life: 0.55,
      maxLife: 0.55,
      ring: false,
    });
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

  private onPointerDown = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerX = ((e.clientX - rect.left) / rect.width) * this.width;
    this.pointerY = ((e.clientY - rect.top) / rect.height) * this.height;
    this.pointerDown = true;
    this.tryHitAt(this.pointerX, this.pointerY);
  };

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerX = ((e.clientX - rect.left) / rect.width) * this.width;
    this.pointerY = ((e.clientY - rect.top) / rect.height) * this.height;
    this.cursorTrail.push({ x: this.pointerX, y: this.pointerY, life: 0.22 });
    if (this.cursorTrail.length > 22) this.cursorTrail.shift();
  };

  private onPointerUp = (): void => {
    this.pointerDown = false;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.paused || this.destroyed) return;
    if (e.code === 'KeyZ' || e.code === 'KeyX') {
      if (!e.repeat) {
        this.keysHeld.add(e.code);
        this.tryHitAt(this.pointerX, this.pointerY);
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  public update(dt: number): void {
    if (this.paused || this.destroyed) return;

    this.elapsedReal += dt;
    const tempoScale = this.getTempoScale();
    this.trackTime += dt * tempoScale;

    // Schedule musical beat pulse
    const beatIdx = Math.floor(this.trackTime / this.beatDur);
    if (beatIdx > this.lastAudioBeat) {
      this.lastAudioBeat = beatIdx;
      const now = synthAudio.currentTime;
      if (beatIdx % 2 === 0) synthAudio.scheduleKick(now);
      else synthAudio.scheduleSnare(now);
      synthAudio.scheduleHat(now + (this.beatDur * 0.5) / tempoScale);
      synthAudio.scheduleBass(BASS_SEQ[beatIdx % BASS_SEQ.length], now, 0.16);
    }

    // Schedule future Osu! notes
    const dynIntensity = this.startIntensity * tempoScale;
    scheduleOsuNotesAhead(this.notes, this.genState, this.trackTime + 4.0, this.beatDur, dynIntensity);

    // Update active sliders & check misses
    for (const n of this.notes) {
      if (n.judged) continue;

      if (n.sliderActive && n.kind === 'slider') {
        const dur = Math.max(0.05, n.endTime - n.hitTime);
        const t = Math.max(0, Math.min(1, (this.trackTime - n.hitTime) / dur));
        const sx = n.x + ((n.endX ?? n.x) - n.x) * t;
        const sy = n.y + ((n.endY ?? n.y) - n.y) * t;
        const ballPx = this.toPx(sx, sy);
        const dist = Math.hypot(this.pointerX - ballPx.x, this.pointerY - ballPx.y);

        if (!this.isInputHeld() || dist > this.circleRadius * 1.85) {
          n.sliderBroken = true;
        }

        if (this.trackTime >= n.endTime) {
          n.judged = true;
          n.sliderActive = false;
          const endPx = this.toPx(n.endX ?? n.x, n.endY ?? n.y);
          if (n.sliderBroken) {
            this.registerHit('100', '100', 100, '#22C55E', 70, endPx.x, endPx.y);
          } else {
            this.registerHit('300', '300', 300, '#00E5FF', 20, endPx.x, endPx.y);
          }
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

    // Prune old judged notes
    while (this.notes.length > 0 && this.notes[0].judged) {
      this.notes.shift();
    }

    // Decay bursts and cursor trail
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

    // Subtle rhythmic grid
    g.strokeStyle = gridColor;
    g.lineWidth = 1;
    const step = 48;
    for (let x = step; x < w; x += step) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = step; y < h; y += step) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }

    // Visible upcoming notes
    const visible = this.notes.filter(
      (n) => !n.judged && n.hitTime - this.trackTime <= this.approachTime
    );

    // Follow lines between consecutive visible notes
    g.save();
    g.setLineDash([5, 7]);
    g.strokeStyle = isDay ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.22)';
    g.lineWidth = 2;
    for (let i = 0; i < visible.length - 1; i++) {
      const a = visible[i];
      const b = visible[i + 1];
      if (a.colorIdx !== b.colorIdx) continue;
      const pa = this.toPx(a.kind === 'slider' ? (a.endX ?? a.x) : a.x, a.kind === 'slider' ? (a.endY ?? a.y) : a.y);
      const pb = this.toPx(b.x, b.y);
      g.beginPath();
      g.moveTo(pa.x, pa.y);
      g.lineTo(pb.x, pb.y);
      g.stroke();
    }
    g.restore();

    // Draw notes in reverse order so earliest note is on top!
    const r = this.circleRadius;
    for (let i = visible.length - 1; i >= 0; i--) {
      const n = visible[i];
      const color = COMBO_COLORS[n.colorIdx % COMBO_COLORS.length];
      const pos = this.toPx(n.x, n.y);
      const timeUntil = n.hitTime - this.trackTime;
      const fadeIn = Math.min(1, Math.max(0.15, 1 - timeUntil / this.approachTime));

      g.save();
      g.globalAlpha = fadeIn;

      // Draw slider body if slider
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

        // Slider ball if active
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

      // Hit circle
      if (!n.sliderActive) {
        g.beginPath();
        g.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        g.fillStyle = color;
        g.fill();
        g.lineWidth = 4;
        g.strokeStyle = ringBorder;
        g.stroke();

        // Combo number
        g.fillStyle = '#FFFFFF';
        g.font = `700 ${Math.round(r * 0.72)}px var(--font-mono, monospace)`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(String(n.comboNum), pos.x, pos.y + 1);

        // Approach circle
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

    // Hit bursts
    for (const b of this.bursts) {
      const t = 1 - b.life / b.maxLife;
      g.save();
      g.globalAlpha = Math.max(0, b.life / b.maxLife);
      if (b.ring) {
        g.beginPath();
        g.arc(b.x, b.y, r * (1 + t * 0.9), 0, Math.PI * 2);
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

    // Cursor trail (desktop)
    if (!this.ctx.isTouch && this.cursorTrail.length > 1) {
      for (let i = 0; i < this.cursorTrail.length; i++) {
        const pt = this.cursorTrail[i];
        g.beginPath();
        g.arc(pt.x, pt.y, 4 * (pt.life / 0.22), 0, Math.PI * 2);
        g.fillStyle = `rgba(236, 72, 153, ${(pt.life / 0.22) * 0.45})`;
        g.fill();
      }
    }

    g.restore();
  }

  public onResize(): void {
    const rect = this.wrapper.getBoundingClientRect();
    this.width = Math.max(320, Math.round(rect.width || 800));
    this.height = Math.max(300, Math.round(rect.height || 520));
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

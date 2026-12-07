export type OsuHitGrade = '300' | '100' | '50' | 'miss';

export interface OsuNote {
  id: number;
  kind: 'circle' | 'slider';
  x: number; // normalized 0.14..0.86
  y: number; // normalized 0.18..0.82
  endX?: number;
  endY?: number;
  hitTime: number; // seconds from start
  endTime: number; // equals hitTime for circle, > hitTime for slider
  comboNum: number;
  colorIdx: number;
  pitchHz: number;
  judged: boolean;
  sliderActive?: boolean;
  sliderBroken?: boolean;
}

export interface OsuJudgment {
  grade: OsuHitGrade;
  label: string;
  pts: number;
  color: string;
  hit: boolean;
}

// Pentatonic / minor synth frequencies for musical flow
const MELODY_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

export function judgeOsuTiming(dtSec: number): OsuJudgment {
  const absMs = Math.abs(dtSec) * 1000;
  if (absMs <= 60) {
    return { grade: '300', label: '300', pts: 300, color: '#00E5FF', hit: true };
  }
  if (absMs <= 115) {
    return { grade: '100', label: '100', pts: 100, color: '#22C55E', hit: true };
  }
  if (absMs <= 175) {
    return { grade: '50', label: '50', pts: 50, color: '#F59E0B', hit: true };
  }
  return { grade: 'miss', label: 'X', pts: 0, color: '#EF4444', hit: false };
}

function clampNorm(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export interface OsuGeneratorState {
  nextId: number;
  nextTime: number;
  lastX: number;
  lastY: number;
  angle: number;
  comboNum: number;
  colorIdx: number;
  phraseStep: number;
}

export function createOsuGeneratorState(startDelaySec = 1.15): OsuGeneratorState {
  return {
    nextId: 1,
    nextTime: startDelaySec,
    lastX: 0.5,
    lastY: 0.5,
    angle: 0.4,
    comboNum: 1,
    colorIdx: 0,
    phraseStep: 0,
  };
}

/**
 * Schedules Osu! circles and sliders ahead of current trackTime.
 */
export function scheduleOsuNotesAhead(
  notes: OsuNote[],
  state: OsuGeneratorState,
  untilTime: number,
  beatDur: number,
  intensity: number,
  rng: () => number = Math.random
): void {
  while (state.nextTime <= untilTime) {
    const step = state.phraseStep;
    const isNewPhrase = step % 6 === 0 && step > 0;
    if (isNewPhrase) {
      state.comboNum = 1;
      state.colorIdx = (state.colorIdx + 1) % 4;
    }

    // Decide pattern: single circle, burst (2-3 quick notes), or slider
    const roll = rng();
    const allowBurst = intensity >= 0.9 && step % 4 === 2 && roll < 0.45;
    const allowSlider = !allowBurst && step % 3 === 1 && roll < 0.35;

    if (allowBurst) {
      const burstCount = intensity >= 1.25 ? 3 : 2;
      const spacing = 0.085;
      state.angle += (rng() - 0.5) * 1.4;
      let bx = clampNorm(state.lastX + Math.cos(state.angle) * 0.18, 0.16, 0.84);
      let by = clampNorm(state.lastY + Math.sin(state.angle) * 0.16, 0.2, 0.8);

      for (let i = 0; i < burstCount; i++) {
        notes.push({
          id: state.nextId++,
          kind: 'circle',
          x: bx,
          y: by,
          hitTime: state.nextTime,
          endTime: state.nextTime,
          comboNum: state.comboNum++,
          colorIdx: state.colorIdx,
          pitchHz: MELODY_HZ[(state.phraseStep + i) % MELODY_HZ.length],
          judged: false,
        });
        state.lastX = bx;
        state.lastY = by;
        bx = clampNorm(bx + Math.cos(state.angle) * spacing, 0.15, 0.85);
        by = clampNorm(by + Math.sin(state.angle) * spacing, 0.18, 0.82);
        state.nextTime += beatDur * 0.5;
      }
      state.nextTime += beatDur * 0.5;
      state.phraseStep += 1;
      continue;
    }

    // Smooth jump to next position
    const jumpDist = 0.16 + rng() * Math.min(0.24, 0.14 + intensity * 0.07);
    state.angle += (rng() - 0.5) * 2.1;
    let nx = state.lastX + Math.cos(state.angle) * jumpDist;
    let ny = state.lastY + Math.sin(state.angle) * jumpDist;

    if (nx < 0.16 || nx > 0.84) {
      state.angle = Math.PI - state.angle;
      nx = clampNorm(nx, 0.16, 0.84);
    }
    if (ny < 0.2 || ny > 0.8) {
      state.angle = -state.angle;
      ny = clampNorm(ny, 0.2, 0.8);
    }

    if (allowSlider) {
      const slideDist = 0.15 + rng() * 0.12;
      const slideAngle = state.angle + (rng() - 0.5) * 0.9;
      const ex = clampNorm(nx + Math.cos(slideAngle) * slideDist, 0.16, 0.84);
      const ey = clampNorm(ny + Math.sin(slideAngle) * slideDist, 0.2, 0.8);
      const slideDur = beatDur;
      notes.push({
        id: state.nextId++,
        kind: 'slider',
        x: nx,
        y: ny,
        endX: ex,
        endY: ey,
        hitTime: state.nextTime,
        endTime: state.nextTime + slideDur,
        comboNum: state.comboNum++,
        colorIdx: state.colorIdx,
        pitchHz: MELODY_HZ[state.phraseStep % MELODY_HZ.length],
        judged: false,
      });
      state.lastX = ex;
      state.lastY = ey;
      state.nextTime += slideDur + beatDur;
    } else {
      notes.push({
        id: state.nextId++,
        kind: 'circle',
        x: nx,
        y: ny,
        hitTime: state.nextTime,
        endTime: state.nextTime,
        comboNum: state.comboNum++,
        colorIdx: state.colorIdx,
        pitchHz: MELODY_HZ[state.phraseStep % MELODY_HZ.length],
        judged: false,
      });
      state.lastX = nx;
      state.lastY = ny;
      state.nextTime += beatDur;
    }

    state.phraseStep += 1;
  }
}

export type OsuModeId = 'standard' | 'taiko' | 'catch' | 'mania';

export type OsuHitGrade = '300' | '100' | '50' | 'miss';

export interface OsuNote {
  id: number;
  kind: 'circle' | 'slider' | 'spinner';
  x: number; // normalized 0.14..0.86
  y: number; // normalized 0.18..0.82
  endX?: number;
  endY?: number;
  hitTime: number; // seconds from start
  endTime: number; // equals hitTime for circle, > hitTime for slider/spinner
  comboNum: number;
  colorIdx: number;
  pitchHz: number;
  judged: boolean;
  sliderActive?: boolean;
  sliderBroken?: boolean;
  spinnerProgress?: number; // 0..1
  spinnerRequiredSpins?: number;
  spinnerLastAngle?: number;
  spinnerAccumRad?: number;
}

export interface TaikoNote {
  id: number;
  kind: 'don' | 'kat' | 'big_don' | 'big_kat';
  hitTime: number;
  judged: boolean;
}

export interface CatchFruit {
  id: number;
  kind: 'fruit' | 'drop' | 'hyper';
  x: number; // normalized 0.1..0.9
  hitTime: number;
  colorIdx: number;
  judged: boolean;
}

export interface ManiaNote {
  id: number;
  lane: number; // 0..3
  hitTime: number;
  endTime: number; // > hitTime for hold notes
  judged: boolean;
  holding?: boolean;
}

export interface OsuJudgment {
  grade: OsuHitGrade;
  label: string;
  pts: number;
  color: string;
  hit: boolean;
}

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
 * Schedules osu!standard circles, sliders, and occasional spinners.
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

    // Periodic Spinner every 14 steps
    if (step > 0 && step % 14 === 0) {
      const spinDur = Math.max(1.8, beatDur * 3.5);
      notes.push({
        id: state.nextId++,
        kind: 'spinner',
        x: 0.5,
        y: 0.5,
        hitTime: state.nextTime,
        endTime: state.nextTime + spinDur,
        comboNum: 1,
        colorIdx: state.colorIdx,
        pitchHz: MELODY_HZ[0],
        judged: false,
        spinnerProgress: 0,
        spinnerRequiredSpins: Math.max(3, Math.round(3 + intensity * 1.5)),
        spinnerAccumRad: 0,
      });
      state.nextTime += spinDur + beatDur * 1.2;
      state.phraseStep += 1;
      continue;
    }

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

/**
 * Schedules osu!taiko Don (red) and Kat (blue) drum notes.
 */
export function scheduleTaikoNotesAhead(
  notes: TaikoNote[],
  state: OsuGeneratorState,
  untilTime: number,
  beatDur: number,
  intensity: number,
  rng: () => number = Math.random
): void {
  while (state.nextTime <= untilTime) {
    const step = state.phraseStep;
    const isBig = step % 8 === 0;
    const roll = rng();

    if (intensity >= 1.0 && step % 4 === 2 && roll < 0.5) {
      // Double or triple stream (don-don-kat)
      const count = intensity >= 1.25 ? 3 : 2;
      for (let i = 0; i < count; i++) {
        notes.push({
          id: state.nextId++,
          kind: i === count - 1 && roll < 0.25 ? 'kat' : 'don',
          hitTime: state.nextTime,
          judged: false,
        });
        state.nextTime += beatDur * 0.5;
      }
      state.nextTime += beatDur * 0.5;
    } else {
      const isKat = roll < 0.42;
      notes.push({
        id: state.nextId++,
        kind: isBig ? (isKat ? 'big_kat' : 'big_don') : isKat ? 'kat' : 'don',
        hitTime: state.nextTime,
        judged: false,
      });
      state.nextTime += beatDur;
    }
    state.phraseStep += 1;
  }
}

/**
 * Schedules osu!catch (Catch the Beat) fruits and juice drops.
 */
export function scheduleCatchFruitsAhead(
  fruits: CatchFruit[],
  state: OsuGeneratorState,
  untilTime: number,
  beatDur: number,
  intensity: number,
  rng: () => number = Math.random
): void {
  while (state.nextTime <= untilTime) {
    const step = state.phraseStep;
    const maxStepDist = Math.min(0.32, 0.16 + intensity * 0.08);
    const dir = rng() < 0.5 ? -1 : 1;
    let nx = state.lastX + dir * (0.08 + rng() * maxStepDist);
    if (nx < 0.12 || nx > 0.88) {
      nx = clampNorm(state.lastX - dir * 0.18, 0.12, 0.88);
    }

    const isHyper = step % 7 === 0 && rng() < 0.65;
    fruits.push({
      id: state.nextId++,
      kind: isHyper ? 'hyper' : 'fruit',
      x: nx,
      hitTime: state.nextTime,
      colorIdx: state.phraseStep % 4,
      judged: false,
    });

    // Optional small juice drop halfway between beats
    if (step % 2 === 1 && rng() < 0.55) {
      const midX = clampNorm((state.lastX + nx) * 0.5, 0.12, 0.88);
      fruits.push({
        id: state.nextId++,
        kind: 'drop',
        x: midX,
        hitTime: state.nextTime - beatDur * 0.5,
        colorIdx: state.phraseStep % 4,
        judged: false,
      });
    }

    state.lastX = nx;
    state.nextTime += beatDur;
    state.phraseStep += 1;
  }
}

/**
 * Schedules osu!mania 4K tap and hold notes across 4 lanes (D, F, J, K).
 */
export function scheduleManiaNotesAhead(
  notes: ManiaNote[],
  state: OsuGeneratorState,
  untilTime: number,
  beatDur: number,
  intensity: number,
  rng: () => number = Math.random
): void {
  while (state.nextTime <= untilTime) {
    const step = state.phraseStep;
    const lane = Math.floor(rng() * 4);
    const isHold = step % 5 === 2 && rng() < 0.45;
    const holdDur = isHold ? beatDur : 0;

    notes.push({
      id: state.nextId++,
      lane,
      hitTime: state.nextTime,
      endTime: state.nextTime + holdDur,
      judged: false,
    });

    // Occasional chord (2 simultaneous notes) on higher intensity
    if (!isHold && intensity >= 1.0 && step % 4 === 0 && rng() < 0.45) {
      const secondLane = (lane + 1 + Math.floor(rng() * 3)) % 4;
      notes.push({
        id: state.nextId++,
        lane: secondLane,
        hitTime: state.nextTime,
        endTime: state.nextTime,
        judged: false,
      });
    }

    state.nextTime += isHold ? beatDur * 1.5 : beatDur * (intensity >= 1.25 && rng() < 0.35 ? 0.5 : 1);
    state.phraseStep += 1;
  }
}

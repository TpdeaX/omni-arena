import type { BaseMove, Move } from './rubikEngine';

export interface DragVec3 {
  x: number;
  y: number;
  z: number;
}

type Axis = 'x' | 'y' | 'z';
const AXES: readonly Axis[] = ['x', 'y', 'z'];

/** Cara cuya normal exterior es +/- eje. */
const FACE_BY_AXIS: Record<Axis, { pos: BaseMove; neg: BaseMove }> = {
  x: { pos: 'R', neg: 'L' },
  y: { pos: 'U', neg: 'D' },
  z: { pos: 'F', neg: 'B' },
};

function dominantAxis(v: DragVec3): Axis {
  const ax = Math.abs(v.x);
  const ay = Math.abs(v.y);
  const az = Math.abs(v.z);
  if (ax >= ay && ax >= az) return 'x';
  return ay >= az ? 'y' : 'z';
}

/** Cara exterior apuntada por una normal (se ajusta al eje dominante). */
export function faceFromNormal(n: DragVec3): BaseMove | null {
  const k = dominantAxis(n);
  if (Math.abs(n[k]) < 1e-6) return null;
  return n[k] > 0 ? FACE_BY_AXIS[k].pos : FACE_BY_AXIS[k].neg;
}

/**
 * Traduce un arrastre sobre una pegatina en un giro de capa exterior.
 * - hitNormal: normal exterior de la cara tocada (mundo = espacio del cubo).
 * - dragDirWorld: dirección del arrastre en el mundo (se proyecta al plano de la cara).
 * - cubiePos: posición de la pieza tocada en la rejilla (-1, 0, 1 por eje).
 * Devuelve null si el arrastre es muy corto o cae en la capa central (sin giros de corte).
 *
 * El eje de giro es hitNormal × drag: girar +90° sobre ese eje mueve la superficie en el
 * sentido del arrastre. Un giro horario X equivale a -90° sobre la normal exterior de X.
 */
export function resolveCubeDragMove(
  hitNormal: DragVec3,
  dragDirWorld: DragVec3,
  cubiePos: DragVec3,
  minDrag = 0.05
): Move | null {
  const nk = dominantAxis(hitNormal);
  const n: DragVec3 = { x: 0, y: 0, z: 0 };
  n[nk] = Math.sign(hitNormal[nk]);
  if (n[nk] === 0) return null;

  // Proyectar el arrastre al plano de la cara.
  const d: DragVec3 = { ...dragDirWorld };
  d[nk] = 0;
  if (Math.hypot(d.x, d.y, d.z) < minDrag) return null;

  const a: DragVec3 = {
    x: n.y * d.z - n.z * d.y,
    y: n.z * d.x - n.x * d.z,
    z: n.x * d.y - n.y * d.x,
  };
  const k = AXES.filter((ax) => ax !== nk).reduce((best, ax) =>
    Math.abs(a[ax]) > Math.abs(a[best]) ? ax : best
  );
  const s = Math.sign(a[k]);
  const layer = Math.round(cubiePos[k]);
  if (s === 0 || layer === 0) return null;

  const face = layer > 0 ? FACE_BY_AXIS[k].pos : FACE_BY_AXIS[k].neg;
  return s === layer ? (`${face}'` as Move) : face;
}

/** Clic derecho sobre una cara: giro de 90° antihorario (X'). */
export function resolveRightClickMove(hitNormal: DragVec3): Move | null {
  const face = faceFromNormal(hitNormal);
  return face ? (`${face}'` as Move) : null;
}

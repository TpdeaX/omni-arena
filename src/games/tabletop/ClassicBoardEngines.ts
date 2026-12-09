// Lógica pura de juegos de mesa clásicos (sin DOM): la prueban los tests con node:test.
import * as CANNON from 'cannon-es';
import { pickWithRng, shuffleWithRng } from '../neuro/neuroEngines.ts';

type Rng = () => number;

// ==================== SAPO PERUANO ====================

export interface SapoHole {
  id: string;
  label: string;
  points: number;
  x: number;
  z: number;
  r: number;
}

export const SAPO_HOLES: SapoHole[] = [
  { id: 'sapo', label: 'Boca del sapo', points: 1000, x: 0, z: 0, r: 0.2 },
  { id: 'vieja', label: 'La vieja', points: 500, x: 0, z: -0.72, r: 0.2 },
  { id: 'molino-i', label: 'Molino izquierdo', points: 400, x: -0.68, z: -0.38, r: 0.2 },
  { id: 'molino-d', label: 'Molino derecho', points: 400, x: 0.68, z: -0.38, r: 0.2 },
  { id: 'puente-i', label: 'Puente izquierdo', points: 300, x: -0.7, z: 0.32, r: 0.22 },
  { id: 'puente-d', label: 'Puente derecho', points: 300, x: 0.7, z: 0.32, r: 0.22 },
  { id: 'ranura-i', label: 'Ranura izquierda', points: 200, x: -0.36, z: 0.68, r: 0.22 },
  { id: 'ranura-d', label: 'Ranura derecha', points: 200, x: 0.36, z: 0.68, r: 0.22 },
  { id: 'base', label: 'Casilla base', points: 100, x: 0, z: 0.7, r: 0.15 },
];

export const SAPO_COINS_PER_ROUND = 12;
export const SAPO_THROW = { startY: 1.2, startZ: 4.2, tableY: 0.9, loft: 3.2, gravity: 9.8 };

export interface SapoThrowInput {
  /** Radianes; positivo hacia la derecha. */
  aim: number;
  /** 0..1 */
  power: number;
}

export interface SapoThrowResult {
  flight: number;
  vx: number;
  vy: number;
  vz: number;
  x: number;
  z: number;
  onTable: boolean;
  hole: SapoHole | null;
  points: number;
}

const SAPO_SPEED = { min: 2.6, range: 4.4 };

export function simulateSapoThrow(input: SapoThrowInput): SapoThrowResult {
  const { startY, startZ, tableY, loft, gravity } = SAPO_THROW;
  const flight = (loft + Math.sqrt(loft * loft + 2 * gravity * (startY - tableY))) / gravity;
  const speed = SAPO_SPEED.min + Math.max(0, Math.min(1, input.power)) * SAPO_SPEED.range;
  const vx = Math.sin(input.aim) * speed;
  const vz = -Math.cos(input.aim) * speed;
  const x = vx * flight;
  const z = startZ + vz * flight;
  const onTable = Math.abs(x) <= 1.15 && Math.abs(z) <= 1.15;
  const hole = SAPO_HOLES.find((h) => Math.hypot(x - h.x, z - h.z) <= h.r) ?? null;
  return { flight, vx, vy: loft, vz, x, z, onTable, hole, points: hole?.points ?? 0 };
}

/** Tiro que caería exactamente en (x, z); base de la puntería del bot. */
export function sapoAimAt(x: number, z: number): SapoThrowInput {
  const { flight } = simulateSapoThrow({ aim: 0, power: 0 });
  const dz = SAPO_THROW.startZ - z;
  return {
    aim: Math.atan2(x, dz),
    power: (Math.hypot(x, dz) / flight - SAPO_SPEED.min) / SAPO_SPEED.range,
  };
}

export function sapoBotThrow(level: number, rng: Rng = Math.random): SapoThrowInput {
  const target = level >= 2 ? SAPO_HOLES[0] : pickWithRng(SAPO_HOLES.slice(0, level === 1 ? 4 : 9), rng);
  const spread = [0.55, 0.35, 0.22][level] ?? 0.35;
  return sapoAimAt(target.x + (rng() - 0.5) * 2 * spread, target.z + (rng() - 0.5) * 2 * spread);
}

/** Pulso de la mano: sin él, con teclado la boca del sapo sería un tiro seguro. */
export const jitterSapo = (t: SapoThrowInput, rng: Rng = Math.random): SapoThrowInput => ({
  aim: t.aim + (rng() - 0.5) * 0.07,
  power: t.power + (rng() - 0.5) * 0.09,
});

// ==================== CACHO / GENERALA ====================

export const CACHO_CATEGORIES = [
  { id: 'balas', name: 'Balas (1)' },
  { id: 'tontos', name: 'Tontos (2)' },
  { id: 'trenes', name: 'Trenes (3)' },
  { id: 'cuadras', name: 'Cuadras (4)' },
  { id: 'quinas', name: 'Quinas (5)' },
  { id: 'senas', name: 'Senas (6)' },
  { id: 'escalera', name: 'Escalera' },
  { id: 'full', name: 'Full' },
  { id: 'poker', name: 'Póker' },
  { id: 'generala', name: 'Generala' },
  { id: 'dormida', name: 'Dormida' },
] as const;
export type CachoCategoryId = (typeof CACHO_CATEGORIES)[number]['id'];
export type CachoSheet = Partial<Record<CachoCategoryId, number>>;

export const rollDice = (dice: number[], held: boolean[], rng: Rng = Math.random): number[] =>
  Array.from({ length: 5 }, (_, i) => (held[i] ? dice[i] : 1 + Math.floor(rng() * 6)));

/** `served`: salió en el primer tiro (+5 en escalera, full y póker; la generala servida es Dormida). */
export function scoreCacho(dice: number[], category: CachoCategoryId, served = false): number {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) counts[d]++;
  const groups = counts.filter(Boolean).sort((a, b) => b - a);
  const faces = ['balas', 'tontos', 'trenes', 'cuadras', 'quinas', 'senas'];
  const face = faces.indexOf(category) + 1;
  if (face > 0) return counts[face] * face;
  const sorted = [...dice].sort((a, b) => a - b).join('');
  const bonus = served ? 5 : 0;
  switch (category) {
    case 'escalera':
      return sorted === '12345' || sorted === '23456' || sorted === '13456' ? 20 + bonus : 0;
    case 'full':
      return groups[0] === 3 && groups[1] === 2 ? 30 + bonus : 0;
    case 'poker':
      return groups[0] >= 4 ? 40 + bonus : 0;
    case 'generala':
      return groups[0] === 5 ? 50 : 0;
    case 'dormida':
      return groups[0] === 5 && served ? 100 : 0;
    default:
      return 0;
  }
}

export const cachoTotal = (sheet: CachoSheet): number => Object.values(sheet).reduce((a, b) => a + (b ?? 0), 0);

export function cachoBotHolds(dice: number[]): boolean[] {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) counts[d]++;
  const sorted = [...dice].sort((a, b) => a - b).join('');
  if (sorted === '12345' || sorted === '23456' || sorted === '13456') return [true, true, true, true, true];
  let best = 6;
  for (let f = 5; f >= 1; f--) if (counts[f] > counts[best]) best = f;
  const pairs = counts.flatMap((c, f) => (c >= 2 ? [f] : []));
  return dice.map((d) => (pairs.length >= 2 ? pairs.includes(d) : d === best));
}

/** Mejor casilla libre: puntos obtenidos frente a lo que se sacrificaría. */
export function cachoBotCategory(dice: number[], sheet: CachoSheet, served: boolean): CachoCategoryId {
  const par: Record<CachoCategoryId, number> = {
    balas: 2, tontos: 5, trenes: 8, cuadras: 11, quinas: 14, senas: 17,
    escalera: 14, full: 18, poker: 18, generala: 12, dormida: 4,
  };
  const free = CACHO_CATEGORIES.map((c) => c.id).filter((id) => sheet[id] === undefined);
  const value = (id: CachoCategoryId): number => scoreCacho(dice, id, served) - par[id];
  return free.sort((a, b) => value(b) - value(a))[0];
}

// ==================== BATALLA NAVAL ====================

export const NAVAL_SIZE = 10;
export const NAVAL_FLEET = [
  { name: 'Portaaviones', len: 5 },
  { name: 'Acorazado', len: 4 },
  { name: 'Crucero', len: 3 },
  { name: 'Submarino', len: 3 },
  { name: 'Destructor', len: 2 },
] as const;

export interface NavalShip {
  name: string;
  cells: number[];
}

export interface NavalBoard {
  ships: NavalShip[];
  shots: number[];
}

export const createNavalBoard = (): NavalBoard => ({ ships: [], shots: [] });

export function shipCells(start: number, len: number, horizontal: boolean): number[] | null {
  const r = Math.floor(start / NAVAL_SIZE);
  const c = start % NAVAL_SIZE;
  if ((horizontal ? c : r) + len > NAVAL_SIZE) return null;
  return Array.from({ length: len }, (_, i) => start + i * (horizontal ? 1 : NAVAL_SIZE));
}

export function placeShip(board: NavalBoard, start: number, horizontal: boolean): boolean {
  const spec = NAVAL_FLEET[board.ships.length];
  if (!spec) return false;
  const cells = shipCells(start, spec.len, horizontal);
  if (!cells || cells.some((c) => board.ships.some((s) => s.cells.includes(c)))) return false;
  board.ships.push({ name: spec.name, cells });
  return true;
}

export function autoPlaceFleet(rng: Rng = Math.random): NavalBoard {
  const board = createNavalBoard();
  while (board.ships.length < NAVAL_FLEET.length) {
    placeShip(board, Math.floor(rng() * 100), rng() < 0.5);
  }
  return board;
}

export const isSunk = (board: NavalBoard, ship: NavalShip): boolean =>
  ship.cells.every((c) => board.shots.includes(c));

export const fleetSunk = (board: NavalBoard): boolean =>
  board.ships.length > 0 && board.ships.every((s) => isSunk(board, s));

export type ShotResult = 'water' | 'hit' | 'sunk' | 'repeat';

export function fireAt(board: NavalBoard, cell: number): ShotResult {
  if (cell < 0 || cell >= 100 || board.shots.includes(cell)) return 'repeat';
  board.shots.push(cell);
  const ship = board.ships.find((s) => s.cells.includes(cell));
  if (!ship) return 'water';
  return isSunk(board, ship) ? 'sunk' : 'hit';
}

/** Caza y objetivo: remata impactos abiertos; si no hay, dispara en damero. Nunca repite celda. */
export function navalBotShot(board: NavalBoard, level: number, rng: Rng = Math.random): number {
  const free = (c: number): boolean => !board.shots.includes(c);
  const all = Array.from({ length: 100 }, (_, i) => i).filter(free);
  if (level === 0 && rng() < 0.5) return pickWithRng(all, rng);

  const open = board.shots.filter((c) => {
    const ship = board.ships.find((s) => s.cells.includes(c));
    return ship && !isSunk(board, ship);
  });
  const neighbors = (c: number): number[] => {
    const r = Math.floor(c / 10);
    const col = c % 10;
    const out: number[] = [];
    if (r > 0) out.push(c - 10);
    if (r < 9) out.push(c + 10);
    if (col > 0) out.push(c - 1);
    if (col < 9) out.push(c + 1);
    return out;
  };
  const targets = open.flatMap((c) => neighbors(c).filter(free));
  const aligned = targets.filter((t) =>
    open.some((h) => neighbors(t).includes(h) && open.includes(h + (h - t)))
  );
  if (aligned.length) return pickWithRng(aligned, rng);
  if (targets.length) return pickWithRng(targets, rng);
  const parity = all.filter((c) => (Math.floor(c / 10) + c) % 2 === 0);
  return pickWithRng(level > 0 && parity.length ? parity : all, rng);
}

// ==================== CONECTA 4 ====================

export const C4_COLS = 7;
export const C4_ROWS = 6;
/** board[row * 7 + col]; fila 0 arriba. 0 vacío, 1 y 2 jugadores. */
export type C4Board = number[];

export const createC4Board = (): C4Board => new Array<number>(C4_COLS * C4_ROWS).fill(0);

export function c4DropRow(board: C4Board, col: number): number {
  if (col < 0 || col >= C4_COLS) return -1;
  for (let r = C4_ROWS - 1; r >= 0; r--) if (!board[r * C4_COLS + col]) return r;
  return -1;
}

const C4_LINES: number[][] = (() => {
  const lines: number[][] = [];
  for (let r = 0; r < C4_ROWS; r++) {
    for (let c = 0; c < C4_COLS; c++) {
      for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        const er = r + dr * 3;
        const ec = c + dc * 3;
        if (er < C4_ROWS && ec >= 0 && ec < C4_COLS) {
          lines.push([0, 1, 2, 3].map((i) => (r + dr * i) * C4_COLS + c + dc * i));
        }
      }
    }
  }
  return lines;
})();

export function c4Winner(board: C4Board): { player: number; line: number[] } | null {
  for (const line of C4_LINES) {
    const p = board[line[0]];
    if (p && line.every((i) => board[i] === p)) return { player: p, line };
  }
  return null;
}

export const c4Full = (board: C4Board): boolean => board.slice(0, C4_COLS).every(Boolean);

function c4Score(board: C4Board, me: number): number {
  let score = 0;
  for (let r = 0; r < C4_ROWS; r++) if (board[r * C4_COLS + 3] === me) score += 3;
  for (const line of C4_LINES) {
    let mine = 0;
    let theirs = 0;
    for (const i of line) {
      if (board[i] === me) mine++;
      else if (board[i]) theirs++;
    }
    if (!theirs) score += mine === 3 ? 12 : mine === 2 ? 3 : 0;
    if (!mine) score -= theirs === 3 ? 14 : theirs === 2 ? 3 : 0;
  }
  return score;
}

const C4_ORDER = [3, 2, 4, 1, 5, 0, 6];

function c4Search(board: C4Board, depth: number, alpha: number, beta: number, turn: number, me: number): number {
  const win = c4Winner(board);
  if (win) return win.player === me ? 100000 + depth : -100000 - depth;
  if (c4Full(board)) return 0;
  if (depth === 0) return c4Score(board, me);
  const maximizing = turn === me;
  let best = maximizing ? -Infinity : Infinity;
  for (const col of C4_ORDER) {
    const row = c4DropRow(board, col);
    if (row < 0) continue;
    board[row * C4_COLS + col] = turn;
    const value = c4Search(board, depth - 1, alpha, beta, 3 - turn, me);
    board[row * C4_COLS + col] = 0;
    if (maximizing) {
      best = Math.max(best, value);
      alpha = Math.max(alpha, value);
    } else {
      best = Math.min(best, value);
      beta = Math.min(beta, value);
    }
    if (alpha >= beta) break;
  }
  return best;
}

/** Minimax alfa-beta. level 0..2 = profundidad 2, 4, 6. */
export function c4BotMove(board: C4Board, player: number, level: number): number {
  const depth = [2, 4, 6][level] ?? 4;
  const work = [...board];
  let bestCol = -1;
  let best = -Infinity;
  for (const col of C4_ORDER) {
    const row = c4DropRow(work, col);
    if (row < 0) continue;
    work[row * C4_COLS + col] = player;
    const value = c4Search(work, depth - 1, -Infinity, Infinity, 3 - player, player);
    work[row * C4_COLS + col] = 0;
    if (value > best) {
      best = value;
      bestCol = col;
    }
  }
  return bestCol;
}

// ==================== DOMINÓ DOBLE 6 ====================

export type DominoTile = [number, number];
export type DominoSide = 'left' | 'right';

export interface DominoState {
  hands: DominoTile[][];
  pool: DominoTile[];
  /** Fichas ya orientadas de izquierda a derecha. */
  chain: DominoTile[];
  turn: number;
  passes: number;
  winner: number | null;
  /** true si la mano terminó trancada. */
  blocked: boolean;
}

export function createDominoSet(): DominoTile[] {
  const tiles: DominoTile[] = [];
  for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) tiles.push([a, b]);
  return tiles;
}

export const dominoPips = (hand: DominoTile[]): number => hand.reduce((s, [a, b]) => s + a + b, 0);

export function createDominoState(players: number, rng: Rng = Math.random): DominoState {
  const pool = shuffleWithRng(createDominoSet(), rng);
  const hands = Array.from({ length: players }, () => pool.splice(0, 7));
  // Sale quien tenga el doble más alto.
  let turn = 0;
  let best = -1;
  hands.forEach((hand, i) => {
    for (const [a, b] of hand) {
      if (a === b && a > best) {
        best = a;
        turn = i;
      }
    }
  });
  return { hands, pool, chain: [], turn, passes: 0, winner: null, blocked: false };
}

export const dominoEnds = (s: DominoState): [number, number] | null =>
  s.chain.length ? [s.chain[0][0], s.chain[s.chain.length - 1][1]] : null;

export function dominoSides(s: DominoState, tile: DominoTile): DominoSide[] {
  const ends = dominoEnds(s);
  if (!ends) return ['right'];
  const sides: DominoSide[] = [];
  if (tile.includes(ends[0])) sides.push('left');
  if (tile.includes(ends[1])) sides.push('right');
  return sides;
}

export const dominoHasMove = (s: DominoState, seat = s.turn): boolean =>
  s.hands[seat].some((t) => dominoSides(s, t).length > 0);

export function playDomino(s: DominoState, index: number, side: DominoSide): boolean {
  if (s.winner !== null) return false;
  const hand = s.hands[s.turn];
  const tile = hand[index];
  if (!tile || !dominoSides(s, tile).includes(side)) return false;
  const [a, b] = tile;
  const ends = dominoEnds(s);
  if (!ends) s.chain.push([a, b]);
  else if (side === 'left') s.chain.unshift(b === ends[0] ? [a, b] : [b, a]);
  else s.chain.push(a === ends[1] ? [a, b] : [b, a]);
  hand.splice(index, 1);
  s.passes = 0;
  if (!hand.length) s.winner = s.turn;
  else s.turn = (s.turn + 1) % s.hands.length;
  return true;
}

export function drawDomino(s: DominoState): boolean {
  if (s.winner !== null || dominoHasMove(s) || !s.pool.length) return false;
  s.hands[s.turn].push(s.pool.pop() as DominoTile);
  return true;
}

/** Pasar solo es legal sin jugada y sin pozo. Si todos pasan: tranca, gana la menor suma. */
export function passDomino(s: DominoState): boolean {
  if (s.winner !== null || dominoHasMove(s) || s.pool.length) return false;
  s.passes++;
  if (s.passes >= s.hands.length) {
    const sums = s.hands.map(dominoPips);
    s.winner = sums.indexOf(Math.min(...sums));
    s.blocked = true;
  } else {
    s.turn = (s.turn + 1) % s.hands.length;
  }
  return true;
}

export function dominoBotMove(
  s: DominoState,
  level: number,
  rng: Rng = Math.random
): { index: number; side: DominoSide } | null {
  const hand = s.hands[s.turn];
  const moves = hand.flatMap((tile, index) => dominoSides(s, tile).map((side) => ({ index, side })));
  if (!moves.length) return null;
  if (level === 0) return pickWithRng(moves, rng);
  const value = ({ index }: { index: number }): number => {
    const [a, b] = hand[index];
    const support = level > 1 ? hand.filter((t, i) => i !== index && (t.includes(a) || t.includes(b))).length : 0;
    return a + b + (a === b ? 4 : 0) + support * 2;
  };
  return moves.sort((x, y) => value(y) - value(x))[0];
}

// ==================== JENGA (física con cannon-es) ====================

export const JENGA_LEVELS = 18;
// Proporciones de un bloque real: largo igual a tres anchos.
export const JENGA_BLOCK = { w: 1, h: 0.6, l: 3 };

export interface JengaBlock {
  id: number;
  level: number;
  slot: number;
  body: CANNON.Body;
}

export interface JengaWorld {
  world: CANNON.World;
  blocks: JengaBlock[];
  topLevel: number;
  /** Bloques del piso superior en construcción (1..3). */
  topCount: number;
}

export function jengaSlotPose(level: number, slot: number): { x: number; y: number; z: number; yaw: number } {
  const alongZ = level % 2 === 0;
  const offset = (slot - 1) * JENGA_BLOCK.w;
  return {
    x: alongZ ? offset : 0,
    y: JENGA_BLOCK.h * (level + 0.5),
    z: alongZ ? 0 : offset,
    yaw: alongZ ? 0 : Math.PI / 2,
  };
}

export function createJengaWorld(): JengaWorld {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -28, 0), allowSleep: true });
  (world.solver as CANNON.GSSolver).iterations = 20;
  const wood = new CANNON.Material('wood');
  world.addContactMaterial(new CANNON.ContactMaterial(wood, wood, { friction: 0.55, restitution: 0 }));
  const floor = new CANNON.Body({ mass: 0, shape: new CANNON.Plane(), material: wood });
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(floor);

  // La caja es 1 % más angosta para que los vecinos no se empujen al nacer.
  const shape = new CANNON.Box(
    new CANNON.Vec3((JENGA_BLOCK.w / 2) * 0.99, JENGA_BLOCK.h / 2, JENGA_BLOCK.l / 2)
  );
  const blocks: JengaBlock[] = [];
  for (let level = 0; level < JENGA_LEVELS; level++) {
    for (let slot = 0; slot < 3; slot++) {
      const pose = jengaSlotPose(level, slot);
      const body = new CANNON.Body({ mass: 1, shape, material: wood, linearDamping: 0.08, angularDamping: 0.08 });
      body.position.set(pose.x, pose.y, pose.z);
      body.quaternion.setFromEuler(0, pose.yaw, 0);
      body.sleepSpeedLimit = 0.15;
      body.sleepTimeLimit = 0.4;
      world.addBody(body);
      body.sleep();
      blocks.push({ id: level * 3 + slot, level, slot, body });
    }
  }
  return { world, blocks, topLevel: JENGA_LEVELS - 1, topCount: 3 };
}

export function wakeJenga(j: JengaWorld): void {
  for (const b of j.blocks) b.body.wakeUp();
}

export const stepJenga = (j: JengaWorld, dt: number): void => {
  j.world.step(1 / 120, dt, 8);
};

/** Solo se puede sacar por debajo del último piso completo. */
export function canExtractJenga(j: JengaWorld, id: number): boolean {
  const b = j.blocks[id];
  const topFull = j.topCount === 3 ? j.topLevel : j.topLevel - 1;
  return Boolean(b) && b.level < topFull;
}

export function jengaAxis(j: JengaWorld, id: number): { x: number; z: number } {
  const v = j.blocks[id].body.quaternion.vmult(new CANNON.Vec3(0, 0, 1));
  const len = Math.hypot(v.x, v.z) || 1;
  return { x: v.x / len, z: v.z / len };
}

// shortcut: el arrastre es visual y el bloque sale del mundo de golpe (un cuerpo cinemático cortaba
// la torre porque cannon-es no escala la fricción con el peso); simular roce exige otro motor.
/** Saca el bloque de la simulación mientras el jugador lo lleva en la mano. */
export function pullJengaBlock(j: JengaWorld, id: number): void {
  j.world.removeBody(j.blocks[id].body);
  wakeJenga(j);
}

/** Coloca el bloque extraído en el siguiente hueco superior. */
export function placeJengaOnTop(j: JengaWorld, id: number): void {
  const block = j.blocks[id];
  if (j.topCount === 3) {
    j.topLevel++;
    j.topCount = 0;
  }
  block.level = j.topLevel;
  // Orden centro, izquierda, derecha para no desbalancear.
  block.slot = [1, 0, 2][j.topCount];
  j.topCount++;
  const pose = jengaSlotPose(block.level, block.slot);
  const body = block.body;
  body.position.set(pose.x, pose.y + 0.01, pose.z);
  body.quaternion.setFromEuler(0, pose.yaw, 0);
  body.velocity.setZero();
  body.angularVelocity.setZero();
  if (!j.world.bodies.includes(body)) j.world.addBody(body);
  wakeJenga(j);
}

/** Colapso real: algún bloque cayó bastante por debajo de su piso o salió despedido. */
export function jengaCollapsed(j: JengaWorld, heldId: number | null = null): boolean {
  return j.blocks.some((b) => {
    if (b.id === heldId) return false;
    const pose = jengaSlotPose(b.level, b.slot);
    return (
      pose.y - b.body.position.y > JENGA_BLOCK.h * 0.7 ||
      Math.hypot(b.body.position.x, b.body.position.z) > 3.4
    );
  });
}

/** Riesgo 0..1 de sacar un bloque: dejar un piso con un solo lado lo tumba. */
export function jengaRisk(j: JengaWorld, id: number): number {
  const b = j.blocks[id];
  const mates = j.blocks.filter((o) => o.level === b.level && o.id !== id && j.world.bodies.includes(o.body));
  if (mates.length === 0) return 1;
  if (mates.length === 1) return mates[0].slot === 1 ? 0.3 : 1;
  const base = b.slot === 1 ? 0.03 : 0.08;
  return Math.min(1, base + (1 - b.level / j.topLevel) * 0.08);
}

export function jengaBotPick(j: JengaWorld, level: number, rng: Rng = Math.random): number {
  const options = j.blocks.filter((b) => canExtractJenga(j, b.id));
  const sorted = shuffleWithRng(options, rng).sort((a, b) => jengaRisk(j, a.id) - jengaRisk(j, b.id));
  const reach = [Math.ceil(sorted.length * 0.8), 12, 3][level] ?? 12;
  return sorted[Math.floor(rng() * Math.min(reach, sorted.length))].id;
}

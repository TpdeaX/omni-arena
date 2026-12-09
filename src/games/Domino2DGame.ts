import { synthAudio } from '../audio/SynthAudio';
import { btn, PassAndPlayGame } from './tabletop/PassAndPlayShell';
import {
  createDominoState,
  dominoBotMove,
  dominoEnds,
  dominoHasMove,
  dominoPips,
  DominoSide,
  dominoSides,
  DominoState,
  DominoTile,
  drawDomino,
  passDomino,
  playDomino,
} from './tabletop/ClassicBoardEngines';

const PIPS: number[][] = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const half = (value: number, dx: number): string =>
  PIPS[value]
    .map((p) => `<circle cx="${dx + 8 + (p % 3) * 10}" cy="${8 + Math.floor(p / 3) * 10}" r="3.2"/>`)
    .join('');
const tileSvg = ([a, b]: DominoTile): string =>
  `<svg viewBox="0 0 72 36" aria-hidden="true"><rect x="1" y="1" width="70" height="34" rx="6"/><line x1="36" y1="5" x2="36" y2="31"/>${half(a, 0)}${half(b, 36)}</svg>`;

export class Domino2DGame extends PassAndPlayGame {
  private state!: DominoState;
  private chosen: number | null = null;
  private message = '';

  constructor() {
    super({
      id: 'domino2d',
      title: 'Dominó doble 6',
      accent: '#334155',
      goal: 'Coloca todas tus fichas primero o gana la tranca con menos puntos. Entrena memoria y conteo.',
      tutorial: [
        'Sale quien tiene el doble más alto. Cada ficha debe coincidir con un extremo de la cadena.',
        'Si tu ficha encaja en los dos extremos, elige izquierda o derecha.',
        'Sin jugada: roba del pozo; si está vacío, pasa.',
        'Si todos pasan hay tranca y gana quien sume menos puntos en la mano.',
      ],
      minPlayers: 2,
      maxPlayers: 4,
      bots: ['Bot Tito', 'Bot Chela', 'Bot Beto'],
      soloLabel: 'Solitario vs bots',
      controls: [
        { keys: ['1-9'], touch: 'Toca la ficha', action: 'Elegir ficha', tone: 'primary' },
        { keys: ['←', '→'], touch: 'Botones de extremo', action: 'Elegir extremo' },
        { keys: ['D', 'P'], touch: 'Robar / Pasar', action: 'Sin jugada' },
      ],
      axis: 'logic',
    });
  }

  protected startMatch(): void {
    this.state = createDominoState(this.players.length);
    this.message = 'Empieza la mano.';
    this.nextTurn();
  }

  protected activeSeat(): number {
    return this.state?.turn ?? -1;
  }

  private nextTurn(): void {
    this.chosen = null;
    if (this.state.winner !== null) return this.finishHand();
    const seat = this.state.turn;
    if (this.isBot(seat)) {
      this.render();
      this.after(1, () => this.botTurn());
    } else {
      this.curtain(seat, this.message, () => this.render());
    }
  }

  private botTurn(): void {
    const s = this.state;
    const name = this.players[s.turn];
    let drawn = 0;
    while (drawDomino(s)) drawn++;
    const move = dominoBotMove(s, this.level);
    if (move) {
      const [a, b] = s.hands[s.turn][move.index];
      playDomino(s, move.index, move.side);
      synthAudio.playNoiseBurst(0.05, 0.3, 1500);
      this.message = `${name}${drawn ? ` robó ${drawn} y` : ''} jugó ${a}-${b}.`;
    } else {
      passDomino(s);
      this.message = `${name}${drawn ? ` robó ${drawn} y` : ''} pasó.`;
    }
    this.nextTurn();
  }

  private finishHand(): void {
    const s = this.state;
    const winner = s.winner as number;
    this.scores[winner] += s.hands.reduce((sum, h, i) => (i === winner ? sum : sum + dominoPips(h)), 0);
    const left = s.hands.map((h, i) => `${this.players[i]} ${dominoPips(h)}`).join(', ');
    this.endMatch([winner], s.blocked ? `Tranca. Puntos en mano: ${left}.` : 'Dominó: colocó todas sus fichas.');
  }

  private play(index: number, side: DominoSide): void {
    const s = this.state;
    const tile = s.hands[s.turn][index];
    if (!tile) return;
    const name = this.players[s.turn];
    if (!playDomino(s, index, side)) return;
    synthAudio.playNoiseBurst(0.05, 0.3, 1500);
    this.message = `${name} jugó ${tile[0]}-${tile[1]}.`;
    this.nextTurn();
  }

  private choose(index: number): void {
    const tile = this.state.hands[this.state.turn][index];
    if (!tile) return;
    const sides = dominoSides(this.state, tile);
    if (!sides.length) return;
    const ends = dominoEnds(this.state);
    if (sides.length === 1 || (ends && ends[0] === ends[1])) return this.play(index, sides[sides.length - 1]);
    this.chosen = index;
    this.render();
  }

  protected action(act: string, arg: string): void {
    const s = this.state;
    if (this.isBot(s.turn)) return;
    if (act === 'tile') this.choose(Number(arg));
    else if (act === 'side' && this.chosen !== null) this.play(this.chosen, arg as DominoSide);
    else if (act === 'draw' && drawDomino(s)) {
      synthAudio.dash();
      this.render();
    } else if (act === 'pass') {
      const name = this.players[s.turn];
      if (passDomino(s)) {
        this.message = `${name} pasó.`;
        this.nextTurn();
      }
    }
  }

  protected key(e: KeyboardEvent): void {
    const n = Number(e.key);
    const key = e.key.toLowerCase();
    if (n >= 1) this.action('tile', String(n - 1));
    else if (key === 'arrowleft') this.action('side', 'left');
    else if (key === 'arrowright') this.action('side', 'right');
    else if (key === 'd') this.action('draw', '');
    else if (key === 'p') this.action('pass', '');
  }

  protected view(): string {
    const s = this.state;
    const me = this.mode === 'solo' ? 0 : s.turn;
    const mine = s.turn === me;
    const ends = dominoEnds(s);
    const stuck = !dominoHasMove(s);
    const rivals = s.hands
      .map((h, i) => (i === me ? '' : `<li class="${i === s.turn ? 'is-turn' : ''}">${this.name(i)}: ${h.length} fichas</li>`))
      .join('');
    const hand = s.hands[me]
      .map(
        (t, i) =>
          `<button type="button" class="oa-domino-tile${i === this.chosen ? ' is-chosen' : ''}" data-act="tile" data-arg="${i}" aria-label="Ficha ${t[0]} y ${t[1]}"${
            mine && dominoSides(s, t).length ? '' : ' disabled'
          }>${tileSvg(t)}</button>`
      )
      .join('');

    return `
      <p class="oa-party-status">${this.message}</p>
      <ul class="oa-party-chips">${rivals}<li>Pozo: ${s.pool.length}</li></ul>
      <p class="oa-domino-ends">${
        ends ? `<span>Extremo izquierdo: <strong>${ends[0]}</strong></span><span>Extremo derecho: <strong>${ends[1]}</strong></span>` : 'Mesa vacía'
      }</p>
      <div class="oa-domino-chain">${s.chain.map((t) => `<span class="oa-domino-tile" aria-label="${t[0]}-${t[1]}">${tileSvg(t)}</span>`).join('')}</div>
      <p class="oa-party-help">${mine ? 'Toca una ficha resaltada para colocarla.' : `Turno de ${this.name(s.turn)}…`}</p>
      ${
        this.chosen === null
          ? ''
          : `<div class="oa-party-actions">${btn('side', 'Poner a la izquierda', { arg: 'left' })}${btn('side', 'Poner a la derecha', { arg: 'right' })}</div>`
      }
      <div class="oa-domino-hand">${hand}</div>
      <div class="oa-party-actions">
        ${btn('draw', 'Robar del pozo (D)', { disabled: !mine || !stuck || !s.pool.length })}
        ${btn('pass', 'Pasar (P)', { disabled: !mine || !stuck || s.pool.length > 0 })}
      </div>`;
  }
}

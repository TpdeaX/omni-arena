import { synthAudio } from '../audio/SynthAudio';
import { btn, PassAndPlayGame } from './tabletop/PassAndPlayShell';
import {
  CACHO_CATEGORIES,
  cachoBotCategory,
  cachoBotHolds,
  CachoCategoryId,
  CachoSheet,
  cachoTotal,
  rollDice,
  scoreCacho,
} from './tabletop/ClassicBoardEngines';

const PIPS: number[][] = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const dieSvg = (value: number): string =>
  `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="9"/>${PIPS[value]
    .map((p) => `<circle cx="${12 + (p % 3) * 12}" cy="${12 + Math.floor(p / 3) * 12}" r="4"/>`)
    .join('')}</svg>`;

const CUP =
  '<svg class="oa-cacho-cup" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><path d="M14 10h36l-5 46H19z"/><path d="M16 22h32M18 44h28"/></svg>';

export class CachoPeruano2DGame extends PassAndPlayGame {
  private sheets: CachoSheet[] = [];
  private dice = [1, 2, 3, 4, 5];
  private held = [false, false, false, false, false];
  private rolls = 0;
  private turn = 0;
  private rolling = false;
  private message = '';

  constructor() {
    super({
      id: 'cacho2d',
      title: 'Cacho Peruano',
      accent: '#7c2d12',
      goal: 'Llena tus 11 casillas con la mayor suma. Entrena cálculo de probabilidad y decisión bajo azar.',
      tutorial: [
        'Agita el cubilete: tienes hasta 3 tiros por turno.',
        'Toca un dado para guardarlo; los demás vuelven al cubilete.',
        'Anota en una casilla libre. Si nada encaja, tacha una con 0.',
        'Escalera, full y póker en el primer tiro suman 5 extra. Cinco iguales a la primera es Dormida (100).',
      ],
      minPlayers: 2,
      maxPlayers: 4,
      bots: ['Bot Don Lucho'],
      soloLabel: 'Solitario vs bot',
      controls: [
        { keys: ['R', 'Espacio'], touch: 'Agitar cubilete', action: 'Tirar', tone: 'primary' },
        { keys: ['1-5'], touch: 'Toca el dado', action: 'Guardar dado' },
        { keys: ['Tab', 'Enter'], touch: 'Toca la casilla', action: 'Anotar' },
      ],
      axis: 'logic',
      scoreLabel: 'pts',
    });
  }

  protected startMatch(): void {
    this.sheets = this.players.map(() => ({}));
    this.turn = 0;
    this.beginTurn('Agita el cubilete para empezar.');
  }

  protected activeSeat(): number {
    return this.turn;
  }

  private beginTurn(message: string): void {
    this.rolls = 0;
    this.rolling = false;
    this.held = [false, false, false, false, false];
    this.message = message;
    this.render();
    if (this.isBot(this.turn)) this.after(0.8, () => this.roll());
  }

  private roll(): void {
    if (this.rolls >= 3 || this.rolling) return;
    this.rolling = true;
    synthAudio.playNoiseBurst(0.35, 0.2, 1800);
    this.render();
    this.after(0.45, () => {
      this.rolling = false;
      this.dice = rollDice(this.dice, this.held);
      this.rolls++;
      synthAudio.playNoiseBurst(0.08, 0.25, 900);
      this.render();
      if (this.isBot(this.turn)) this.after(0.9, () => this.botDecide());
    });
  }

  private botDecide(): void {
    const holds = cachoBotHolds(this.dice);
    if (this.rolls < 3 && !holds.every(Boolean)) {
      this.held = holds;
      this.render();
      this.after(0.5, () => this.roll());
      return;
    }
    this.record(cachoBotCategory(this.dice, this.sheets[this.turn], this.rolls === 1));
  }

  private record(category: CachoCategoryId): void {
    const sheet = this.sheets[this.turn];
    if (!this.rolls || this.rolling || sheet[category] !== undefined) return;
    const points = scoreCacho(this.dice, category, this.rolls === 1);
    sheet[category] = points;
    this.scores[this.turn] = cachoTotal(sheet);
    if (points) synthAudio.pickup();
    const label = CACHO_CATEGORIES.find((c) => c.id === category)!.name;
    const message = `${this.players[this.turn]} anotó ${points} en ${label}.`;

    if (this.sheets.every((s) => Object.keys(s).length === CACHO_CATEGORIES.length)) {
      const best = Math.max(...this.scores);
      const winners = this.scores.flatMap((s, i) => (s === best ? [i] : []));
      this.endMatch(winners.length === this.players.length ? [] : winners, 'Todas las casillas están llenas.');
      return;
    }
    this.turn = (this.turn + 1) % this.players.length;
    this.beginTurn(message);
  }

  private toggle(i: number): void {
    if (!this.rolls || this.rolls >= 3 || this.rolling) return;
    this.held[i] = !this.held[i];
    this.render();
  }

  protected action(act: string, arg: string): void {
    if (this.isBot(this.turn)) return;
    if (act === 'roll') this.roll();
    else if (act === 'die') this.toggle(Number(arg));
    else if (act === 'score') this.record(arg as CachoCategoryId);
  }

  protected key(e: KeyboardEvent): void {
    if (this.isBot(this.turn)) return;
    const n = Number(e.key);
    if (e.key === ' ' || e.key.toLowerCase() === 'r') {
      e.preventDefault();
      this.roll();
    } else if (n >= 1 && n <= 5) this.toggle(n - 1);
  }

  protected view(): string {
    const bot = this.isBot(this.turn);
    const dice = this.dice
      .map(
        (d, i) =>
          `<button type="button" class="oa-cacho-die${this.held[i] ? ' is-held' : ''}" data-act="die" data-arg="${i}" aria-pressed="${this.held[i]}" aria-label="Dado ${i + 1}: ${d}${this.held[i] ? ', guardado' : ''}"${
            bot || !this.rolls || this.rolls >= 3 ? ' disabled' : ''
          }>${this.rolls ? dieSvg(d) : dieSvg(1)}<small>${this.held[i] ? 'Guardado' : 'Libre'}</small></button>`
      )
      .join('');
    const rows = CACHO_CATEGORIES.map((c) => {
      const cells = this.sheets
        .map((sheet, p) => {
          if (sheet[c.id] !== undefined) return `<span>${sheet[c.id]}</span>`;
          if (p === this.turn && this.rolls && !this.rolling && !bot) {
            const pts = scoreCacho(this.dice, c.id, this.rolls === 1);
            return `<button type="button" data-act="score" data-arg="${c.id}" aria-label="Anotar ${pts} en ${c.name}">+${pts}</button>`;
          }
          return '<span class="is-empty">·</span>';
        })
        .join('');
      return `<li><b>${c.name}</b>${cells}</li>`;
    }).join('');

    return `
      <p class="oa-party-status">${this.message}</p>
      <div class="oa-cacho-tray${this.rolling ? ' is-rolling' : ''}">${CUP}<div class="oa-cacho-dice">${dice}</div></div>
      <div class="oa-party-actions">
        ${btn('roll', `Agitar cubilete (${3 - this.rolls} restantes)`, { cls: 'oa-btn-primary', disabled: bot || this.rolls >= 3 || this.rolling })}
      </div>
      <p class="oa-party-help">${
        this.rolls ? 'Toca un dado para guardarlo, o toca un número con + para anotar.' : `Turno de ${this.name(this.turn)}.`
      }</p>
      <ul class="oa-cacho-sheet" style="--seats:${this.players.length}">
        <li class="is-head"><b>Casilla</b>${this.players.map((_, i) => `<span>${this.name(i)}</span>`).join('')}</li>
        ${rows}
      </ul>`;
  }
}

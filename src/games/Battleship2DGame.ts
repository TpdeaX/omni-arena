import { synthAudio } from '../audio/SynthAudio';
import { GameContext } from '../types';
import { btn, PassAndPlayGame } from './tabletop/PassAndPlayShell';
import {
  autoPlaceFleet,
  createNavalBoard,
  fireAt,
  fleetSunk,
  isSunk,
  NAVAL_FLEET,
  NavalBoard,
  navalBotShot,
  placeShip,
  shipCells,
} from './tabletop/ClassicBoardEngines';

const COLS = 'ABCDEFGHIJ';
const cellName = (c: number): string => `${COLS[c % 10]}${Math.floor(c / 10) + 1}`;

type Step = 'place' | 'fire' | 'result';

export class Battleship2DGame extends PassAndPlayGame {
  private boards: NavalBoard[] = [];
  private step: Step = 'place';
  private turn = 0;
  private horizontal = true;
  private message = '';

  constructor() {
    super({
      id: 'battleship2d',
      title: 'Batalla Naval',
      accent: '#0369a1',
      goal: 'Hunde la flota rival antes de que hundan la tuya. Entrena deducción espacial.',
      tutorial: [
        'Coloca 5 barcos en tu mar de 10 por 10. Pulsa R para girar antes de colocar.',
        'Por turnos, dispara a una casilla del mar rival: agua, tocado o hundido.',
        'Después de un «tocado», prueba las casillas vecinas para seguir la línea del barco.',
        'En Fiesta aparece una cortina entre turnos: nadie ve el mar del otro.',
      ],
      minPlayers: 2,
      maxPlayers: 2,
      bots: ['Bot Almirante'],
      soloLabel: 'Solitario vs bot',
      controls: [
        { keys: ['R'], touch: 'Girar barco', action: 'Rotar' },
        { keys: ['↑', '↓', '←', '→'], touch: 'Toca la casilla', action: 'Mover cursor' },
        { keys: ['Enter'], touch: 'Toca la casilla', action: 'Colocar o disparar', tone: 'primary' },
      ],
      axis: 'logic',
      scoreLabel: 'impactos',
    });
  }

  public mount(ctx: GameContext): void {
    super.mount(ctx);
    this.panelEl.addEventListener('pointerover', this.onPreview);
    this.panelEl.addEventListener('focusin', this.onPreview);
  }

  private onPreview = (e: Event): void => {
    if (this.screen !== 'play' || this.step !== 'place') return;
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act="cell"]');
    if (!el) return;
    this.panelEl.querySelectorAll('.is-preview, .is-blocked').forEach((n) => n.classList.remove('is-preview', 'is-blocked'));
    const spec = NAVAL_FLEET[this.boards[this.turn].ships.length];
    if (!spec) return;
    const start = Number(el.dataset.arg);
    const cells = shipCells(start, spec.len, this.horizontal);
    const taken = this.boards[this.turn].ships.flatMap((s) => s.cells);
    const ok = cells && !cells.some((c) => taken.includes(c));
    for (const c of cells ?? [start]) {
      this.panelEl.querySelector(`[data-act="cell"][data-arg="${c}"]`)?.classList.add(ok ? 'is-preview' : 'is-blocked');
    }
  };

  protected startMatch(): void {
    this.boards = [createNavalBoard(), this.mode === 'solo' ? autoPlaceFleet() : createNavalBoard()];
    this.horizontal = true;
    this.startPlacing(0);
  }

  protected activeSeat(): number {
    return this.turn;
  }

  private startPlacing(seat: number): void {
    this.turn = seat;
    this.step = 'place';
    this.message = '';
    this.curtain(seat, 'Coloca tu flota sin que miren.', () => this.render());
  }

  private startFiring(seat: number): void {
    this.turn = seat;
    this.step = 'fire';
    if (this.isBot(seat)) {
      this.render();
      this.after(0.9, () => this.shoot(navalBotShot(this.boards[0], this.level)));
      return;
    }
    this.curtain(seat, this.message || 'Empieza la batalla.', () => this.render());
  }

  private finishPlacing(): void {
    if (this.mode === 'party' && this.turn === 0) this.startPlacing(1);
    else {
      this.message = '';
      this.startFiring(0);
    }
  }

  private shoot(cell: number): void {
    const target = this.boards[1 - this.turn];
    const result = fireAt(target, cell);
    if (result === 'repeat') {
      if (!this.isBot(this.turn)) this.toast('Ya disparaste a esa casilla', 'warn');
      return;
    }
    const text = result === 'water' ? 'agua' : result === 'hit' ? '¡tocado!' : '¡hundido!';
    this.message = `${this.players[this.turn]} disparó a ${cellName(cell)}: ${text}`;
    if (result === 'water') synthAudio.playNoiseBurst(0.25, 0.14, 900);
    else {
      synthAudio.damage();
      this.scores[this.turn]++;
      if (result === 'sunk') this.toast('Barco hundido', 'good');
    }
    if (fleetSunk(target)) {
      this.endMatch([this.turn], `Hundió toda la flota en ${target.shots.length} disparos.`);
      return;
    }
    if (this.mode === 'solo') {
      const next = 1 - this.turn;
      if (next === 0) {
        this.turn = 0;
        this.step = 'fire';
        this.render();
      } else this.startFiring(next);
    } else {
      this.step = 'result';
      this.render();
    }
  }

  protected action(act: string, arg: string): void {
    if (this.isBot(this.turn)) return;
    const board = this.boards[this.turn];
    if (act === 'rotate') {
      this.horizontal = !this.horizontal;
      this.render();
    } else if (act === 'auto' && this.step === 'place') {
      this.boards[this.turn] = autoPlaceFleet();
      this.render();
    } else if (act === 'reset' && this.step === 'place') {
      this.boards[this.turn] = createNavalBoard();
      this.render();
    } else if (act === 'ready' && board.ships.length === NAVAL_FLEET.length) this.finishPlacing();
    else if (act === 'cell' && this.step === 'place') {
      if (placeShip(board, Number(arg), this.horizontal)) {
        synthAudio.pickup();
        this.render();
      } else if (board.ships.length < NAVAL_FLEET.length) this.toast('Ahí no entra el barco', 'warn');
    } else if (act === 'cell' && this.step === 'fire') this.shoot(Number(arg));
    else if (act === 'pass' && this.step === 'result') this.startFiring(1 - this.turn);
  }

  protected key(e: KeyboardEvent): void {
    if (e.key.toLowerCase() === 'r' && this.step === 'place') return this.action('rotate', '');
    const delta: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -10, ArrowDown: 10 };
    if (!(e.key in delta)) return;
    e.preventDefault();
    const current = Number((document.activeElement as HTMLElement | null)?.dataset.arg ?? NaN);
    const next = Number.isNaN(current) ? 0 : Math.max(0, Math.min(99, current + delta[e.key]));
    this.panelEl.querySelector<HTMLElement>(`[data-act="cell"][data-arg="${next}"]`)?.focus();
  }

  private grid(board: NavalBoard, opts: { own: boolean; interactive: boolean }): string {
    const cells = Array.from({ length: 100 }, (_, c) => {
      const ship = board.ships.find((s) => s.cells.includes(c));
      const shot = board.shots.includes(c);
      const state = shot ? (ship ? (isSunk(board, ship) ? 'sunk' : 'hit') : 'water') : ship && opts.own ? 'ship' : 'sea';
      const label = { sunk: 'hundido', hit: 'tocado', water: 'agua', ship: 'barco', sea: 'sin disparar' }[state];
      return opts.interactive
        ? `<button type="button" class="is-${state}" data-act="cell" data-arg="${c}" aria-label="${cellName(c)}, ${label}"></button>`
        : `<i class="is-${state}" aria-label="${cellName(c)}, ${label}"></i>`;
    }).join('');
    return `<div class="oa-naval-grid">${cells}</div>`;
  }

  protected view(): string {
    if (this.step === 'place') {
      const board = this.boards[this.turn];
      const spec = NAVAL_FLEET[board.ships.length];
      return `
        <p class="oa-party-status">${this.name(this.turn)}: ${
          spec ? `coloca el ${spec.name} (${spec.len} casillas, ${this.horizontal ? 'horizontal' : 'vertical'})` : 'flota lista'
        }.</p>
        ${this.grid(board, { own: true, interactive: true })}
        <p class="oa-party-help">Toca la casilla donde empieza el barco.</p>
        <div class="oa-party-actions">
          ${btn('rotate', 'Girar (R)')}
          ${btn('auto', 'Colocar al azar')}
          ${btn('reset', 'Borrar', { disabled: !board.ships.length })}
          ${btn('ready', 'Flota lista', { cls: 'oa-btn-primary', disabled: !!spec })}
        </div>`;
    }
    const me = this.mode === 'solo' ? 0 : this.turn;
    const enemy = this.boards[1 - me];
    const left = enemy.ships.filter((s) => !isSunk(enemy, s)).map((s) => s.name);
    const canFire = this.step === 'fire' && this.turn === me;
    return `
      <p class="oa-party-status">${this.message || `Turno de ${this.name(this.turn)}.`}</p>
      <div class="oa-naval-boards">
        <section><h3>Mar rival</h3>${this.grid(enemy, { own: false, interactive: canFire })}
          <p class="oa-party-help">${canFire ? 'Toca una casilla para disparar.' : 'Espera tu turno.'} A flote: ${left.join(', ')}.</p></section>
        <section class="is-own"><h3>Tu flota</h3>${this.grid(this.boards[me], { own: true, interactive: false })}</section>
      </div>
      ${this.step === 'result' ? `<div class="oa-party-actions">${btn('pass', 'Terminar turno', { cls: 'oa-btn-primary' })}</div>` : ''}`;
  }
}

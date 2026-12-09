import { synthAudio } from '../audio/SynthAudio';
import { PassAndPlayGame } from './tabletop/PassAndPlayShell';
import {
  C4_COLS,
  C4_ROWS,
  C4Board,
  c4BotMove,
  c4DropRow,
  c4Full,
  c4Winner,
  createC4Board,
} from './tabletop/ClassicBoardEngines';

const DISC = ['', 'roja', 'amarilla'];

export class Connect42DGame extends PassAndPlayGame {
  private board: C4Board = createC4Board();
  private turn = 0;
  private starter = 0;
  private last = -1;
  private line: number[] = [];
  private cursor = 3;
  private over = false;

  constructor() {
    super({
      id: 'connect4_2d',
      title: 'Conecta 4',
      accent: '#1d4ed8',
      goal: 'Alinea 4 fichas antes que tu rival. Entrena anticipación y lectura de amenazas.',
      tutorial: [
        'Elige una columna: la ficha cae hasta la casilla libre más baja.',
        'Gana quien alinee 4 en horizontal, vertical o diagonal.',
        'Antes de atacar, bloquea cualquier línea rival de 3.',
        'El centro participa en más líneas: dispútalo pronto.',
      ],
      minPlayers: 2,
      maxPlayers: 2,
      bots: ['Bot Minimax'],
      soloLabel: 'Solitario vs bot',
      controls: [
        { keys: ['1-7'], touch: 'Toca la columna', action: 'Soltar ficha', tone: 'primary' },
        { keys: ['←', '→', 'Enter'], touch: 'Toca la columna', action: 'Elegir y soltar' },
      ],
      axis: 'logic',
    });
  }

  protected startMatch(): void {
    this.board = createC4Board();
    this.line = [];
    this.last = -1;
    this.over = false;
    this.turn = this.starter;
    this.starter = 1 - this.starter;
    this.render();
    this.maybeBot();
  }

  protected activeSeat(): number {
    return this.turn;
  }

  private maybeBot(): void {
    if (this.isBot(this.turn)) this.after(0.6, () => this.drop(c4BotMove(this.board, this.turn + 1, this.level)));
  }

  private drop(col: number): void {
    const row = c4DropRow(this.board, col);
    if (this.over || row < 0) return;
    this.last = row * C4_COLS + col;
    this.board[this.last] = this.turn + 1;
    synthAudio.playMidiNote(52 + (C4_ROWS - row) * 3, 0.18, 'marimba');

    const win = c4Winner(this.board);
    if (win || c4Full(this.board)) {
      this.over = true;
      this.line = win?.line ?? [];
      if (win) this.scores[this.turn]++;
      this.render();
      const winner = this.turn;
      // Deja ver la línea ganadora antes del podio.
      this.after(2, () => this.endMatch(win ? [winner] : [], win ? 'Conectó cuatro en línea.' : 'Tablero lleno.'));
      return;
    }
    this.turn = 1 - this.turn;
    this.render();
    this.maybeBot();
  }

  protected action(act: string, arg: string): void {
    if (act === 'col' && !this.isBot(this.turn)) this.drop(Number(arg));
  }

  protected key(e: KeyboardEvent): void {
    const n = Number(e.key);
    if (n >= 1 && n <= C4_COLS) this.action('col', String(n - 1));
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      this.cursor = (this.cursor + (e.key === 'ArrowLeft' ? -1 : 1) + C4_COLS) % C4_COLS;
      this.panelEl.querySelector<HTMLElement>(`[data-arg="${this.cursor}"]`)?.focus();
    }
  }

  protected view(): string {
    const cols = Array.from({ length: C4_COLS }, (_, c) => {
      const cells = Array.from({ length: C4_ROWS }, (_, r) => {
        const i = r * C4_COLS + c;
        const owner = this.board[i];
        const cls = [owner ? `p${owner}` : '', i === this.last ? 'is-last' : '', this.line.includes(i) ? 'is-win' : '']
          .filter(Boolean)
          .join(' ');
        return `<i class="${cls}" style="--row:${r + 1}"></i>`;
      }).join('');
      const full = c4DropRow(this.board, c) < 0;
      const filled = Array.from({ length: C4_ROWS }, (_, r) => DISC[this.board[r * C4_COLS + c]])
        .filter(Boolean)
        .reverse()
        .join(', ');
      return `<button type="button" data-act="col" data-arg="${c}" aria-label="Columna ${c + 1}: ${filled || 'vacía'}"${
        full || this.over || this.isBot(this.turn) ? ' disabled' : ''
      }>${cells}</button>`;
    }).join('');

    return `
      <p class="oa-party-status">${
        this.over
          ? this.line.length
            ? `¡Cuatro en línea de ${this.name(this.turn)}!`
            : 'Empate.'
          : `Turno de ${this.name(this.turn)}, ficha ${DISC[this.turn + 1]}.`
      }</p>
      <div class="oa-c4-board">${cols}</div>
      <p class="oa-party-help">Toca una columna para soltar tu ficha.</p>`;
  }
}

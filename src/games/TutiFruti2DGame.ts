import { synthAudio } from '../audio/SynthAudio';
import { GameContext } from '../types';
import { btn, esc, PassAndPlayGame } from './tabletop/PassAndPlayShell';
import {
  isValidTutiAnswer,
  scoreTuti,
  spinLetter,
  TUTI_CATEGORIES,
  TUTI_LETTERS,
  tutiBotAnswers,
} from './tabletop/PartyDeckEngine';

const EXAMPLES = ['Rosa', 'Quispe', 'Tacna', 'Vicuña', 'Lúcuma', 'Escoba', 'Turquesa'];

type Step = 'spin' | 'write' | 'review';

export class TutiFruti2DGame extends PassAndPlayGame {
  private step: Step = 'spin';
  private round = 1;
  private letter = 'A';
  private used: string[] = [];
  private writer = 0;
  private sheets: string[][] = [];
  private rejected = new Set<string>();
  private totals: number[] = [];
  private timeLeft = 0;
  private spin = 0;

  constructor() {
    super({
      id: 'tutifruti2d',
      title: 'Tuti Fruti',
      accent: '#c2410c',
      goal: 'Escribe una palabra por categoría con la letra sorteada. Entrena fluidez verbal y velocidad de recuerdo.',
      tutorial: [
        'Gira la ruleta: la letra no se repite entre rondas.',
        'Completa las categorías antes de que se acabe el tiempo y pulsa «¡Alto!».',
        'Puntos: 100 si nadie más la puso, 50 si se repite y 0 si falta o no empieza con la letra.',
        'En la revisión el grupo puede tachar respuestas inventadas.',
      ],
      minPlayers: 2,
      maxPlayers: 6,
      bots: ['Bot Nina', 'Bot Pacha'],
      soloLabel: 'Solitario vs bots',
      variants: [
        { id: 'rounds', label: 'Rondas', options: [['3', '3'], ['5', '5'], ['7', '7']] },
        { id: 'time', label: 'Segundos por turno', options: [['90', '90'], ['60', '60'], ['120', '120']] },
      ],
      controls: [
        { keys: ['Enter'], touch: 'Siguiente campo', action: 'Avanzar de categoría' },
        { keys: ['Enter'], touch: 'Botón ¡Alto!', action: 'En el último campo, ¡Alto!', tone: 'primary' },
      ],
      axis: 'logic',
      scoreLabel: 'pts',
    });
  }

  public mount(ctx: GameContext): void {
    super.mount(ctx);
    this.panelEl.addEventListener('keydown', this.onFieldKey);
  }

  private onFieldKey = (e: KeyboardEvent): void => {
    const input = e.target as HTMLInputElement;
    if (this.paused || e.key !== 'Enter' || input.dataset.answer === undefined) return;
    e.preventDefault();
    const next = this.panelEl.querySelector<HTMLInputElement>(`[data-answer="${Number(input.dataset.answer) + 1}"]`);
    if (next) next.focus();
    else this.stop();
  };

  protected startMatch(): void {
    this.round = 1;
    this.used = [];
    this.totals = this.players.map(() => 0);
    this.beginRound();
  }

  protected activeSeat(): number {
    return this.step === 'write' ? this.writer : -1;
  }

  private beginRound(): void {
    this.step = 'spin';
    this.writer = 0;
    this.spin = 0;
    this.sheets = this.players.map(() => TUTI_CATEGORIES.map(() => ''));
    this.rejected = new Set();
    this.render();
  }

  private beginWriting(): void {
    const seat = this.writer;
    this.curtain(seat, `Letra ${this.letter}. El cronómetro arranca al continuar.`, () => {
      this.step = 'write';
      this.timeLeft = Number(this.options.time);
      this.render();
      this.panelEl.querySelector<HTMLInputElement>('[data-answer="0"]')?.focus();
    });
  }

  private stop(): void {
    if (this.step !== 'write') return;
    this.sheets[this.writer] = TUTI_CATEGORIES.map(
      (_, i) => this.panelEl.querySelector<HTMLInputElement>(`[data-answer="${i}"]`)?.value.trim() ?? ''
    );
    synthAudio.puzzleSuccess(3);
    if (this.mode === 'party' && this.writer < this.players.length - 1) {
      this.writer++;
      this.step = 'spin';
      this.beginWriting();
      return;
    }
    if (this.mode === 'solo') {
      for (let i = 1; i < this.players.length; i++) this.sheets[i] = tutiBotAnswers(this.letter, this.level);
    }
    this.step = 'review';
    this.render();
  }

  private closeRound(): void {
    const points = scoreTuti(this.sheets, this.letter, this.rejected);
    points.forEach((row, p) => (this.totals[p] += row.reduce((a, b) => a + b, 0)));
    this.scores = [...this.totals];
    if (this.round >= Number(this.options.rounds)) {
      const best = Math.max(...this.scores);
      const winners = this.scores.flatMap((s, i) => (s === best ? [i] : []));
      this.endMatch(winners.length === this.players.length ? [] : winners, `${this.round} rondas jugadas.`);
      return;
    }
    this.round++;
    this.beginRound();
  }

  protected action(act: string, arg: string): void {
    if (act === 'spin' && this.step === 'spin' && !this.spin) {
      this.letter = spinLetter(this.used);
      this.used.push(this.letter);
      this.spin = 1.2;
      this.render();
    } else if (act === 'write') this.beginWriting();
    else if (act === 'stop') this.stop();
    else if (act === 'reject') {
      if (!this.rejected.delete(arg)) this.rejected.add(arg);
      this.render();
    } else if (act === 'next' && this.step === 'review') this.closeRound();
  }

  protected key(e: KeyboardEvent): void {
    if (this.step === 'spin' && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      this.action(this.used.length === this.round && !this.spin ? 'write' : 'spin', '');
    }
  }

  protected tick(dt: number): void {
    if (this.screen !== 'play') return;
    if (this.spin > 0) {
      this.spin = Math.max(0, this.spin - dt);
      const el = this.panelEl.querySelector('[data-letter]');
      if (!this.spin) {
        synthAudio.pickup();
        this.render();
      } else if (el) {
        el.textContent = TUTI_LETTERS[Math.floor(this.spin * 24) % TUTI_LETTERS.length];
      }
      return;
    }
    if (this.step !== 'write') return;
    const before = Math.ceil(this.timeLeft);
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.toast('Se acabó el tiempo', 'warn');
      this.stop();
    } else if (Math.ceil(this.timeLeft) !== before) {
      const el = this.panelEl.querySelector('[data-time]');
      if (el) el.textContent = String(Math.ceil(this.timeLeft));
      if (this.timeLeft <= 5) synthAudio.playMetronomeClick(true);
    }
  }

  protected view(): string {
    const head = `<p class="oa-party-status">Ronda ${this.round} de ${this.options.rounds}</p>`;
    if (this.step === 'spin') {
      const ready = this.used.length === this.round && !this.spin;
      return `${head}
        <div class="oa-party-big" data-letter>${this.used.length === this.round ? this.letter : '?'}</div>
        <div class="oa-party-actions">${
          ready
            ? btn('write', 'Escribir respuestas', { cls: 'oa-btn-primary' })
            : btn('spin', 'Girar la ruleta', { cls: 'oa-btn-primary', disabled: this.spin > 0 })
        }</div>`;
    }
    if (this.step === 'write') {
      return `<p class="oa-party-status">${this.name(this.writer)}: letra <strong>${this.letter}</strong> · quedan <strong data-time>${Math.ceil(this.timeLeft)}</strong> s</p>
        <div class="oa-party-names">${TUTI_CATEGORIES.map(
          (cat, i) =>
            `<label>${cat}<input type="text" maxlength="30" autocomplete="off" spellcheck="false" data-answer="${i}" placeholder="Ej.: ${EXAMPLES[i]}"></label>`
        ).join('')}</div>
        <p class="oa-party-help">Cada respuesta empieza con ${this.letter} y tiene al menos 2 letras.</p>
        <div class="oa-party-actions">${btn('stop', '¡Alto!', { cls: 'oa-btn-primary' })}</div>`;
    }
    const points = scoreTuti(this.sheets, this.letter, this.rejected);
    return `${head}
      <p class="oa-party-help">Letra ${this.letter}. Toca una respuesta válida para tacharla o recuperarla.</p>
      <div class="oa-tuti-review">${TUTI_CATEGORIES.map(
        (cat, c) => `<section><h3>${cat}</h3><ul>${this.sheets
          .map((sheet, p) => {
            const answer = sheet[c];
            const key = `${p}:${c}`;
            const valid = isValidTutiAnswer(answer, this.letter);
            return `<li><span>${this.name(p)}</span><button type="button" data-act="reject" data-arg="${key}" aria-pressed="${this.rejected.has(key)}"${
              valid ? '' : ' disabled'
            }>${answer ? esc(answer) : 'Sin respuesta'}</button><strong>${points[p][c]}</strong></li>`;
          })
          .join('')}</ul></section>`
      ).join('')}</div>
      <div class="oa-party-actions">${btn('next', this.round >= Number(this.options.rounds) ? 'Ver resultado' : 'Sumar y siguiente ronda', { cls: 'oa-btn-primary' })}</div>`;
  }
}

import { synthAudio } from '../audio/SynthAudio';
import { GameContext } from '../types';
import { btn, PassAndPlayGame } from './tabletop/PassAndPlayShell';
import { CHARADE_CATEGORIES, charadeHints, matchesGuess } from './tabletop/PartyDeckEngine';
import { shuffleWithRng } from './neuro/neuroEngines';

const SOLO_WORDS = 6;

export class CharadesParty2DGame extends PassAndPlayGame {
  private deck: string[] = [];
  private deckCategory = '';
  private word = '';
  private turn = 0;
  private timeLeft = 0;
  private acting = false;
  private turnHits = 0;
  private hints = 1;
  private solved = 0;
  private asked = 0;

  constructor() {
    super({
      id: 'charades2d',
      title: 'Charadas',
      accent: '#be185d',
      goal: 'Actúa o deduce palabras contra el reloj. Entrena expresión y asociación rápida.',
      tutorial: [
        'En Fiesta, quien actúa mira la palabra y la representa sin hablar.',
        'Si adivinan, pulsa «¡Acertó!»; si se traban, «Pasar».',
        'Cada acierto suma 1 punto a quien actúa.',
        'En Solitario adivina con pistas: cuantas menos abras, más puntos.',
      ],
      minPlayers: 2,
      maxPlayers: 6,
      bots: [],
      soloLabel: 'Solitario con pistas',
      variants: [
        { id: 'category', label: 'Categoría', options: CHARADE_CATEGORIES.map((c) => [c.id, c.name]) },
        { id: 'time', label: 'Segundos por turno (Fiesta)', options: [['60', '60'], ['45', '45'], ['90', '90']] },
      ],
      controls: [
        { keys: ['Enter'], touch: '¡Acertó!', action: 'Sumar punto o responder', tone: 'primary' },
        { keys: ['P'], touch: 'Pasar', action: 'Saltar palabra' },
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
    if (!this.paused && e.key === 'Enter' && (e.target as HTMLElement).dataset.guess !== undefined) {
      e.preventDefault();
      this.guess();
    }
  };

  private category() {
    return CHARADE_CATEGORIES.find((c) => c.id === this.options.category) ?? CHARADE_CATEGORIES[0];
  }

  private nextWord(): string {
    if (!this.deck.length || this.deckCategory !== this.category().id) {
      this.deckCategory = this.category().id;
      this.deck = shuffleWithRng(this.category().words);
    }
    return this.deck.pop() as string;
  }

  protected startMatch(): void {
    this.turn = 0;
    this.solved = 0;
    this.asked = 0;
    if (this.mode === 'solo') this.nextRiddle();
    else this.prepareActor();
  }

  protected activeSeat(): number {
    return this.turn;
  }

  private prepareActor(): void {
    this.acting = false;
    this.turnHits = 0;
    this.curtain(this.turn, 'Solo tú puedes ver las palabras.', () => this.render());
  }

  private nextRiddle(): void {
    if (this.asked >= SOLO_WORDS) {
      this.endMatch(this.solved * 2 >= SOLO_WORDS ? [0] : [], `Adivinaste ${this.solved} de ${SOLO_WORDS} palabras.`);
      return;
    }
    this.asked++;
    this.word = this.nextWord();
    this.hints = 1;
    this.render();
    this.panelEl.querySelector<HTMLInputElement>('[data-guess]')?.focus();
  }

  private guess(): void {
    const input = this.panelEl.querySelector<HTMLInputElement>('[data-guess]');
    if (!input?.value.trim()) return;
    if (matchesGuess(input.value, this.word)) {
      this.solved++;
      this.scores[0] += 125 - this.hints * 25;
      synthAudio.puzzleSuccess(this.solved);
      this.toast(`Correcto: ${this.word}`, 'good');
      this.nextRiddle();
    } else {
      this.toast('No es esa. Prueba otra o pide una pista', 'warn');
      input.select();
    }
  }

  private endTurn(): void {
    this.acting = false;
    this.clearTimers();
    synthAudio.shiftTransition();
    this.toast(`${this.players[this.turn]}: ${this.turnHits} aciertos`, 'accent');
    if (this.turn >= this.players.length - 1) {
      const best = Math.max(...this.scores);
      const winners = this.scores.flatMap((s, i) => (s === best ? [i] : []));
      this.endMatch(winners.length === this.players.length ? [] : winners, 'Todos actuaron una vez.');
      return;
    }
    this.turn++;
    this.prepareActor();
  }

  protected action(act: string): void {
    if (act === 'go' && !this.acting) {
      this.acting = true;
      this.timeLeft = Number(this.options.time);
      this.word = this.nextWord();
      this.render();
    } else if (act === 'hit' && this.acting) {
      this.turnHits++;
      this.scores[this.turn]++;
      synthAudio.pickup();
      this.word = this.nextWord();
      this.render();
    } else if (act === 'skip' && this.acting) {
      this.word = this.nextWord();
      this.render();
    } else if (act === 'guess') this.guess();
    else if (act === 'hint' && this.hints < 4) {
      // Una pista más no borra lo que ya escribiste.
      const typed = this.panelEl.querySelector<HTMLInputElement>('[data-guess]')?.value ?? '';
      this.hints++;
      this.render();
      const input = this.panelEl.querySelector<HTMLInputElement>('[data-guess]');
      if (input) {
        input.value = typed;
        input.focus();
      }
    } else if (act === 'giveup') {
      this.toast(`Era: ${this.word}`, 'warn');
      this.nextRiddle();
    }
  }

  protected key(e: KeyboardEvent): void {
    if (this.mode !== 'party') return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      this.action(this.acting ? 'hit' : 'go');
    } else if (e.key.toLowerCase() === 'p') this.action('skip');
  }

  protected tick(dt: number): void {
    if (this.screen !== 'play' || !this.acting) return;
    const before = Math.ceil(this.timeLeft);
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) return this.endTurn();
    if (Math.ceil(this.timeLeft) !== before) {
      const el = this.panelEl.querySelector('[data-time]');
      if (el) el.textContent = String(Math.ceil(this.timeLeft));
      if (this.timeLeft <= 5) synthAudio.playMetronomeClick(true);
    }
  }

  protected view(): string {
    if (this.mode === 'solo') {
      return `
        <p class="oa-party-status">Palabra ${this.asked} de ${SOLO_WORDS}</p>
        <ol class="oa-party-list">${charadeHints(this.word, this.category().name)
          .slice(0, this.hints)
          .map((h) => `<li><span>${h}</span></li>`)
          .join('')}</ol>
        <div class="oa-party-names"><label>Tu respuesta<input type="text" maxlength="40" autocomplete="off" data-guess placeholder="Ej.: Ceviche"></label></div>
        <p class="oa-party-help">Las tildes y mayúsculas no importan.</p>
        <div class="oa-party-actions">
          ${btn('guess', 'Responder', { cls: 'oa-btn-primary' })}
          ${btn('hint', 'Otra pista', { disabled: this.hints >= 4 })}
          ${btn('giveup', 'Rendirme', { cls: 'oa-btn-ghost' })}
        </div>`;
    }
    if (!this.acting) {
      return `
        <p class="oa-party-status">${this.name(this.turn)} actúa: ${this.category().name}.</p>
        <div class="oa-party-actions">${btn('go', `Empezar ${this.options.time} segundos`, { cls: 'oa-btn-primary' })}</div>`;
    }
    return `
      <p class="oa-party-status">Quedan <strong data-time>${Math.ceil(this.timeLeft)}</strong> s · Aciertos: ${this.turnHits}</p>
      <div class="oa-party-big">${this.word}</div>
      <div class="oa-party-actions">
        ${btn('hit', '¡Acertó!', { cls: 'oa-btn-primary' })}
        ${btn('skip', 'Pasar (P)')}
      </div>`;
  }
}

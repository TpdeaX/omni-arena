import { synthAudio } from '../audio/SynthAudio';
import { btn, PassAndPlayGame } from './tabletop/PassAndPlayShell';
import { createPromptDeck, PROMPT_CATEGORIES } from './tabletop/PartyDeckEngine';
import { pickWithRng, shuffleWithRng } from './neuro/neuroEngines';

export class PartyPrompts2DGame extends PassAndPlayGame {
  private deck = createPromptDeck();
  private category = PROMPT_CATEGORIES[0].id;
  private card = '';
  private turn = 0;
  private bag: number[] = [];
  private spin = 0;
  private done = 0;

  constructor() {
    super({
      id: 'partycards2d',
      title: 'Retos y Preguntas',
      accent: '#0f766e',
      goal: 'Responde preguntas y cumple retos amables. Entrena expresión oral y escucha.',
      tutorial: [
        'En Fiesta la ruleta elige quién sigue; nadie repite hasta que pasen todos.',
        'Elige una categoría y saca carta. El mazo no repite hasta agotarse.',
        'Marca «Cumplido» para sumar 1 punto o «Paso» sin castigo.',
        'Cualquiera puede saltar una carta que le incomode. Termina cuando quieran.',
      ],
      minPlayers: 2,
      maxPlayers: 6,
      bots: [],
      soloLabel: 'Solitario para practicar',
      controls: [
        { keys: ['Espacio'], touch: 'Sacar carta', action: 'Girar o sacar', tone: 'primary' },
        { keys: ['C', 'P'], touch: 'Cumplido / Paso', action: 'Resolver carta' },
      ],
      axis: 'logic',
      scoreLabel: 'cumplidas',
    });
  }

  protected startMatch(): void {
    this.card = '';
    this.done = 0;
    this.bag = [];
    this.turn = 0;
    this.spin = 0;
    this.nextPerson();
  }

  protected activeSeat(): number {
    return this.spin > 0 ? -1 : this.turn;
  }

  private nextPerson(): void {
    this.card = '';
    if (this.mode === 'party') {
      if (!this.bag.length) this.bag = shuffleWithRng(this.players.map((_, i) => i));
      this.turn = this.bag.pop() as number;
      this.spin = 1.1;
    }
    this.render();
  }

  private draw(categoryId: string): void {
    if (this.spin > 0 || this.card) return;
    this.category =
      categoryId === 'azar' ? pickWithRng(PROMPT_CATEGORIES.map((c) => c.id)) : categoryId;
    this.card = this.deck.next(this.category);
    synthAudio.pickup();
    this.render();
  }

  protected action(act: string, arg: string): void {
    if (act === 'draw') this.draw(arg);
    else if ((act === 'ok' || act === 'skip') && this.card) {
      if (act === 'ok') {
        this.scores[this.turn]++;
        this.done++;
        synthAudio.puzzleSuccess(2);
      }
      this.nextPerson();
    } else if (act === 'end') {
      const best = Math.max(...this.scores);
      const winners = best > 0 ? this.scores.flatMap((s, i) => (s === best ? [i] : [])) : [];
      this.endMatch(winners, `${this.done} cartas cumplidas.`);
    }
  }

  protected key(e: KeyboardEvent): void {
    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      e.preventDefault();
      this.draw('azar');
    } else if (key === 'c') this.action('ok', '');
    else if (key === 'p') this.action('skip', '');
  }

  protected tick(dt: number): void {
    if (this.screen !== 'play' || this.spin <= 0) return;
    this.spin = Math.max(0, this.spin - dt);
    const el = this.panelEl.querySelector('[data-wheel]');
    if (!this.spin) {
      synthAudio.pickup();
      this.render();
    } else if (el) {
      el.textContent = this.players[Math.floor(this.spin * 14) % this.players.length];
    }
  }

  protected view(): string {
    if (this.spin > 0) {
      return `<p class="oa-party-status">Girando la ruleta…</p><div class="oa-party-big" data-wheel>${this.name(0)}</div>`;
    }
    const who = this.mode === 'solo' ? 'Tu turno' : `Le toca a ${this.name(this.turn)}`;
    const name = PROMPT_CATEGORIES.find((c) => c.id === this.category)!.name;
    const body = this.card
      ? `<article class="oa-prompt-card"><h3>${name}</h3><p>${this.card}</p><small>Quedan ${this.deck.remaining(this.category)} en este mazo</small></article>
         <div class="oa-party-actions">${btn('ok', 'Cumplido (C)', { cls: 'oa-btn-primary' })}${btn('skip', 'Paso (P)')}</div>`
      : `<p class="oa-party-help">Toca una categoría para sacar carta.</p>
         <div class="oa-party-actions">${PROMPT_CATEGORIES.map((c) => btn('draw', c.name, { arg: c.id })).join('')}${btn('draw', 'Al azar', { arg: 'azar', cls: 'oa-btn-primary' })}</div>`;
    return `<p class="oa-party-status">${who}</p>${body}
      <div class="oa-party-actions">${btn('end', 'Terminar la ronda', { cls: 'oa-btn-ghost' })}</div>`;
  }
}

import { synthAudio } from '../audio/SynthAudio';
import { GameContext } from '../types';
import { btn, esc, PassAndPlayGame } from './tabletop/PassAndPlayShell';
import { dealImpostor, impostorBotClue, ImpostorRound, tallyImpostorVotes } from './tabletop/PartyDeckEngine';
import { shuffleWithRng } from './neuro/neuroEngines';

type Step = 'role' | 'clues' | 'vote';

export class ImpostorParty2DGame extends PassAndPlayGame {
  private deal!: ImpostorRound;
  private usedWords: string[] = [];
  private step: Step = 'role';
  private seat = 0;
  private seen = false;
  private order: number[] = [];
  private votes: number[] = [];
  private clues: { seat: number; text: string }[] = [];
  private clueRound = 1;

  constructor() {
    super({
      id: 'impostor2d',
      title: 'El Impostor',
      accent: '#9333ea',
      goal: 'Descubre quién no conoce la palabra secreta, o disimula si eres tú. Entrena deducción social.',
      tutorial: [
        'Cada persona mantiene pulsado el botón para ver en secreto la palabra o si es el impostor.',
        'Por turnos, cada una dice una pista corta sin revelar la palabra.',
        'Después de discutir, voten a quien crean que es el impostor.',
        'En Solitario tú conoces la palabra: lee las pistas de los bots y descubre al intruso.',
      ],
      minPlayers: 3,
      maxPlayers: 10,
      bots: ['Bot Ana', 'Bot Leo', 'Bot Mía', 'Bot Raúl'],
      soloLabel: 'Solitario: deduce entre bots',
      controls: [
        { keys: ['Espacio'], touch: 'Mantener pulsado', action: 'Ver tu rol', tone: 'primary' },
        { keys: ['Tab', 'Enter'], touch: 'Toca un nombre', action: 'Votar' },
      ],
      axis: 'logic',
      scoreLabel: 'pts',
    });
  }

  public mount(ctx: GameContext): void {
    super.mount(ctx);
    this.panelEl.addEventListener('pointerdown', this.onHold);
    this.panelEl.addEventListener('keydown', this.onHold);
    window.addEventListener('pointerup', this.onRelease);
    window.addEventListener('pointercancel', this.onRelease);
    window.addEventListener('keyup', this.onRelease);
    window.addEventListener('blur', this.onRelease);
  }

  private onHold = (e: Event): void => {
    if (this.paused || !(e.target as HTMLElement).closest('[data-hold]')) return;
    if (e instanceof KeyboardEvent && e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    const secret = this.panelEl.querySelector('[data-secret]');
    if (!secret) return;
    secret.textContent =
      this.deal.impostor === this.seat
        ? `Eres el impostor. Categoría: ${this.deal.entry.category}.`
        : `La palabra es: ${this.deal.entry.word}`;
    this.seen = true;
  };

  private onRelease = (): void => {
    const secret = this.panelEl.querySelector('[data-secret]');
    if (!secret) return;
    secret.textContent = 'Oculto';
    if (this.seen) this.panelEl.querySelector<HTMLButtonElement>('[data-act="hide"]')?.removeAttribute('disabled');
  };

  protected startMatch(): void {
    this.deal = dealImpostor(this.players.length, this.usedWords);
    if (this.mode === 'solo') {
      // En Solo el impostor siempre es un bot: tú deduces.
      this.deal.impostor = 1 + Math.floor(Math.random() * (this.players.length - 1));
    }
    this.usedWords.push(this.deal.entry.word);
    this.order = shuffleWithRng(this.players.map((_, i) => i));
    this.votes = [];
    this.clues = [];
    this.clueRound = 1;
    if (this.mode === 'solo') {
      this.step = 'clues';
      this.botClues();
      this.render();
    } else this.showRole(0);
  }

  protected activeSeat(): number {
    return this.step === 'clues' ? -1 : this.seat;
  }

  private showRole(seat: number): void {
    this.seat = seat;
    this.seen = false;
    this.step = 'role';
    this.curtain(seat, 'Mira tu rol sin que nadie más vea la pantalla.', () => this.render());
  }

  private botClues(): void {
    for (const seat of this.order) {
      if (seat === 0) continue;
      const text = impostorBotClue(
        this.deal.entry,
        seat === this.deal.impostor,
        this.clues.map((c) => c.text),
        Math.random,
        this.level > 0
      );
      this.clues.push({ seat, text });
    }
  }

  private startVote(seat: number): void {
    this.seat = seat;
    this.step = 'vote';
    this.curtain(seat, 'Vota en secreto.', () => this.render());
  }

  private resolve(): void {
    const { accused } = tallyImpostorVotes(this.votes, this.players.length);
    const { impostor, entry } = this.deal;
    const caught = accused === impostor;
    const winners = caught ? this.players.map((_, i) => i).filter((i) => i !== impostor) : [impostor];
    for (const w of winners) this.scores[w] += caught ? 1 : 2;
    synthAudio.shiftTransition();
    this.endMatch(
      winners,
      `El impostor era ${this.players[impostor]} y la palabra, ${entry.word}. ${
        caught ? 'El grupo lo descubrió.' : accused === null ? 'Hubo empate en la votación.' : `Acusaron a ${this.players[accused]}.`
      }`
    );
  }

  protected action(act: string, arg: string): void {
    if (act === 'hide' && this.step === 'role' && this.seen) {
      if (this.seat < this.players.length - 1) this.showRole(this.seat + 1);
      else {
        this.step = 'clues';
        this.render();
      }
    } else if (act === 'more' && this.step === 'clues') {
      this.clueRound++;
      if (this.mode === 'solo') this.botClues();
      this.render();
    } else if (act === 'startvote') {
      this.votes = [];
      if (this.mode === 'solo') {
        this.step = 'vote';
        this.seat = 0;
        this.render();
      } else this.startVote(0);
    } else if (act === 'vote' && this.step === 'vote') {
      this.votes.push(Number(arg));
      if (this.mode === 'solo') this.resolve();
      else if (this.seat < this.players.length - 1) this.startVote(this.seat + 1);
      else this.resolve();
    }
  }

  protected view(): string {
    if (this.step === 'role') {
      return `
        <p class="oa-party-status">${this.name(this.seat)}, mantén pulsado para ver tu rol.</p>
        <div class="oa-party-big is-secret" data-secret>Oculto</div>
        <div class="oa-party-actions">
          <button type="button" class="oa-btn oa-btn-primary oa-party-hold" data-hold>Mantener para ver</button>
          ${btn('hide', 'Listo, ocultar', { disabled: !this.seen })}
        </div>`;
    }
    if (this.step === 'clues') {
      const body =
        this.mode === 'solo'
          ? `<p class="oa-party-status">La palabra es <strong>${this.deal.entry.word}</strong>. Un bot no la sabe.</p>
             <ul class="oa-party-list">${this.clues.map((c) => `<li><b>${this.name(c.seat)}</b><span>${esc(c.text)}</span></li>`).join('')}</ul>`
          : `<p class="oa-party-status">Ronda de pistas ${this.clueRound}: hablen en este orden.</p>
             <ol class="oa-party-list">${this.order.map((i) => `<li><b>${this.name(i)}</b></li>`).join('')}</ol>`;
      return `${body}
        <div class="oa-party-actions">
          ${btn('more', 'Otra ronda de pistas', { disabled: this.clueRound >= 3 })}
          ${btn('startvote', 'Ir a votar', { cls: 'oa-btn-primary' })}
        </div>`;
    }
    return `
      <p class="oa-party-status">${this.mode === 'solo' ? '¿Quién es el impostor?' : `${this.name(this.seat)}, ¿quién es el impostor?`}</p>
      <p class="oa-party-help">Toca un nombre para votar.</p>
      <div class="oa-party-actions">${this.players
        .map((_, i) => (i === this.seat ? '' : btn('vote', this.name(i), { arg: i })))
        .join('')}</div>`;
  }

  public setPaused(paused: boolean): void {
    super.setPaused(paused);
    if (paused) this.onRelease();
  }

  public destroy(): void {
    window.removeEventListener('pointerup', this.onRelease);
    window.removeEventListener('pointercancel', this.onRelease);
    window.removeEventListener('keyup', this.onRelease);
    window.removeEventListener('blur', this.onRelease);
    super.destroy();
  }
}

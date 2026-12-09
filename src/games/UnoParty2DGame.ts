import { synthAudio } from '../audio/SynthAudio';
import { btn, PassAndPlayGame } from './tabletop/PassAndPlayShell';
import {
  canPlayUno,
  chooseUnoBotMove,
  createUnoState,
  drawUnoTurn,
  isWildCard,
  penalizeForgottenUno,
  playUno,
  UNO_COLOR_NAME,
  UNO_COLORS,
  UnoCard,
  UnoColor,
  unoHandPoints,
  UnoState,
  UnoVariant,
} from './tabletop/PartyDeckEngine';

const VALUE_LABEL: Record<string, string> = { skip: 'Salta', rev: 'Reversa', wild: 'Color', '+2': '+2', '+4': '+4' };
const COLOR_ORDER = ['r', 'y', 'g', 'b', 'w'];
// Cada color lleva una forma además del tono: se distingue sin depender del color.
const SHAPE: Record<string, string> = {
  r: '<circle cx="5" cy="5" r="4"/>',
  y: '<rect x="1.2" y="1.2" width="7.6" height="7.6"/>',
  g: '<path d="M5 1l4.4 8H.6z"/>',
  b: '<path d="M5 .6l4.4 4.4L5 9.4.6 5z"/>',
  w: '<path d="M5 1a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM1 5h8"/>',
};
const ACCUSE_ODDS = [0.4, 0.8, 1];

export class UnoParty2DGame extends PassAndPlayGame {
  private state!: UnoState;
  private message = '';
  private unoCall = false;
  private pendingWild: number | null = null;

  constructor() {
    super({
      id: 'uno2d',
      title: 'UNO / 8 Locos',
      accent: '#dc2626',
      goal: 'Quédate sin cartas antes que nadie. Entrena planificación y memoria de lo que ya salió.',
      tutorial: [
        'Juega una carta del mismo color, número o símbolo que la de arriba. Los comodines sirven siempre.',
        'Salta, Reversa, +2 y +4 alteran el turno del siguiente. El comodín te deja elegir el color.',
        'Al jugar tu penúltima carta pulsa UNO antes; si lo olvidas y te acusan, robas 2.',
        'Sin jugada, roba una carta y pasa. En 8 Locos, cada 8 es comodín.',
      ],
      minPlayers: 2,
      maxPlayers: 4,
      bots: ['Bot Quilla', 'Bot Inti', 'Bot Mayu'],
      soloLabel: 'Solitario vs bots',
      variants: [
        {
          id: 'variant',
          label: 'Variante',
          options: [
            ['uno', 'UNO clásico'],
            ['ochos', '8 Locos'],
          ],
        },
      ],
      controls: [
        { keys: ['1-9'], touch: 'Toca la carta', action: 'Jugar la carta de tu mano', tone: 'primary' },
        { keys: ['D'], touch: 'Botón Robar', action: 'Robar una carta y pasar' },
        { keys: ['U'], touch: 'Botón UNO', action: 'Cantar UNO antes de tu penúltima carta' },
        { keys: ['A'], touch: 'Botón Acusar', action: 'Acusar a quien no cantó UNO' },
      ],
      axis: 'logic',
    });
  }

  protected startMatch(): void {
    this.state = createUnoState(this.players.length, this.options.variant as UnoVariant);
    this.message = 'Empieza la mano.';
    this.nextTurn();
  }

  protected activeSeat(): number {
    return this.state?.turn ?? -1;
  }

  private nextTurn(): void {
    this.unoCall = false;
    this.pendingWild = null;
    const s = this.state;
    if (s.winner !== null) return this.finishHand(s.winner);
    if (this.isBot(s.turn)) {
      this.render();
      this.after(1, () => this.botTurn());
    } else {
      this.curtain(s.turn, this.message, () => this.render());
    }
  }

  private finishHand(winner: number): void {
    const s = this.state;
    const points = s.hands.reduce((sum, h, i) => (i === winner ? sum : sum + unoHandPoints(h)), 0);
    this.scores[winner] += points;
    this.endMatch([winner], `${this.name(winner)} se quedó sin cartas y suma ${points} puntos de las manos rivales.`);
  }

  private describe(c: UnoCard, chosen?: UnoColor | null): string {
    const wild = isWildCard(this.state, c);
    const base = c.color === 'w' ? `Comodín ${c.value === '+4' ? '+4' : ''}`.trim() : `${UNO_COLOR_NAME[c.color]} ${VALUE_LABEL[c.value] ?? c.value}`;
    return wild && chosen ? `${base} (elige ${UNO_COLOR_NAME[chosen].toLowerCase()})` : base;
  }

  private botTurn(): void {
    const s = this.state;
    const seat = s.turn;
    const name = this.name(seat);
    let prefix = '';
    if (s.forgotUno !== null && s.forgotUno !== seat && Math.random() < ACCUSE_ODDS[this.level]) {
      const guilty = this.name(s.forgotUno);
      penalizeForgottenUno(s);
      prefix = `${name} acusó a ${guilty}: roba 2. `;
      this.toast(`${guilty} roba 2 por no cantar UNO`, 'warn');
    }
    const move = chooseUnoBotMove(s, this.level);
    if (move) {
      const card = s.hands[seat].find((c) => c.id === move.cardId) as UnoCard;
      const label = this.describe(card, move.color);
      playUno(s, move.cardId, move.color, move.saidUno);
      synthAudio.pickup();
      this.message = `${prefix}${name} jugó ${label}${s.hands[seat].length === 1 && move.saidUno ? ' y cantó UNO' : ''}.`;
    } else {
      drawUnoTurn(s);
      synthAudio.dash();
      this.message = `${prefix}${name} robó una carta.`;
    }
    this.nextTurn();
  }

  private commit(cardId: number, color: UnoColor | null): void {
    const s = this.state;
    const seat = s.turn;
    const card = s.hands[seat].find((c) => c.id === cardId);
    if (!card) return;
    const label = this.describe(card, color);
    if (!playUno(s, cardId, color, this.unoCall)) {
      this.toast('Esa carta no se puede jugar ahora', 'warn');
      return;
    }
    synthAudio.pickup();
    this.message = `${this.name(seat)} jugó ${label}${s.hands[seat].length === 1 && this.unoCall ? ' y cantó UNO' : ''}.`;
    this.nextTurn();
  }

  private sortedHand(seat: number): UnoCard[] {
    const val = (c: UnoCard): number => (/^[0-9]$/.test(c.value) ? Number(c.value) : 10 + c.value.length);
    return [...this.state.hands[seat]].sort(
      (a, b) => COLOR_ORDER.indexOf(a.color) - COLOR_ORDER.indexOf(b.color) || val(a) - val(b)
    );
  }

  private playCard(cardId: number): void {
    const s = this.state;
    const card = s.hands[s.turn].find((c) => c.id === cardId);
    if (!card || !canPlayUno(s, card)) {
      if (card) this.toast('No coincide con el color ni el valor de arriba', 'warn');
      return;
    }
    if (isWildCard(s, card)) {
      this.pendingWild = cardId;
      this.render();
    } else this.commit(cardId, null);
  }

  protected action(act: string, arg: string): void {
    const s = this.state;
    if (this.isBot(s.turn) || s.winner !== null) return;
    if (act === 'card') this.playCard(Number(arg));
    else if (act === 'color' && this.pendingWild !== null) this.commit(this.pendingWild, arg as UnoColor);
    else if (act === 'cancel') {
      this.pendingWild = null;
      this.render();
    } else if (act === 'draw' && this.pendingWild === null) {
      const name = this.name(s.turn);
      drawUnoTurn(s);
      synthAudio.dash();
      this.message = `${name} robó una carta.`;
      this.nextTurn();
    } else if (act === 'uno' && s.hands[s.turn].length === 2) {
      this.unoCall = !this.unoCall;
      this.render();
    } else if (act === 'accuse' && s.forgotUno !== null && s.forgotUno !== s.turn) {
      const guilty = this.name(s.forgotUno);
      penalizeForgottenUno(s);
      this.toast(`${guilty} roba 2 por no cantar UNO`, 'good');
      this.render();
    }
  }

  protected key(e: KeyboardEvent): void {
    const s = this.state;
    if (this.isBot(s.turn) || s.winner !== null) return;
    const k = e.key.toLowerCase();
    const n = Number(k);
    if (this.pendingWild !== null) {
      if (n >= 1 && n <= 4) this.action('color', UNO_COLORS[n - 1]);
      else if (k === 'backspace') this.action('cancel', '');
      return;
    }
    if (n >= 1 && n <= 9) {
      const card = this.sortedHand(this.mine())[n - 1];
      if (card) this.action('card', String(card.id));
    } else if (k === 'd') this.action('draw', '');
    else if (k === 'u') this.action('uno', '');
    else if (k === 'a') this.action('accuse', '');
  }

  /** Asiento cuya mano se ve: en Solitario siempre tú; en Fiesta, quien tiene el turno. */
  private mine(): number {
    return this.mode === 'solo' ? 0 : this.state.turn;
  }

  private cardHtml(c: UnoCard, opts: { act?: boolean; playable?: boolean; top?: boolean; index?: number } = {}): string {
    const s = this.state;
    const crazy = s.variant === 'ochos' && c.value === '8';
    const label = VALUE_LABEL[c.value] ?? c.value;
    const name = c.color === 'w' ? `Comodín ${label === 'Color' ? '' : label}`.trim() : `${UNO_COLOR_NAME[c.color]} ${label}${crazy ? ', loco' : ''}`;
    const face = `<svg class="oa-uno-shape" viewBox="0 0 10 10" aria-hidden="true">${SHAPE[crazy ? 'w' : c.color]}</svg>
      <span class="oa-uno-value">${label}</span>${crazy ? '<small>Loco</small>' : ''}${opts.index !== undefined && opts.index < 9 ? `<kbd>${opts.index + 1}</kbd>` : ''}`;
    const cls = `oa-uno-card${opts.top ? ' is-top' : ''}${opts.playable ? ' is-playable' : ''}`;
    return opts.act
      ? `<button type="button" class="${cls}" data-color="${crazy ? 'w' : c.color}" data-act="card" data-arg="${c.id}" aria-label="${name}"${opts.playable ? '' : ' disabled'}>${face}</button>`
      : `<span class="${cls}" data-color="${crazy ? 'w' : c.color}" role="img" aria-label="${name}">${face}</span>`;
  }

  protected view(): string {
    const s = this.state;
    const me = this.mine();
    const turnIsMe = s.turn === me && !this.isBot(s.turn);
    const top = s.discard[s.discard.length - 1];
    const hand = this.sortedHand(me);
    const rivals = s.hands
      .map((h, i) =>
        i === me
          ? ''
          : `<li class="${i === s.turn ? 'is-turn' : ''}"><span>${this.name(i)}</span><b>${h.length} ${h.length === 1 ? 'carta' : 'cartas'}</b>${h.length === 1 ? '<em>UNO</em>' : ''}</li>`
      )
      .join('');
    const canAccuse = turnIsMe && s.forgotUno !== null && s.forgotUno !== s.turn;
    const picker =
      this.pendingWild === null
        ? ''
        : `<div class="oa-uno-picker" role="group" aria-label="Elige el nuevo color">
            ${UNO_COLORS.map(
              (c, i) =>
                `<button type="button" class="oa-uno-colorbtn" data-color="${c}" data-act="color" data-arg="${c}"><svg viewBox="0 0 10 10" aria-hidden="true">${SHAPE[c]}</svg>${UNO_COLOR_NAME[c]} <kbd>${i + 1}</kbd></button>`
            ).join('')}
            ${btn('cancel', 'Cancelar', { cls: 'oa-btn-ghost' })}
          </div>`;
    const twoLeft = turnIsMe && hand.length === 2;
    const help = !turnIsMe
      ? `Turno de ${this.name(s.turn)}…`
      : this.pendingWild !== null
      ? 'Elige el color que seguirá.'
      : twoLeft
      ? 'Te quedan 2: pulsa UNO antes de jugar o te pueden acusar.'
      : 'Toca una carta resaltada o roba del mazo.';

    return `
      <p class="oa-party-status">${this.message}</p>
      <ul class="oa-party-chips">${rivals}</ul>
      <div class="oa-uno-table">
        <div class="oa-uno-deck" aria-label="Mazo: ${s.deck.length} cartas"><span>Mazo</span><b>${s.deck.length}</b></div>
        ${this.cardHtml(top, { top: true })}
        <div class="oa-uno-now" data-color="${s.color}"><svg viewBox="0 0 10 10" aria-hidden="true">${SHAPE[s.color]}</svg>Color actual: ${UNO_COLOR_NAME[s.color]}</div>
      </div>
      <p class="oa-party-help">${help}</p>
      ${picker}
      <div class="oa-uno-hand" role="group" aria-label="Tu mano, ${hand.length} cartas">${hand
        .map((c, i) =>
          this.cardHtml(c, { act: true, playable: turnIsMe && this.pendingWild === null && canPlayUno(s, c), index: i })
        )
        .join('')}</div>
      <div class="oa-party-actions">
        ${btn('draw', 'Robar y pasar (D)', { disabled: !turnIsMe || this.pendingWild !== null })}
        <button type="button" class="oa-btn${this.unoCall ? ' oa-btn-primary' : ''}" data-act="uno" aria-pressed="${this.unoCall}"${twoLeft ? '' : ' disabled'}>UNO (U)</button>
        ${canAccuse ? btn('accuse', `Acusar a ${this.name(s.forgotUno as number)} (A)`, { cls: 'oa-btn-primary' }) : ''}
      </div>`;
  }
}

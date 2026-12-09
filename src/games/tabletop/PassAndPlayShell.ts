import * as THREE from 'three';
import '../../styles/tabletop-party.css';
import { synthAudio } from '../../audio/SynthAudio';
import { Icons, partyModeIcon } from '../../icons';
import { ControlHint, GameContext, MiniGame, RunMetrics, SkillAxis, StandaloneGameId } from '../../types';
import { renderControlHintRow } from '../../ui/GuideOverlay';
import { isTypingTarget } from '../../utils/input';
import { botLevelFor, esc, EXAMPLE_NAMES, LEVEL_NAMES, resolveNames, soloPerformance } from './partyLogic';

export { esc, LEVEL_NAMES };

// Base común de Mesa y Fiesta: Solitario vs bots + Fiesta (Pass & Play) con cortina de relevo.
// Cada juego solo aporta reglas (`startMatch`, `view`, `action`, `key`, `tick`); la base pone
// la pantalla de preparación, los jugadores, la cortina, el podio, el HUD y las métricas.

export type PartyMode = 'solo' | 'party';
export type PartyScreen = 'setup' | 'play' | 'result';

export interface PartyVariant {
  id: string;
  label: string;
  /** [valor, etiqueta]. La primera opción es la de partida. */
  options: [string, string][];
}

export interface PartyConfig {
  id: StandaloneGameId;
  title: string;
  accent: string;
  /** Objetivo y qué entrena, en pocas palabras. */
  goal: string;
  /** Tutorial corto: se ve antes de jugar. */
  tutorial: string[];
  minPlayers: number;
  maxPlayers: number;
  /** Nombres de los bots. Vacío: el modo Solitario es una persona sola. */
  bots: string[];
  soloLabel: string;
  variants?: PartyVariant[];
  controls: ControlHint[];
  axis: SkillAxis;
  is3D?: boolean;
  /** Si existe, la franja superior muestra el puntaje de cada jugador con esta unidad. */
  scoreLabel?: string;
}

/** Botón de acción de partida: el clic llega a `action(act, arg)`. */
export function btn(
  act: string,
  label: string,
  opts: { arg?: string | number; cls?: string; disabled?: boolean } = {}
): string {
  const arg = opts.arg === undefined ? '' : ` data-arg="${esc(String(opts.arg))}"`;
  return `<button type="button" class="oa-btn${opts.cls ? ` ${opts.cls}` : ''}" data-act="${act}"${arg}${
    opts.disabled ? ' disabled' : ''
  }>${label}</button>`;
}

// ==================== ESCENA 3D ====================

export interface Stage3D {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  ray(e: PointerEvent): THREE.Raycaster;
  render(): void;
  resize(): void;
  dispose(): void;
}

export function createStage3D(host: HTMLElement, label: string): Stage3D {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.className = 'oa-party-canvas';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  host.replaceChildren(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x16201b);
  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(5, 9, 6);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  const raycaster = new THREE.Raycaster();

  const resize = (): void => {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(() => {
    resize();
    renderer.render(scene, camera);
  });
  observer.observe(host);

  return {
    scene,
    camera,
    renderer,
    ray(e) {
      const r = canvas.getBoundingClientRect();
      raycaster.setFromCamera(
        new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1),
        camera
      );
      return raycaster;
    },
    render: () => renderer.render(scene, camera),
    resize,
    dispose() {
      observer.disconnect();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const m of Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : []) {
          (m as THREE.MeshBasicMaterial).map?.dispose();
          m.dispose();
        }
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}

// ==================== BASE DE JUEGO ====================

interface SetupState {
  mode: PartyMode;
  soloBots: number;
  partyCount: number;
  names: string[];
}

export abstract class PassAndPlayGame implements MiniGame {
  public readonly id: StandaloneGameId;

  protected ctx!: GameContext;
  protected panelEl!: HTMLDivElement;
  protected viewEl!: HTMLDivElement;
  protected screen: PartyScreen = 'setup';
  protected mode: PartyMode = 'solo';
  protected players: string[] = [];
  protected scores: number[] = [];
  protected options: Record<string, string> = {};
  protected paused = false;
  protected destroyed = false;

  private rootEl!: HTMLDivElement;
  private curtainEl!: HTMLDivElement;
  private liveEl!: HTMLDivElement;
  private curtainOn = false;
  private curtainReveal: (() => void) | null = null;
  private timers: { left: number; fn: () => void }[] = [];
  private setupState: SetupState;
  private outcome: { winners: number[]; detail: string } | null = null;
  private session = { matches: 0, wins: 0, losses: 0, score: 0, streak: 0, bestStreak: 0, perf: [] as number[], party: false };

  constructor(protected readonly config: PartyConfig) {
    this.id = config.id;
    const minBots = config.bots.length ? Math.max(1, config.minPlayers - 1) : 0;
    this.setupState = {
      mode: 'solo',
      soloBots: Math.min(config.bots.length, minBots),
      partyCount: config.minPlayers,
      names: [],
    };
    this.resetOptions();
  }

  // ---------- Contrato con cada juego ----------

  /** Arranca una partida con `players`, `scores` y `options` ya fijados. Debe terminar llamando a `render()`. */
  protected abstract startMatch(): void;
  /** Asiento al que le toca (resaltado en la franja); -1 si juegan todos o nadie. */
  protected abstract activeSeat(): number;
  /** HTML del cuerpo de la partida. */
  protected abstract view(): string;
  protected action(_act: string, _arg: string): void {}
  protected key(_e: KeyboardEvent): void {}
  protected tick(_dt: number): void {}

  // ---------- Utilidades para los juegos ----------

  protected name(seat: number): string {
    return this.players[seat] ?? `Jugador ${seat + 1}`;
  }

  /** En Solitario, todos menos el asiento 0 son bots. */
  protected isBot(seat: number): boolean {
    return this.mode === 'solo' && seat > 0;
  }

  protected get level(): number {
    return botLevelFor(this.ctx.difficulty, this.ctx.getIntensity(), this.ctx.practiceMode);
  }

  protected toast(text: string, tone: 'good' | 'warn' | 'bad' | 'accent' = 'accent'): void {
    this.ctx.toast(text, tone);
  }

  /** Ejecuta `fn` tras `seconds` de juego activo (se congela en pausa). */
  protected after(seconds: number, fn: () => void): void {
    this.timers.push({ left: seconds, fn });
  }

  protected clearTimers(): void {
    this.timers = [];
  }

  /** Cortina de relevo: en Fiesta oculta todo hasta que `seat` confirme; en Solitario pasa de largo. */
  protected curtain(seat: number, message: string, onReveal: () => void): void {
    if (this.mode !== 'party') {
      onReveal();
      return;
    }
    const who = this.name(seat);
    this.curtainOn = true;
    this.curtainReveal = onReveal;
    this.panelEl.innerHTML = '';
    this.curtainEl.innerHTML = `
      <div class="oa-party-curtain-card">
        <span class="oa-party-chip-icon">${Icons.users(26)}</span>
        <h2>Pasa el dispositivo a ${who}</h2>
        <p>${message}</p>
        <button type="button" class="oa-btn oa-btn-primary" data-sys="reveal">Soy ${who}, mostrar</button>
      </div>`;
    this.curtainEl.hidden = false;
    this.curtainEl.querySelector<HTMLElement>('[data-sys="reveal"]')?.focus();
    this.refreshHud();
  }

  /** Cierra la partida: guarda la estadística de la sesión y muestra el podio. */
  protected endMatch(winners: number[], detail: string): void {
    this.clearTimers();
    this.curtainOn = false;
    this.curtainEl.hidden = true;
    const humanWon = winners.includes(0);
    const solo = this.mode === 'solo';
    const s = this.session;
    s.matches++;
    s.score += this.scores[0] ?? 0;
    if (solo) {
      const outcome = humanWon ? 'win' : winners.length ? 'loss' : 'draw';
      s.perf.push(soloPerformance(outcome, this.level));
      s.streak = humanWon ? s.streak + 1 : 0;
      s.bestStreak = Math.max(s.bestStreak, s.streak);
      if (humanWon) s.wins++;
      else if (winners.length) s.losses++;
    } else {
      s.party = true;
      if (winners.length) s.wins++;
    }
    if (humanWon || !solo) synthAudio.puzzleSuccess(3);
    else synthAudio.shiftTransition();
    this.outcome = { winners, detail };
    this.screen = 'result';
    this.render();
  }

  /** Repinta el panel conservando el foco por `data-act`/`data-arg`. */
  protected render(): void {
    if (this.destroyed || this.curtainOn) return;
    const active = document.activeElement;
    let focusSel = '';
    if (active instanceof HTMLElement && this.panelEl.contains(active)) {
      const { act, sys, arg } = active.dataset;
      const key = act ? `data-act="${act}"` : sys ? `data-sys="${sys}"` : '';
      if (key) focusSel = `[${key}]${arg !== undefined ? `[data-arg="${arg}"]` : ''}`;
    }
    const body =
      this.screen === 'setup' ? this.setupHtml() : this.screen === 'result' ? this.resultHtml() : this.view();
    this.panelEl.innerHTML = this.screen === 'play' ? this.barHtml() + `<div class="oa-party-body">${body}</div>` : body;
    if (focusSel) this.panelEl.querySelector<HTMLElement>(focusSel + ':not(:disabled)')?.focus();
    this.liveEl.textContent = this.panelEl.querySelector('.oa-party-status')?.textContent ?? '';
    this.refreshHud();
  }

  // ---------- MiniGame ----------

  public mount(ctx: GameContext): void {
    this.ctx = ctx;
    ctx.container.innerHTML = '';
    this.rootEl = document.createElement('div');
    this.rootEl.className = `oa-party${this.config.is3D ? ' is-3d' : ''}`;
    this.rootEl.style.setProperty('--party-accent', this.config.accent);
    this.rootEl.innerHTML = `
      <div class="oa-party-view" hidden></div>
      <div class="oa-party-panel"></div>
      <div class="oa-party-curtain" hidden></div>
      <div class="oa-sr-only" aria-live="polite"></div>`;
    ctx.container.appendChild(this.rootEl);
    this.viewEl = this.rootEl.querySelector('.oa-party-view')!;
    this.panelEl = this.rootEl.querySelector('.oa-party-panel')!;
    this.curtainEl = this.rootEl.querySelector('.oa-party-curtain')!;
    this.liveEl = this.rootEl.querySelector('[aria-live]')!;

    this.rootEl.addEventListener('click', this.onClick);
    this.panelEl.addEventListener('input', this.onInput);
    window.addEventListener('keydown', this.onKeyDown);
    ctx.setControls?.(this.config.controls);
    this.render();
  }

  public update(dt: number, _elapsed?: number): void {
    if (this.paused || this.destroyed) return;
    if (this.timers.length) {
      const due: (() => void)[] = [];
      this.timers = this.timers.filter((t) => {
        t.left -= dt;
        if (t.left > 0) return true;
        due.push(t.fn);
        return false;
      });
      due.forEach((fn) => fn());
    }
    this.tick(dt);
  }

  public onResize(): void {}

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public getMetrics(): Omit<RunMetrics, 'modeId' | 'durationSec' | 'difficulty' | 'peakIntensity'> {
    const s = this.session;
    const solo = !s.party;
    const decided = s.wins + s.losses;
    return {
      score: s.score,
      maxCombo: s.bestStreak,
      survived: true,
      hits: s.wins,
      misses: s.losses,
      puzzlesSolved: s.matches,
      accuracy: solo && decided ? (s.wins / decided) * 100 : undefined,
      partySession: s.party,
      axisPerformances:
        solo && s.perf.length
          ? { [this.config.axis]: Math.round(s.perf.reduce((a, b) => a + b, 0) / s.perf.length) }
          : {},
    };
  }

  public destroy(): void {
    this.destroyed = true;
    this.clearTimers();
    window.removeEventListener('keydown', this.onKeyDown);
    this.rootEl?.remove();
  }

  // ---------- Eventos ----------

  private onClick = (e: MouseEvent): void => {
    if (this.paused || this.destroyed) return;
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act],[data-sys]');
    if (!el || (el as HTMLButtonElement).disabled || !this.rootEl.contains(el)) return;
    if (el.dataset.sys) this.system(el.dataset.sys, el.dataset.arg ?? '');
    else if (this.screen === 'play' && !this.curtainOn) this.action(el.dataset.act as string, el.dataset.arg ?? '');
  };

  private onInput = (e: Event): void => {
    const input = e.target as HTMLInputElement;
    if (input.dataset.name === undefined) return;
    this.setupState.names[Number(input.dataset.name)] = input.value;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.paused || this.destroyed || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target as HTMLElement | null;
    if (isTypingTarget(target) || this.curtainOn) return;
    // Enter y Espacio sobre un botón enfocado son del botón (clic nativo).
    if ((e.key === 'Enter' || e.key === ' ') && target?.closest('button')) return;
    if (this.screen === 'setup') {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.begin();
      }
    } else if (this.screen === 'result') {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.begin();
      }
    } else this.key(e);
  };

  private system(sys: string, arg: string): void {
    const st = this.setupState;
    if (sys === 'reveal') {
      const reveal = this.curtainReveal;
      this.curtainOn = false;
      this.curtainReveal = null;
      this.curtainEl.hidden = true;
      synthAudio.uiClick();
      reveal?.();
    } else if (sys === 'mode') {
      st.mode = arg === 'party' ? 'party' : 'solo';
      this.render();
    } else if (sys === 'count') {
      if (st.mode === 'solo') st.soloBots = Number(arg);
      else st.partyCount = Number(arg);
      this.render();
    } else if (sys === 'variant') {
      const cut = arg.indexOf(':');
      this.options[arg.slice(0, cut)] = arg.slice(cut + 1);
      this.render();
    } else if (sys === 'start' || sys === 'rematch') this.begin();
    else if (sys === 'setup') {
      this.clearTimers();
      this.viewEl.hidden = true;
      this.screen = 'setup';
      this.render();
    } else if (sys === 'finish') this.ctx.finish(this.getMetrics());
  }

  // ---------- Partida ----------

  private resetOptions(): void {
    this.options = {};
    for (const v of this.config.variants ?? []) this.options[v.id] = v.options[0][0];
  }

  private begin(): void {
    const c = this.config;
    const st = this.setupState;
    this.mode = st.mode;
    if (this.mode === 'solo') {
      this.players = [resolveNames([st.names[0] ?? ''])[0], ...c.bots.slice(0, st.soloBots)];
    } else {
      this.players = resolveNames(Array.from({ length: st.partyCount }, (_, i) => st.names[i] ?? ''));
    }
    this.scores = this.players.map(() => 0);
    this.screen = 'play';
    this.curtainOn = false;
    this.curtainEl.hidden = true;
    this.clearTimers();
    this.viewEl.hidden = true;
    this.startMatch();
  }

  private refreshHud(): void {
    const playing = this.screen === 'play';
    const mode = this.mode === 'party' ? 'Fiesta' : 'Solitario';
    const bots = this.mode === 'solo' && this.config.bots.length ? ` · Bots ${LEVEL_NAMES[this.level]}` : '';
    this.ctx.setHud({
      phaseLabel: this.config.title,
      subStat: playing ? `${mode}${bots}` : 'Preparación',
      score: playing ? (this.mode === 'solo' ? this.scores[0] ?? 0 : Math.max(0, ...this.scores)) : 0,
    });
  }

  // ---------- Pantallas de la base ----------

  private barHtml(): string {
    const turn = this.activeSeat();
    const unit = this.config.scoreLabel;
    const chips = this.players
      .map(
        (p, i) =>
          `<li class="${i === turn ? 'is-turn' : ''}"><span>${p}</span>${unit ? `<b title="${unit}">${this.scores[i] ?? 0}</b>` : ''}</li>`
      )
      .join('');
    const mode = this.mode === 'party' ? 'Fiesta' : 'Solitario';
    const bots =
      this.mode === 'solo' && this.config.bots.length
        ? `<span class="oa-party-chip" title="Sube o baja con la dificultad de la Pausa">Bots: ${LEVEL_NAMES[this.level]}</span>`
        : '';
    return `<div class="oa-party-bar"><div class="oa-party-bar-head"><span class="oa-party-chip">${mode}</span>${bots}</div>
      <ul class="oa-party-scores" aria-label="Jugadores${unit ? ` y ${unit}` : ''}">${chips}</ul></div>`;
  }

  private chipSeq = 0;

  private chips(sys: string, label: string, items: [string, string][], current: string): string {
    const uid = `oa-pl-${this.chipSeq++}`;
    return `<div class="oa-party-field"><span class="oa-party-label" id="${uid}">${label}</span>
      <div class="oa-party-seg" role="group" aria-labelledby="${uid}">${items
        .map(
          ([value, text]) =>
            `<button type="button" class="oa-party-seg-btn" data-sys="${sys}" data-arg="${esc(value)}" aria-pressed="${value === current}">${text}</button>`
        )
        .join('')}</div></div>`;
  }

  private setupHtml(): string {
    this.chipSeq = 0;
    const c = this.config;
    const st = this.setupState;
    const solo = st.mode === 'solo';
    const modes: [string, string][] = [
      ['solo', c.soloLabel],
      ['party', 'Fiesta: pasar el dispositivo'],
    ];
    const range = (from: number, to: number): [string, string][] =>
      Array.from({ length: to - from + 1 }, (_, i) => [String(from + i), String(from + i)]);

    let count = '';
    if (solo && c.bots.length > Math.max(1, c.minPlayers - 1)) {
      count = this.chips('count', 'Rivales (bots)', range(Math.max(1, c.minPlayers - 1), c.bots.length), String(st.soloBots));
    } else if (!solo && c.maxPlayers > c.minPlayers) {
      count = this.chips('count', 'Jugadores', range(c.minPlayers, c.maxPlayers), String(st.partyCount));
    }

    const humans = solo ? 1 : st.partyCount;
    const names = Array.from({ length: humans }, (_, i) => {
      const label = solo ? 'Tu nombre' : `Jugador ${i + 1}`;
      return `<label>${label}<input type="text" maxlength="16" autocomplete="off" spellcheck="false" data-name="${i}" value="${esc(
        st.names[i] ?? ''
      )}" placeholder="Ej.: ${EXAMPLE_NAMES[i % EXAMPLE_NAMES.length]}"></label>`;
    }).join('');

    const variants = (c.variants ?? [])
      .map((v) => this.chips(`variant`, v.label, v.options.map(([val, text]) => [`${v.id}:${val}`, text]), `${v.id}:${this.options[v.id]}`))
      .join('');

    const help = solo
      ? c.bots.length
        ? `Juegas contra ${st.soloBots === 1 ? 'un bot' : `${st.soloBots} bots`}. Su nivel (${LEVEL_NAMES[this.level]}) sube o baja con la dificultad de la Pausa. Cuenta para tu radar.`
        : 'Juegas tú solo. Cuenta para tu radar.'
      : 'Se pasan el dispositivo: antes de cada turno una cortina oculta lo privado. Da XP ligera y no cambia el radar.';

    return `
      <div class="oa-party-setup">
        <section class="oa-party-card">
          <div class="oa-party-card-head"><span class="oa-party-chip-icon">${partyModeIcon(c.id, 22) ?? Icons.omni(22)}</span><h2>${c.title}</h2></div>
          <p class="oa-party-goal"><strong>Objetivo:</strong> ${c.goal}</p>
        </section>
        <section class="oa-party-card">
          <div class="oa-party-card-head"><span class="oa-party-chip-icon">${Icons.sliders(18)}</span><h3>Cómo quieres jugar</h3></div>
          ${this.chips('mode', 'Modo', modes, st.mode)}
          ${count}
          <div class="oa-party-names">${names}</div>
          ${variants}
          <p class="oa-party-help">${help}</p>
          <div class="oa-party-actions">${'<button type="button" class="oa-btn oa-btn-primary" data-sys="start">Empezar partida</button>'}</div>
        </section>
        <section class="oa-party-card">
          <div class="oa-party-card-head"><span class="oa-party-chip-icon">${Icons.bookOpen(18)}</span><h3>Cómo se juega</h3></div>
          <ol class="oa-party-steps">${c.tutorial.map((t) => `<li>${t}</li>`).join('')}</ol>
          <div class="oa-guide-hints">${c.controls.map((h) => renderControlHintRow(h, this.ctx.isTouch)).join('')}</div>
        </section>
      </div>`;
  }

  private resultHtml(): string {
    const { winners, detail } = this.outcome ?? { winners: [], detail: '' };
    const solo = this.mode === 'solo';
    const lone = this.players.length === 1;
    const joined = winners.map((w) => this.name(w)).join(' y ');
    const headline = lone
      ? winners.length
        ? 'Lo lograste'
        : 'Casi: inténtalo otra vez'
      : !winners.length
      ? 'Empate'
      : solo && winners.includes(0)
      ? 'Ganaste'
      : winners.length === 1
      ? `Ganó ${joined}`
      : `Ganaron ${joined}`;
    const byScore = (a: number, b: number): number => this.scores[b] - this.scores[a];
    const rest = this.players.map((_, i) => i).filter((i) => !winners.includes(i));
    const order = [...[...winners].sort(byScore), ...rest.sort(byScore)];
    const unit = this.config.scoreLabel;
    const podium = order
      .map((seat, i) => {
        const won = winners.includes(seat);
        const place = won ? 1 : i + 1;
        return `<li class="${won ? 'is-winner' : ''}"><span class="oa-party-place">${place}.º</span><span>${this.name(seat)}</span>${
          unit ? `<b>${this.scores[seat]} ${unit}</b>` : ''
        }</li>`;
      })
      .join('');
    const s = this.session;
    const note = solo
      ? 'Al terminar, la sesión se guarda en tu perfil y puede mover tu radar.'
      : 'La Fiesta suma XP ligera y no cambia tu radar ni tus récords.';
    return `
      <div class="oa-party-result">
        <section class="oa-party-card">
          <div class="oa-party-card-head"><span class="oa-party-chip-icon">${Icons.trophy(20)}</span><h2>${headline}</h2></div>
          <p class="oa-party-status">${detail}</p>
          <ol class="oa-party-podium" aria-label="Podio">${podium}</ol>
          <p class="oa-party-help">Sesión: ${s.matches} ${s.matches === 1 ? 'partida' : 'partidas'}${s.wins ? ` · ${s.wins} ${s.wins === 1 ? 'ganada' : 'ganadas'}` : ''}. ${note}</p>
          <div class="oa-party-actions">
            <button type="button" class="oa-btn oa-btn-primary" data-sys="rematch">Revancha</button>
            <button type="button" class="oa-btn" data-sys="setup">Cambiar jugadores</button>
            <button type="button" class="oa-btn" data-sys="finish">Terminar y puntuar</button>
          </div>
        </section>
      </div>`;
  }
}

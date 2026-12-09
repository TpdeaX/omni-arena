import * as THREE from 'three';
import { synthAudio } from '../audio/SynthAudio';
import { btn, createStage3D, PassAndPlayGame, Stage3D } from './tabletop/PassAndPlayShell';
import {
  jitterSapo,
  SAPO_COINS_PER_ROUND,
  SAPO_HOLES,
  SAPO_THROW,
  sapoBotThrow,
  SapoThrowInput,
  SapoThrowResult,
  simulateSapoThrow,
} from './tabletop/ClassicBoardEngines';

const COINS_PER_TURN = 4;
const AIM_MAX = 0.35;
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

export class SapoPeruano3DGame extends PassAndPlayGame {
  private stage: Stage3D | null = null;
  private preview: THREE.Mesh[] = [];
  private coins: THREE.Mesh[] = [];
  private coinGeo!: THREE.CylinderGeometry;
  private coinMat!: THREE.MeshStandardMaterial;

  private turn = 0;
  private aim = 0;
  private power = 0.5;
  private thrown: number[] = [];
  private inTurn = 0;
  private flight: { mesh: THREE.Mesh; result: SapoThrowResult; t: number } | null = null;
  private waiting = false;
  private message = '';
  private drag: { x: number; y: number; aim: number; power: number; moved: boolean } | null = null;

  constructor() {
    super({
      id: 'sapo3d',
      title: 'Sapo Peruano 3D',
      accent: '#a16207',
      goal: 'Lanza fichas de bronce a la mesa del sapo. Entrena puntería y control de fuerza.',
      tutorial: [
        'Arrastra sobre la mesa: a los lados apuntas, hacia abajo cargas fuerza. Al soltar, lanzas.',
        'Cada agujero marca sus puntos; la boca de la rana dorada vale 1000 y gana la partida al instante.',
        `Cada jugador tiene ${SAPO_COINS_PER_ROUND} fichas, en turnos de ${COINS_PER_TURN}.`,
        'La guía de puntos muestra solo el inicio del tiro y la mano tiembla un poco: afina por tanteo.',
      ],
      minPlayers: 2,
      maxPlayers: 4,
      bots: ['Bot Chaski'],
      soloLabel: 'Solitario vs bot',
      controls: [
        { keys: ['←', '→'], touch: 'Arrastrar a los lados', action: 'Apuntar' },
        { keys: ['↑', '↓'], touch: 'Arrastrar abajo', action: 'Fuerza' },
        { keys: ['Espacio'], touch: 'Soltar', action: 'Lanzar', tone: 'primary' },
      ],
      axis: 'aim',
      is3D: true,
      scoreLabel: 'pts',
    });
  }

  private holeLabel(text: string): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const g = canvas.getContext('2d')!;
    g.font = '800 40px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#fdf6e3';
    g.fillText(text, 64, 32);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.34, 0.17),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true })
    );
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  private buildScene(stage: Stage3D): void {
    const mat = (color: number, metalness = 0): THREE.MeshStandardMaterial =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness: metalness ? 0.35 : 0.8 });
    const add = (geo: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.set(x, y, z);
      stage.scene.add(mesh);
      return mesh;
    };
    const top = SAPO_THROW.tableY;
    const wood = mat(0x8a5a2b);
    add(new THREE.BoxGeometry(2.4, 0.12, 2.4), mat(0x15624a), 0, top - 0.06, 0);
    for (const x of [-1.24, 1.24]) add(new THREE.BoxGeometry(0.08, 0.2, 2.56), wood, x, top, 0);
    add(new THREE.BoxGeometry(2.4, 0.6, 0.08), wood, 0, top + 0.22, -1.24);
    for (const [x, z] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
      add(new THREE.BoxGeometry(0.14, top - 0.12, 0.14), wood, x, (top - 0.12) / 2, z);
    }
    add(new THREE.PlaneGeometry(14, 14), mat(0x6f6258), 0, 0, 0).rotation.x = -Math.PI / 2;

    const dark = new THREE.MeshBasicMaterial({ color: 0x0b0b0b });
    const brass = mat(0xd4a017, 0.7);
    for (const hole of SAPO_HOLES) {
      add(new THREE.CircleGeometry(hole.r * 0.82, 32), dark, hole.x, top + 0.003, hole.z).rotation.x = -Math.PI / 2;
      add(new THREE.TorusGeometry(hole.r * 0.84, 0.014, 8, 32), brass, hole.x, top + 0.006, hole.z).rotation.x = -Math.PI / 2;
      const label = this.holeLabel(String(hole.points));
      label.position.set(hole.x, top + 0.008, hole.z + hole.r + 0.06);
      stage.scene.add(label);
    }

    // Rana dorada sentada detrás de su boca (el agujero central).
    const gold = mat(0xf2c230, 0.8);
    const body = add(new THREE.SphereGeometry(0.2, 24, 16), gold, 0, top + 0.13, -0.3);
    body.scale.set(1.15, 0.75, 1);
    add(new THREE.TorusGeometry(0.17, 0.035, 10, 24, Math.PI), gold, 0, top + 0.02, -0.17);
    for (const x of [-0.1, 0.1]) {
      add(new THREE.SphereGeometry(0.065, 16, 12), gold, x, top + 0.29, -0.22);
      add(new THREE.SphereGeometry(0.028, 10, 8), dark, x, top + 0.3, -0.165);
    }

    this.coinGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.035, 24);
    this.coinMat = mat(0xb0732f, 0.8);
    const dot = new THREE.SphereGeometry(0.025, 8, 6);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
    this.preview = Array.from({ length: 10 }, () => add(dot, dotMat, 0, 0, 0));
  }

  protected startMatch(): void {
    this.stage?.dispose();
    this.viewEl.hidden = false;
    this.stage = createStage3D(this.viewEl, 'Mesa del juego del sapo en 3D');
    this.buildScene(this.stage);
    this.coins = [];
    this.thrown = this.players.map(() => 0);
    this.turn = 0;
    this.flight = null;

    const canvas = this.stage.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerCancel);

    this.beginTurn();
    this.onResize();
  }

  protected activeSeat(): number {
    return this.turn;
  }

  private beginTurn(): void {
    for (const c of this.coins) this.stage?.scene.remove(c);
    this.coins = [];
    this.inTurn = 0;
    this.waiting = false;
    this.aim = 0;
    this.power = 0.5;
    this.message = `Turno de ${this.players[this.turn]}.`;
    this.render();
    if (this.isBot(this.turn)) this.after(0.8, () => this.launch(sapoBotThrow(this.level)));
  }

  private launch(input: SapoThrowInput): void {
    if (this.flight || this.waiting || !this.stage) return;
    const mesh = new THREE.Mesh(this.coinGeo, this.coinMat);
    this.stage.scene.add(mesh);
    this.coins.push(mesh);
    const result = simulateSapoThrow(this.isBot(this.turn) ? input : jitterSapo(input));
    this.flight = { mesh, result, t: 0 };
    this.thrown[this.turn]++;
    this.inTurn++;
    synthAudio.dash();
    this.render();
  }

  private land(result: SapoThrowResult, mesh: THREE.Mesh): void {
    const name = this.players[this.turn];
    this.scores[this.turn] += result.points;
    if (result.hole) {
      mesh.visible = false;
      this.message = `${name}: ${result.hole.label}, ${result.points} puntos.`;
      synthAudio.bullseye(result.points / 100);
    } else {
      mesh.position.set(result.x, result.onTable ? SAPO_THROW.tableY + 0.02 : 0.02, result.z);
      mesh.rotation.set(0, 0, 0);
      this.message = result.onTable ? `${name}: quedó sobre la mesa, 0 puntos.` : `${name}: la ficha cayó fuera.`;
      synthAudio.playNoiseBurst(0.07, 0.22, 2500);
    }

    if (result.hole?.id === 'sapo') {
      this.toast('¡Sapo! Victoria instantánea', 'good');
      this.waiting = true;
      const winner = this.turn;
      this.after(1.2, () => this.endMatch([winner], `${this.players[winner]} metió la ficha en la boca de la rana.`));
    } else if (this.inTurn >= COINS_PER_TURN || this.thrown[this.turn] >= SAPO_COINS_PER_ROUND) {
      this.waiting = true;
      this.after(1.5, () => this.passTurn());
    } else if (this.isBot(this.turn)) {
      this.after(0.9, () => this.launch(sapoBotThrow(this.level)));
    }
    this.render();
  }

  private passTurn(): void {
    if (this.thrown.every((n) => n >= SAPO_COINS_PER_ROUND)) {
      const best = Math.max(...this.scores);
      const winners = this.scores.flatMap((s, i) => (s === best ? [i] : []));
      this.endMatch(winners.length === this.players.length ? [] : winners, `Fin de las ${SAPO_COINS_PER_ROUND} fichas.`);
      return;
    }
    this.turn = (this.turn + 1) % this.players.length;
    this.beginTurn();
  }

  private get canThrow(): boolean {
    return !this.paused && this.screen === 'play' && !this.flight && !this.waiting && !this.isBot(this.turn);
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.canThrow) return;
    this.drag = { x: e.clientX, y: e.clientY, aim: this.aim, power: this.power, moved: false };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || this.paused) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.moved ||= Math.hypot(dx, dy) > 12;
    this.aim = clamp(d.aim + dx * 0.0016, -AIM_MAX, AIM_MAX);
    this.power = clamp(d.power + dy * 0.0032, 0, 1);
    this.updateReadout();
  };

  private onPointerUp = (): void => {
    const d = this.drag;
    this.drag = null;
    if (d?.moved && this.canThrow) this.launch({ aim: this.aim, power: this.power });
  };

  private onPointerCancel = (): void => {
    this.drag = null;
  };

  private adjust(dAim: number, dPower: number): void {
    this.aim = clamp(this.aim + dAim, -AIM_MAX, AIM_MAX);
    this.power = clamp(this.power + dPower, 0, 1);
    this.updateReadout();
  }

  private readout(): string {
    return `Dirección ${Math.round((this.aim / AIM_MAX) * 100)} · Fuerza ${Math.round(this.power * 100)}%`;
  }

  private updateReadout(): void {
    const el = this.panelEl.querySelector('[data-readout]');
    if (el) el.textContent = this.readout();
  }

  protected action(act: string, arg: string): void {
    if (!this.canThrow) return;
    if (act === 'aim') this.adjust(Number(arg) * 0.02, 0);
    else if (act === 'power') this.adjust(0, Number(arg) * 0.02);
    else if (act === 'throw') this.launch({ aim: this.aim, power: this.power });
  }

  protected key(e: KeyboardEvent): void {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-0.012, 0],
      ArrowRight: [0.012, 0],
      ArrowUp: [0, 0.02],
      ArrowDown: [0, -0.02],
    };
    if (!this.canThrow) return;
    if (moves[e.key]) {
      e.preventDefault();
      this.adjust(...moves[e.key]);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      this.launch({ aim: this.aim, power: this.power });
    }
  }

  protected view(): string {
    const off = !this.canThrow;
    return `
      <p class="oa-party-status">${this.message}</p>
      <p class="oa-party-help">Fichas usadas: ${this.thrown[this.turn]}/${SAPO_COINS_PER_ROUND} · <span data-readout>${this.readout()}</span></p>
      <div class="oa-party-actions">
        ${btn('aim', 'Izquierda', { arg: -1, disabled: off })}
        ${btn('aim', 'Derecha', { arg: 1, disabled: off })}
        ${btn('power', 'Menos fuerza', { arg: -1, disabled: off })}
        ${btn('power', 'Más fuerza', { arg: 1, disabled: off })}
        ${btn('throw', 'Lanzar ficha', { cls: 'oa-btn-primary', disabled: off })}
      </div>`;
  }

  protected tick(dt: number): void {
    const stage = this.stage;
    if (!stage || this.screen !== 'play') return;
    const { startY, startZ, loft, gravity } = SAPO_THROW;

    if (this.flight) {
      const f = this.flight;
      f.t = Math.min(f.result.flight, f.t + dt);
      f.mesh.position.set(
        f.result.vx * f.t,
        startY + loft * f.t - 0.5 * gravity * f.t * f.t,
        startZ + f.result.vz * f.t
      );
      f.mesh.rotation.x += dt * 14;
      if (f.t >= f.result.flight) {
        this.flight = null;
        this.land(f.result, f.mesh);
      }
    }
    if (this.screen !== 'play') return;

    const guide = simulateSapoThrow({ aim: this.aim, power: this.power });
    const show = this.canThrow;
    this.preview.forEach((dot, i) => {
      const t = (guide.flight * 0.6 * (i + 1)) / this.preview.length;
      dot.visible = show;
      dot.position.set(guide.vx * t, startY + loft * t - 0.5 * gravity * t * t, startZ + guide.vz * t);
    });

    const far = Math.max(1, 1.15 / stage.camera.aspect);
    stage.camera.position.set(0, 3.5 * far, 5.8 * far);
    stage.camera.lookAt(0, 0.7, 0.6);
    stage.render();
  }

  public onResize(): void {
    this.stage?.resize();
    this.stage?.render();
  }

  public setPaused(paused: boolean): void {
    super.setPaused(paused);
    if (paused) this.drag = null;
  }

  public destroy(): void {
    this.coinGeo?.dispose();
    this.coinMat?.dispose();
    this.stage?.dispose();
    this.stage = null;
    super.destroy();
  }
}

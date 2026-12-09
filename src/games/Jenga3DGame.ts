import * as THREE from 'three';
import { synthAudio } from '../audio/SynthAudio';
import { btn, createStage3D, PassAndPlayGame, Stage3D } from './tabletop/PassAndPlayShell';
import {
  canExtractJenga,
  createJengaWorld,
  JENGA_BLOCK,
  jengaAxis,
  jengaBotPick,
  jengaCollapsed,
  jengaSlotPose,
  JengaWorld,
  placeJengaOnTop,
  pullJengaBlock,
  stepJenga,
} from './tabletop/ClassicBoardEngines';

/** Cuánto hay que arrastrar a lo largo del bloque para sacarlo. */
const PULL_OUT = 2.1;

type Phase = 'pick' | 'sliding' | 'held' | 'settling' | 'fallen';

export class Jenga3DGame extends PassAndPlayGame {
  private stage: Stage3D | null = null;
  private jenga!: JengaWorld;
  private meshes: THREE.Mesh[] = [];
  private ghost!: THREE.Mesh;

  private phase: Phase = 'pick';
  private turn = 0;
  private selected = 0;
  private held: number | null = null;
  private offset = 0;
  private botSlide = false;
  private moves = 0;
  private azimuth = 0.75;
  private drag: { x: number; id: number | null; point: THREE.Vector3; plane: THREE.Plane } | null = null;

  constructor() {
    super({
      id: 'jenga3d',
      title: 'Jenga 3D',
      accent: '#b45309',
      goal: 'Saca bloques y apílalos arriba sin derribar la torre. Entrena pulso y lectura de equilibrio.',
      tutorial: [
        'Arrastra un bloque a lo largo de su lado largo hasta que salga (no puedes tocar los pisos de arriba).',
        'Con el bloque en la mano, toca el hueco verde de la cima para colocarlo.',
        'Los bloques del centro suelen ser seguros. Dejar un piso solo con un costado lo tumba.',
        'Arrastra el fondo para girar la cámara. Quien derriba la torre pierde.',
      ],
      minPlayers: 2,
      maxPlayers: 6,
      bots: ['Bot Wari'],
      soloLabel: 'Solitario vs bot',
      controls: [
        { keys: ['↑', '↓', '←', '→'], touch: 'Arrastra el bloque', action: 'Elegir bloque' },
        { keys: ['Espacio'], touch: 'Soltar fuera', action: 'Sacar o colocar', tone: 'primary' },
        { keys: ['Q', 'E'], touch: 'Arrastra el fondo', action: 'Girar cámara' },
      ],
      axis: 'aim',
      is3D: true,
      scoreLabel: 'bloques',
    });
  }

  protected startMatch(): void {
    this.stage?.dispose();
    this.jenga = createJengaWorld();
    this.moves = 0;
    this.turn = 0;
    this.viewEl.hidden = false;
    const stage = createStage3D(this.viewEl, 'Torre de Jenga en 3D');
    this.stage = stage;

    const geo = new THREE.BoxGeometry(JENGA_BLOCK.w * 0.97, JENGA_BLOCK.h * 0.96, JENGA_BLOCK.l);
    const edges = new THREE.EdgesGeometry(geo);
    const line = new THREE.LineBasicMaterial({ color: 0x6b4423 });
    const tones = [0xd9a566, 0xc98f4e, 0xe3b57a];
    this.meshes = this.jenga.blocks.map((b) => {
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: tones[(b.id * 7) % 3], roughness: 0.75 }));
      mesh.add(new THREE.LineSegments(edges, line));
      mesh.userData.block = b.id;
      stage.scene.add(mesh);
      return mesh;
    });
    this.ghost = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: 0x22c55e, transparent: true, opacity: 0.45 })
    );
    stage.scene.add(this.ghost);
    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 4.2, 0.4, 48),
      new THREE.MeshStandardMaterial({ color: 0x3f4a42, roughness: 0.9 })
    );
    table.position.y = -0.21;
    stage.scene.add(table);

    const canvas = stage.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerUp);

    this.beginTurn();
    this.onResize();
  }

  protected activeSeat(): number {
    return this.turn;
  }

  private beginTurn(): void {
    this.phase = 'pick';
    this.held = null;
    this.offset = 0;
    this.botSlide = false;
    if (!canExtractJenga(this.jenga, this.selected) || !this.inTower(this.selected)) {
      this.selected = this.jenga.blocks.find((b) => b.level === 5 && this.inTower(b.id))?.id ?? 0;
    }
    this.render();
    if (this.isBot(this.turn)) {
      this.after(1, () => {
        this.held = jengaBotPick(this.jenga, this.level);
        this.selected = this.held;
        this.offset = 0;
        this.botSlide = true;
        this.phase = 'sliding';
        this.render();
      });
    }
  }

  private inTower(id: number): boolean {
    return this.jenga.world.bodies.includes(this.jenga.blocks[id].body);
  }

  private extract(id: number): void {
    this.held = id;
    this.phase = 'held';
    pullJengaBlock(this.jenga, id);
    synthAudio.playNoiseBurst(0.12, 0.2, 500);
    this.render();
    if (this.isBot(this.turn)) this.after(0.9, () => this.place());
  }

  private place(): void {
    if (this.phase !== 'held' || this.held === null) return;
    placeJengaOnTop(this.jenga, this.held);
    this.held = null;
    this.moves++;
    this.phase = 'settling';
    synthAudio.playNoiseBurst(0.08, 0.25, 900);
    this.render();
    this.after(2.2, () => {
      if (this.phase !== 'settling') return;
      this.scores[this.turn]++;
      this.turn = (this.turn + 1) % this.players.length;
      this.beginTurn();
    });
  }

  private collapse(): void {
    this.phase = 'fallen';
    this.drag = null;
    this.clearTimers();
    synthAudio.damage();
    this.toast(`La torre cayó en el turno de ${this.players[this.turn]}`, 'bad');
    const loser = this.turn;
    this.render();
    this.after(2.5, () => {
      const winners = this.players.map((_, i) => i).filter((i) => i !== loser);
      this.endMatch(winners, `${this.players[loser]} derribó la torre tras ${this.moves} bloques movidos.`);
    });
  }

  private pullKeyboard(): void {
    if (!canExtractJenga(this.jenga, this.selected) || !this.inTower(this.selected)) {
      this.toast('Ese bloque no se puede sacar todavía', 'warn');
      return;
    }
    this.held = this.selected;
    this.offset = 0;
    this.botSlide = true;
    this.phase = 'sliding';
    this.render();
  }

  private moveSelection(dLevel: number, dSlot: number): void {
    const cur = this.jenga.blocks[this.selected];
    const level = Math.max(0, Math.min(this.jenga.topLevel - 1, cur.level + dLevel));
    const slot = (cur.slot + dSlot + 3) % 3;
    const row = this.jenga.blocks.filter((b) => b.level === level && this.inTower(b.id));
    const next = row.find((b) => b.slot === slot) ?? row[0];
    if (next) this.selected = next.id;
    this.render();
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.paused || !this.stage || this.screen !== 'play') return;
    const ray = this.stage.ray(e);
    const targets: THREE.Object3D[] = this.phase === 'held' ? [this.ghost] : this.meshes;
    const hit = ray.intersectObjects(targets, false)[0];
    const mine = !this.isBot(this.turn);
    if (mine && hit && this.phase === 'held') return this.place();
    let id: number | null = null;
    if (mine && hit && this.phase === 'pick') {
      const picked = hit.object.userData.block as number;
      if (canExtractJenga(this.jenga, picked) && this.inTower(picked)) {
        id = this.selected = picked;
        this.render();
      } else {
        this.toast('Los pisos de arriba no se tocan', 'warn');
      }
    }
    const point = hit?.point.clone() ?? new THREE.Vector3();
    this.drag = { x: e.clientX, id, point, plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -point.y) };
    this.stage.renderer.domElement.setPointerCapture(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.drag || !this.stage || this.paused) return;
    if (this.drag.id === null) {
      this.azimuth -= (e.clientX - this.drag.x) * 0.01;
      this.drag.x = e.clientX;
      return;
    }
    const p = this.stage.ray(e).ray.intersectPlane(this.drag.plane, new THREE.Vector3());
    if (!p) return;
    const axis = jengaAxis(this.jenga, this.drag.id);
    this.offset = (p.x - this.drag.point.x) * axis.x + (p.z - this.drag.point.z) * axis.z;
    this.held = this.drag.id;
    if (Math.abs(this.offset) >= PULL_OUT) {
      const id = this.drag.id;
      this.drag = null;
      this.extract(id);
    }
  };

  private onPointerUp = (): void => {
    // Soltar antes de tiempo devuelve el bloque a su sitio.
    if (this.drag?.id !== null && this.phase === 'pick') {
      this.held = null;
      this.offset = 0;
    }
    this.drag = null;
  };

  protected action(act: string): void {
    if (this.isBot(this.turn)) return;
    if (act === 'pull' && this.phase === 'pick') this.pullKeyboard();
    else if (act === 'place') this.place();
  }

  protected key(e: KeyboardEvent): void {
    const key = e.key.toLowerCase();
    if (key === 'q' || key === 'e') {
      this.azimuth += key === 'q' ? 0.2 : -0.2;
      return;
    }
    if (this.isBot(this.turn)) return;
    const arrows: Record<string, [number, number]> = {
      arrowup: [1, 0],
      arrowdown: [-1, 0],
      arrowleft: [0, -1],
      arrowright: [0, 1],
    };
    if (this.phase === 'pick' && arrows[key]) {
      e.preventDefault();
      this.moveSelection(...arrows[key]);
    } else if (key === ' ' || key === 'enter') {
      e.preventDefault();
      if (this.phase === 'pick') this.pullKeyboard();
      else this.place();
    }
  }

  protected view(): string {
    const b = this.jenga.blocks[this.selected];
    const who = this.name(this.turn);
    const status: Record<Phase, string> = {
      pick: `Turno de ${who}: elige un bloque. Marcado: piso ${b.level + 1}, ${['costado A', 'centro', 'costado B'][b.slot]}.`,
      sliding: `${who} está sacando un bloque…`,
      held: `${who} tiene el bloque: colócalo en el hueco verde.`,
      settling: 'La torre se asienta…',
      fallen: 'La torre se derrumbó.',
    };
    const mine = !this.isBot(this.turn);
    return `
      <p class="oa-party-status">${status[this.phase]}</p>
      <div class="oa-party-actions">
        ${btn('pull', 'Sacar bloque marcado', { cls: 'oa-btn-primary', disabled: !mine || this.phase !== 'pick' })}
        ${btn('place', 'Colocar arriba', { disabled: !mine || this.phase !== 'held' })}
      </div>
      <p class="oa-party-help">Bloques movidos: ${this.moves}. Arrastra un bloque para sacarlo o el fondo para girar.</p>`;
  }

  protected tick(dt: number): void {
    const stage = this.stage;
    if (!stage || this.screen !== 'play') return;

    if (this.phase === 'sliding' && this.botSlide && this.held !== null) {
      this.offset += dt * 2.2;
      if (this.offset >= PULL_OUT) this.extract(this.held);
    }
    stepJenga(this.jenga, dt);
    if (this.phase !== 'fallen' && jengaCollapsed(this.jenga, this.held)) this.collapse();

    const selectable = this.phase === 'pick' && !this.isBot(this.turn);
    this.jenga.blocks.forEach((block, i) => {
      const mesh = this.meshes[i];
      const material = mesh.material as THREE.MeshStandardMaterial;
      material.emissive.setHex(selectable && i === this.selected ? 0x5a3a00 : 0x000000);
      if (i === this.held && this.phase === 'held') {
        // El bloque en la mano flota junto a la cima.
        mesh.position.set(3.2, (this.jenga.topLevel + 1) * JENGA_BLOCK.h, 0);
        return;
      }
      mesh.position.set(block.body.position.x, block.body.position.y, block.body.position.z);
      const q = block.body.quaternion;
      mesh.quaternion.set(q.x, q.y, q.z, q.w);
      if (i === this.held) {
        const axis = jengaAxis(this.jenga, i);
        mesh.position.x += axis.x * this.offset;
        mesh.position.z += axis.z * this.offset;
      }
    });

    this.ghost.visible = this.phase === 'held';
    if (this.ghost.visible) {
      const full = this.jenga.topCount === 3;
      const pose = jengaSlotPose(
        full ? this.jenga.topLevel + 1 : this.jenga.topLevel,
        [1, 0, 2][full ? 0 : this.jenga.topCount]
      );
      this.ghost.position.set(pose.x, pose.y, pose.z);
      this.ghost.rotation.set(0, pose.yaw, 0);
    }

    const height = (this.jenga.topLevel + 1) * JENGA_BLOCK.h;
    const dist = (height * 1.55) / Math.min(1, stage.camera.aspect * 1.3);
    stage.camera.position.set(Math.sin(this.azimuth) * dist, height * 0.95, Math.cos(this.azimuth) * dist);
    stage.camera.lookAt(0, height * 0.46, 0);
    stage.render();
  }

  public onResize(): void {
    this.stage?.resize();
    this.stage?.render();
  }

  public setPaused(paused: boolean): void {
    super.setPaused(paused);
    if (paused) this.onPointerUp();
  }

  public destroy(): void {
    this.stage?.dispose();
    this.stage = null;
    super.destroy();
  }
}

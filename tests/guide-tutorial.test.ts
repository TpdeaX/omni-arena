import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { GAME_CATALOG } from '../src/catalog.ts';
import type { GameModeId } from '../src/types.ts';

const src = (rel: string): string => readFileSync(new URL(rel, import.meta.url), 'utf8');
const EMOJI_RE = /\p{Extended_Pictographic}/u;

test('Tutorial por defecto: el 100% de los juegos trae pasos, controles, secciones y ejemplo', () => {
  const entries = Object.entries(GAME_CATALOG) as [GameModeId, (typeof GAME_CATALOG)[GameModeId]][];
  assert.ok(entries.length >= 44);
  for (const [id, desc] of entries) {
    const g = desc.guide;
    assert.ok(g.howToPlay.length >= 3, `${id}: howToPlay >= 3`);
    assert.ok(g.controls.length >= 1, `${id}: controls >= 1`);
    assert.ok(g.example.frames.length >= 1, `${id}: al menos un ejemplo`);
    const sections = g.sectionTutorials ?? [];
    assert.ok(sections.length >= 2, `${id}: sectionTutorials >= 2 (tiene ${sections.length})`);
    for (const sec of sections) {
      assert.ok(sec.name.trim().length > 2 && sec.tip.trim().length > 15, `${id}: sección "${sec.name}" incompleta`);
      assert.equal(EMOJI_RE.test(sec.name + sec.tip), false, `${id}: emoji en sección`);
    }
  }
});

test('GuideOverlay: tutorial en pasos con pie fijo y API pública intacta', () => {
  const code = src('../src/ui/GuideOverlay.ts');
  // API pública usada por Hub, NeuroLab, GameShell y los juegos nuevos.
  assert.match(code, /export class GuideOverlay/);
  assert.match(code, /export function getModeIconSvg/);
  assert.match(code, /export function renderControlHintRow/);
  assert.match(code, /context: 'hub'/);
  assert.match(code, /context: 'ingame'/);
  assert.match(code, /public open\(\): void/);
  assert.match(code, /public close\(skipRestoreFocus = false\): void/);
  // Los mismos botones que ya conocen Hub y GameShell.
  for (const id of ['oa-guide-practice', 'oa-guide-challenge', 'oa-guide-resume', 'oa-guide-restart-practice', 'oa-guide-restart-challenge', 'oa-guide-close']) {
    assert.ok(code.includes(`id="${id}"`), `falta #${id}`);
  }
  // Pasos: pestañas + contador "Paso X de N" + Anterior/Siguiente.
  assert.match(code, /role="tablist"/);
  assert.match(code, /role="tabpanel"/);
  assert.match(code, /Paso 1 de \$\{GUIDE_STEP_LABELS\.length\}/);
  assert.match(code, /GUIDE_STEP_LABELS = \['Cómo se juega y ejemplo', 'Controles y secciones'\]/);
  assert.match(code, /id="oa-guide-step-prev"/);
  assert.match(code, /id="oa-guide-step-next"/);
  // El pie (dificultad, infinito, acciones) queda fuera de los paneles.
  assert.ok(code.indexOf('class="oa-guide-foot"') > code.lastIndexOf('id="oa-guide-panel-1"'));
});

test('GuideOverlay: cabe en 1280x720 (ancho 1040, encabezado y pie fijos, sin scroll del modal)', () => {
  const css = src('../src/styles/guide-steps.css');
  assert.match(css, /width: min\(1040px, calc\(100vw - 32px\)\)/);
  assert.match(css, /overflow: clip/);
  assert.match(css, /\.oa-guide-foot \{/);
  assert.match(css, /\.oa-guide-panel\[hidden\] \{\s*display: none/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

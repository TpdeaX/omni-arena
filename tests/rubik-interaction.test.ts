import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { applyMove, createSolvedCube, isSolved } from '../src/games/rubik/rubikEngine.ts';
import { resolveCubeDragMove, resolveRightClickMove } from '../src/games/rubik/rubikDragHelper.ts';

const game = readFileSync(new URL('../src/games/RubikCube3DGame.ts', import.meta.url), 'utf8');

test('Rubik: el teclado U/D/L/R/F/B con Shift y apóstrofo sigue intacto', () => {
  for (const [code, face] of [['KeyU', 'U'], ['KeyD', 'D'], ['KeyL', 'L'], ['KeyR', 'R'], ['KeyF', 'F'], ['KeyB', 'B']]) {
    assert.match(game, new RegExp(`${code}: '${face}'`), `falta la tecla ${code}`);
  }
  assert.match(game, /const useCcw = e\.shiftKey !== this\.ccwMode/);
  assert.match(game, /code === 'Quote'/);
  assert.match(game, /code === 'KeyV'/);
});

test('Rubik: arrastre de pegatina, clic derecho, doble clic y órbita conviven en el mismo canvas', () => {
  assert.match(game, /addEventListener\('pointerdown', this\.onCubePointerDown, \{ capture: true \}/);
  assert.match(game, /addEventListener\('contextmenu'/);
  assert.match(game, /addEventListener\('dblclick', this\.onCubeDoubleClick/);
  assert.match(game, /len < 18/, 'umbral de 18 px antes de girar la capa');
  assert.match(game, /this\.controls\.enabled = false/, 'arrastrar una pegatina no orbita la cámara');
  assert.match(game, /this\.controls\.mouseButtons\.MIDDLE = THREE\.MOUSE\.ROTATE/);
  // Las teclas del giro no se bloquean mientras se arrastra: solo la pausa corta el arrastre.
  assert.match(game, /if \(paused\) this\.endFaceDrag\(\)/);
});

test('Rubik: el clic derecho gira antihorario y el giro inverso deja el cubo resuelto', () => {
  let cube = createSolvedCube();
  for (const normal of [
    { x: 0, y: 1, z: 0 },
    { x: 0, y: -1, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: -1, y: 0, z: 0 },
    { x: 0, y: 0, z: 1 },
    { x: 0, y: 0, z: -1 },
  ]) {
    const ccw = resolveRightClickMove(normal);
    assert.ok(ccw && ccw.endsWith("'"), 'clic derecho = antihorario');
    cube = applyMove(applyMove(cube, ccw), ccw.slice(0, -1) as typeof ccw);
  }
  assert.equal(isSolved(cube), true);
});

test('Rubik: el arrastre ignora la capa central y los gestos paralelos a la normal', () => {
  const n = { x: 0, y: 0, z: 1 };
  assert.equal(resolveCubeDragMove(n, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }), null);
  assert.equal(resolveCubeDragMove(n, { x: 0, y: 0, z: 1 }, { x: 1, y: 1, z: 1 }), null);
});

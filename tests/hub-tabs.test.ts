import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { ACADEMY_IDS, GAME_CATALOG, STANDALONE_IDS } from '../src/catalog.ts';
import { NEUROLAB_CORE_IDS } from '../src/state/NeuroStore.ts';
import { countTabs, matchesTab, TAB_ORDER } from '../src/ui/hubTabs.ts';

const src = (rel: string): string => readFileSync(new URL(rel, import.meta.url), 'utf8');

test('Hub: pestañas en orden, con NeuroLab y Mesa y Fiesta dentro del mismo Hub', () => {
  assert.deepEqual(
    TAB_ORDER.map((t) => t.id),
    ['academy', 'neurolab', 'boardparty', 'dexterity2d', 'action3d', 'all']
  );
  assert.equal(TAB_ORDER.find((t) => t.id === 'neurolab')?.label, 'NeuroLab');
  assert.equal(TAB_ORDER.find((t) => t.id === 'boardparty')?.label, 'Mesa y Fiesta');
});

test('Hub: conteos por pestaña', () => {
  const counts = countTabs();
  assert.equal(counts.all, STANDALONE_IDS.length);
  assert.equal(counts.academy, ACADEMY_IDS.length, 'Academias no suma los juegos de Mesa y Fiesta');
  assert.equal(counts.neurolab, NEUROLAB_CORE_IDS.length);
  assert.equal(counts.neurolab, 7);
  const board = STANDALONE_IDS.filter((id) => {
    const d = GAME_CATALOG[id];
    return d.category === 'boardparty' || Boolean(d.tags?.includes('boardparty'));
  });
  assert.equal(counts.boardparty, board.length);
  for (const id of ['chess2d', 'checkers2d', 'poker2d'] as const) {
    assert.ok(board.includes(id), `${id} aparece también en Mesa y Fiesta`);
  }
});

test('Hub: Ajedrez, Damas y Póker están en Academias y en Mesa y Fiesta; NeuroLab no lista juegos', () => {
  assert.equal(matchesTab('chess2d', 'academy', 'all'), true);
  assert.equal(matchesTab('chess2d', 'boardparty', 'all'), true);
  assert.equal(matchesTab('aim3d', 'boardparty', 'all'), false);
  assert.equal(STANDALONE_IDS.some((id) => matchesTab(id, 'neurolab', 'all')), false);
});

test('Hub: las 7 disciplinas NeuroLab se filtran en Academias (subfiltro neuro), sin duplicarlas en el panel', () => {
  const inAcademy = STANDALONE_IDS.filter((id) => matchesTab(id, 'academy', 'neuro'));
  assert.deepEqual([...inAcademy].sort(), [...NEUROLAB_CORE_IDS].sort());
  const view = src('../src/ui/NeuroLabView.ts');
  assert.doesNotMatch(view, /NEUROLAB_CORE_IDS/, 'el panel no vuelve a pintar las 7 tarjetas');
  assert.match(view, /oa-nl-show-academy/, 'el panel lleva a Academias > NeuroLab');
});

test('NeuroLab integrado: sin pantalla propia ni barra superior duplicada', () => {
  const view = src('../src/ui/NeuroLabView.ts');
  assert.doesNotMatch(view, /oa-topbar|renderEcoSwitchBar|oa-nl-back|oa-nl-theme/);
  assert.doesNotMatch(view, /new GuideOverlay/, 'la guía la abre el Hub');

  const hub = src('../src/ui/HubView.ts');
  assert.match(hub, /id="oa-hub-neurolab"/, 'el Hub monta el panel NeuroLab en su pestaña');
  assert.match(hub, /launchOrGuide/, 'NeuroLab lanza juegos pasando por la guía');
  assert.doesNotMatch(hub, /<select/, 'ningún <select> nativo en el Hub');

  const main = src('../src/main.ts');
  assert.doesNotMatch(main, /new NeuroLabView/, 'main.ts ya no abre una pantalla NeuroLab aparte');
  assert.match(main, /hubTab: 'neurolab'/, 'las sesiones vuelven al Hub en la pestaña NeuroLab');
});

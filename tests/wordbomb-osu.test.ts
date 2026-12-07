import test from 'node:test';
import assert from 'node:assert/strict';

import {
  EN_DICT,
  ES_DICT,
  generateWordBombPrompt,
  getMatchesForFragment,
  validateWordBombSubmission,
} from '../src/games/wordbomb/wordBombEngine.ts';
import {
  createOsuGeneratorState,
  judgeOsuTiming,
  scheduleCatchFruitsAhead,
  scheduleManiaNotesAhead,
  scheduleOsuNotesAhead,
  scheduleTaikoNotesAhead,
  type CatchFruit,
  type ManiaNote,
  type OsuNote,
  type TaikoNote,
} from '../src/games/osu/osuBeatmap.ts';

test('wordBombEngine: diccionarios ES y EN cargados con > 600 palabras cada uno', () => {
  assert.ok(ES_DICT.size > 600, `ES_DICT tiene ${ES_DICT.size}`);
  assert.ok(EN_DICT.size > 600, `EN_DICT tiene ${EN_DICT.size}`);
});

test('wordBombEngine: valida cualquier palabra real del diccionario (no única) y normaliza tildes', () => {
  const used = new Set<string>();
  const r1 = validateWordBombSubmission('trabajo', 'TR', 'es', used);
  assert.equal(r1.valid, true);
  assert.equal(r1.normalized, 'trabajo');

  const r2 = validateWordBombSubmission('ESTRELLA', 'TR', 'es', used);
  assert.equal(r2.valid, true);

  const rAccent = validateWordBombSubmission('árbol', 'RB', 'es', used);
  assert.equal(rAccent.valid, true);
  assert.equal(rAccent.normalized, 'arbol');

  // En modo bilingüe acepta inglés y español
  const rEn = validateWordBombSubmission('train', 'TR', 'both', used);
  assert.equal(rEn.valid, true);
  assert.equal(rEn.matchedLang, 'en');

  // Rechaza repetidas y palabras sin el fragmento
  used.add('trabajo');
  const rRepeat = validateWordBombSubmission('trabajo', 'TR', 'es', used);
  assert.equal(rRepeat.valid, false);
  assert.equal(rRepeat.reason, 'already_used');

  const rMissing = validateWordBombSubmission('casa', 'TR', 'es', used);
  assert.equal(rMissing.valid, false);
  assert.equal(rMissing.reason, 'missing_fragment');
});

test('wordBombEngine: genera fragmentos de 1, 2 y 3 letras siempre resolubles', () => {
  const used = new Set<string>();
  for (const lang of ['es', 'en', 'both'] as const) {
    for (let round = 1; round <= 12; round++) {
      const prompt = generateWordBombPrompt(lang, 1.0, round, used);
      assert.ok(prompt.length >= 1 && prompt.length <= 3);
      assert.equal(prompt.fragment.length, prompt.length);
      const matches = getMatchesForFragment(prompt.fragment, lang, used);
      assert.ok(matches.length >= 4, `${lang} ${prompt.fragment} tiene pocos matches: ${matches.length}`);
    }
  }
});

test('osuBeatmap: judgeOsuTiming clasifica 300, 100, 50 y miss según milisegundos', () => {
  assert.equal(judgeOsuTiming(0.02).grade, '300');
  assert.equal(judgeOsuTiming(-0.05).grade, '300');
  assert.equal(judgeOsuTiming(0.09).grade, '100');
  assert.equal(judgeOsuTiming(-0.15).grade, '50');
  assert.equal(judgeOsuTiming(0.25).grade, 'miss');
});

test('osuBeatmap: scheduleOsuNotesAhead genera círculos y sliders dentro de límites seguros', () => {
  const notes: OsuNote[] = [];
  const state = createOsuGeneratorState(1.0);
  scheduleOsuNotesAhead(notes, state, 12.0, 0.5, 1.1);

  assert.ok(notes.length >= 12, `Debe generar >= 12 notas, generó ${notes.length}`);
  for (const n of notes) {
    assert.ok(n.x >= 0.14 && n.x <= 0.86, `x fuera de rango: ${n.x}`);
    assert.ok(n.y >= 0.18 && n.y <= 0.82, `y fuera de rango: ${n.y}`);
    assert.ok(n.comboNum >= 1);
    if (n.kind === 'slider') {
      assert.ok(n.endX !== undefined && n.endY !== undefined);
      assert.ok(n.endTime > n.hitTime);
    }
  }
});

test('osuBeatmap: Taiko, Catch y Mania 4K generan notas válidas para los 4 modos', () => {
  const taiko: TaikoNote[] = [];
  scheduleTaikoNotesAhead(taiko, createOsuGeneratorState(0.5), 8.0, 0.5, 1.1);
  assert.ok(taiko.length >= 10);
  assert.ok(taiko.every((n) => ['don', 'kat', 'big_don', 'big_kat'].includes(n.kind)));

  const fruits: CatchFruit[] = [];
  scheduleCatchFruitsAhead(fruits, createOsuGeneratorState(0.5), 8.0, 0.5, 1.1);
  assert.ok(fruits.length >= 10);
  assert.ok(fruits.every((f) => f.x >= 0.12 && f.x <= 0.88));

  const mania: ManiaNote[] = [];
  scheduleManiaNotesAhead(mania, createOsuGeneratorState(0.5), 8.0, 0.5, 1.1);
  assert.ok(mania.length >= 10);
  assert.ok(mania.every((m) => m.lane >= 0 && m.lane <= 3 && m.endTime >= m.hitTime));
});

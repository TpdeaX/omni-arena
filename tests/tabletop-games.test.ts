import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { BOARDPARTY_IDS, GAME_CATALOG, STANDALONE_IDS } from '../src/catalog.ts';
import { createSeededRng } from '../src/games/neuro/neuroEngines.ts';
import {
  autoPlaceFleet,
  c4BotMove,
  c4DropRow,
  c4Winner,
  cachoTotal,
  createC4Board,
  createDominoSet,
  createDominoState,
  createJengaWorld,
  createNavalBoard,
  dominoEnds,
  dominoHasMove,
  fireAt,
  fleetSunk,
  JENGA_LEVELS,
  jengaCollapsed,
  NAVAL_FLEET,
  playDomino,
  placeShip,
  SAPO_COINS_PER_ROUND,
  SAPO_HOLES,
  scoreCacho,
  stepJenga,
  wakeJenga,
} from '../src/games/tabletop/ClassicBoardEngines.ts';
import { botLevelFor, cleanName, resolveNames, soloPerformance } from '../src/games/tabletop/partyLogic.ts';
import {
  canPlayUno,
  charadeHints,
  createPromptDeck,
  createUnoDeck,
  createUnoState,
  dealImpostor,
  isValidTutiAnswer,
  matchesGuess,
  penalizeForgottenUno,
  playUno,
  PROMPT_CATEGORIES,
  scoreTuti,
  spinLetter,
  tallyImpostorVotes,
  TUTI_LETTERS,
  unoHandPoints,
} from '../src/games/tabletop/PartyDeckEngine.ts';

describe('Mesa y Fiesta: catálogo', () => {
  it('las 11 fichas están en STANDALONE_IDS, con categoría y etiqueta boardparty', () => {
    assert.equal(BOARDPARTY_IDS.length, 11);
    for (const id of BOARDPARTY_IDS) {
      assert.ok(STANDALONE_IDS.includes(id), `${id} falta en STANDALONE_IDS`);
      assert.equal(GAME_CATALOG[id].category, 'boardparty');
      assert.ok(GAME_CATALOG[id].tags?.includes('boardparty'));
      assert.ok((GAME_CATALOG[id].guide.sectionTutorials?.length ?? 0) >= 2, `${id}: faltan tutoriales`);
    }
  });

  it('las 3 academias de tablero llevan la etiqueta sin cambiar de categoría', () => {
    for (const id of ['chess2d', 'checkers2d', 'poker2d'] as const) {
      assert.equal(GAME_CATALOG[id].category, 'academy');
      assert.ok(GAME_CATALOG[id].tags?.includes('boardparty'));
    }
  });
});

describe('Mesa y Fiesta: nombres y nivel de bots', () => {
  it('cleanName quita caracteres que romperían el HTML y limita a 16', () => {
    assert.equal(cleanName('  <b>Ana</b> "x"  '), 'bAna/b x');
    assert.equal(cleanName('a'.repeat(40)).length, 16);
  });

  it('resolveNames rellena vacíos y desambigua repetidos', () => {
    assert.deepEqual(resolveNames(['', 'Ana', 'Ana']), ['Jugador 1', 'Ana', 'Ana 3']);
  });

  it('botLevelFor respeta la dificultad fija, la práctica y los umbrales adaptativos', () => {
    assert.equal(botLevelFor('chill', 2), 0);
    assert.equal(botLevelFor('standard', 2), 1);
    assert.equal(botLevelFor('hyper', 0.5), 2);
    assert.equal(botLevelFor('hyper', 2, true), 0);
    assert.deepEqual([0.9, 1.1, 1.5].map((i) => botLevelFor('adaptive', i)), [0, 1, 2]);
  });

  it('soloPerformance premia ganar a bots más fuertes y queda en 0..1000', () => {
    assert.ok(soloPerformance('win', 2) > soloPerformance('win', 0));
    assert.ok(soloPerformance('win', 0) > soloPerformance('draw', 0));
    assert.ok(soloPerformance('draw', 0) > soloPerformance('loss', 0));
    assert.ok(soloPerformance('win', 2) <= 1000 && soloPerformance('loss', 0) >= 0);
  });
});

describe('UNO', () => {
  it('el mazo tiene 108 cartas con ids únicos', () => {
    const deck = createUnoDeck();
    assert.equal(deck.length, 108);
    assert.equal(new Set(deck.map((c) => c.id)).size, 108);
  });

  it('reparte 7 cartas y abre con un número simple', () => {
    const s = createUnoState(4, 'uno', createSeededRng(7));
    assert.ok(s.hands.every((h) => h.length === 7));
    assert.match(s.discard[0].value, /^[0-9]$/);
  });

  it('Salta quita el turno, +2 hace robar y olvidar UNO se penaliza', () => {
    const s = createUnoState(3, 'uno', createSeededRng(3));
    s.discard = [{ id: 900, color: 'r', value: '3' }];
    s.color = 'r';
    s.turn = 0;
    s.hands[0] = [
      { id: 901, color: 'r', value: 'skip' },
      { id: 902, color: 'r', value: '5' },
    ];
    assert.equal(canPlayUno(s, { id: 1, color: 'g', value: '9' }), false);
    assert.equal(playUno(s, 901, null, false), true);
    assert.equal(s.turn, 2, 'el siguiente jugador pierde el turno');
    assert.equal(s.forgotUno, 0, 'quedó con 1 carta sin cantar UNO');
    const before = s.hands[0].length;
    assert.equal(penalizeForgottenUno(s, createSeededRng(1)), true);
    assert.equal(s.hands[0].length, before + 2);

    s.turn = 2;
    s.hands[2] = [
      { id: 903, color: 'r', value: '+2' },
      { id: 904, color: 'g', value: '1' },
    ];
    const victim = s.hands[0].length;
    assert.equal(playUno(s, 903, null, true, createSeededRng(2)), true);
    assert.equal(s.hands[0].length, victim + 2, 'el jugador siguiente (el 0) roba 2');
  });

  it('un comodín exige elegir color y en 8 Locos el 8 es comodín', () => {
    const s = createUnoState(2, 'ochos', createSeededRng(5));
    s.turn = 0;
    s.hands[0] = [{ id: 950, color: 'r', value: '8' }, { id: 951, color: 'g', value: '2' }];
    s.color = 'b';
    s.discard = [{ id: 949, color: 'b', value: '4' }];
    assert.equal(playUno(s, 950, null, false), false);
    assert.equal(playUno(s, 950, 'y', false), true);
    assert.equal(s.color, 'y');
  });

  it('unoHandPoints suma 50 por comodín y 20 por especial', () => {
    assert.equal(
      unoHandPoints([
        { id: 1, color: 'w', value: 'wild' },
        { id: 2, color: 'r', value: 'skip' },
        { id: 3, color: 'g', value: '7' },
      ]),
      77
    );
  });
});

describe('Tuti Fruti', () => {
  it('la ruleta no repite letras hasta agotarlas', () => {
    const rng = createSeededRng(11);
    const used: string[] = [];
    for (let i = 0; i < TUTI_LETTERS.length; i++) used.push(spinLetter(used, rng));
    assert.equal(new Set(used).size, TUTI_LETTERS.length);
  });

  it('valida letra inicial, tildes y basura', () => {
    assert.equal(isValidTutiAnswer('Árbol', 'A'), true);
    assert.equal(isValidTutiAnswer('Tigre', 'A'), false);
    assert.equal(isValidTutiAnswer('aaa', 'A'), false);
    assert.equal(isValidTutiAnswer('a', 'A'), false);
  });

  it('puntúa 100 única, 50 repetida y 0 tachada', () => {
    const sheets = [['Ana', 'Alpaca'], ['Ana', 'Ardilla']];
    assert.deepEqual(scoreTuti(sheets, 'A'), [[50, 100], [50, 100]]);
    assert.deepEqual(scoreTuti(sheets, 'A', new Set(['1:0'])), [[100, 100], [0, 100]]);
  });
});

describe('Cacho peruano', () => {
  it('puntúa figuras y la Dormida solo servida', () => {
    assert.equal(scoreCacho([3, 3, 3, 1, 5], 'trenes'), 9);
    assert.equal(scoreCacho([1, 2, 3, 4, 5], 'escalera'), 20);
    assert.equal(scoreCacho([1, 2, 3, 4, 5], 'escalera', true), 25);
    assert.equal(scoreCacho([2, 2, 3, 3, 3], 'full'), 30);
    assert.equal(scoreCacho([4, 4, 4, 4, 1], 'poker'), 40);
    assert.equal(scoreCacho([6, 6, 6, 6, 6], 'generala'), 50);
    assert.equal(scoreCacho([6, 6, 6, 6, 6], 'dormida'), 0);
    assert.equal(scoreCacho([6, 6, 6, 6, 6], 'dormida', true), 100);
    assert.equal(cachoTotal({ balas: 3, full: 30 }), 33);
  });
});

describe('Batalla naval', () => {
  it('la flota se coloca al azar sin solaparse y los barcos caben', () => {
    const board = autoPlaceFleet(createSeededRng(9));
    assert.equal(board.ships.length, NAVAL_FLEET.length);
    const cells = board.ships.flatMap((s) => s.cells);
    assert.equal(new Set(cells).size, NAVAL_FLEET.reduce((a, s) => a + s.len, 0));
    assert.ok(cells.every((c) => c >= 0 && c < 100));
  });

  it('rechaza barcos que se salen o se solapan; agua, tocado, hundido y repetido', () => {
    const board = createNavalBoard();
    assert.equal(placeShip(board, 8, true), false, 'el portaaviones (5) no cabe desde la columna 8');
    assert.equal(placeShip(board, 0, true), true);
    assert.equal(placeShip(board, 0, false), false, 'el acorazado se solaparía en la casilla 0');
    assert.equal(placeShip(board, 20, true), true, 'acorazado libre en la fila 3');
    assert.equal(fireAt(board, 99), 'water');
    assert.equal(fireAt(board, 99), 'repeat');
    assert.equal(fireAt(board, 0), 'hit');
    for (const c of [1, 2, 3]) fireAt(board, c);
    assert.equal(fireAt(board, 4), 'sunk');
    assert.equal(fleetSunk(board), false);
  });
});

describe('Conecta 4', () => {
  it('la ficha cae a la casilla libre más baja y la columna llena devuelve -1', () => {
    const b = createC4Board();
    assert.equal(c4DropRow(b, 3), 5);
    b[5 * 7 + 3] = 1;
    assert.equal(c4DropRow(b, 3), 4);
    for (let r = 0; r < 6; r++) b[r * 7] = 1 + (r % 2);
    assert.equal(c4DropRow(b, 0), -1);
  });

  it('detecta cuatro en línea y el bot gana o bloquea', () => {
    const b = createC4Board();
    for (let c = 0; c < 4; c++) b[5 * 7 + c] = 1;
    assert.equal(c4Winner(b)?.player, 1);

    const win = createC4Board();
    for (let c = 0; c < 3; c++) win[5 * 7 + c] = 2;
    assert.equal(c4BotMove(win, 2, 1), 3, 'completa su propia línea');

    const block = createC4Board();
    for (let c = 1; c < 4; c++) block[5 * 7 + c] = 1;
    block[5 * 7] = 2;
    assert.equal(c4BotMove(block, 2, 1), 4, 'bloquea la línea de 3 rival');
  });
});

describe('Dominó doble 6', () => {
  it('el juego tiene 28 fichas y se reparten 7 por mano', () => {
    assert.equal(createDominoSet().length, 28);
    const s = createDominoState(4, createSeededRng(4));
    assert.ok(s.hands.every((h) => h.length === 7));
    assert.equal(s.pool.length, 0);
  });

  it('solo se juegan fichas que encajan en un extremo', () => {
    const s = createDominoState(2, createSeededRng(6));
    s.chain = [[2, 4]];
    s.hands[0] = [[4, 5], [0, 0]];
    s.turn = 0;
    assert.equal(dominoHasMove(s), true);
    assert.equal(playDomino(s, 1, 'right'), false, 'el 0-0 no encaja');
    assert.equal(playDomino(s, 0, 'right'), true);
    assert.deepEqual(dominoEnds(s), [2, 5]);
  });
});

describe('El Impostor, Charadas y Retos', () => {
  it('exige 3 jugadores y reparte un impostor válido', () => {
    assert.throws(() => dealImpostor(2));
    const round = dealImpostor(5, [], createSeededRng(2));
    assert.ok(round.impostor >= 0 && round.impostor < 5);
  });

  it('el grupo acusa solo con mayoría clara', () => {
    assert.equal(tallyImpostorVotes([1, 1, 2, 1], 4).accused, 1);
    assert.equal(tallyImpostorVotes([0, 1, 0, 1], 4).accused, null);
    assert.equal(tallyImpostorVotes([], 4).accused, null);
  });

  it('matchesGuess ignora tildes, mayúsculas y signos; las pistas no regalan la palabra', () => {
    assert.equal(matchesGuess('  Lomo-Saltado ', 'lomo saltado'), true);
    assert.equal(matchesGuess('ceviche', 'cebiche'), false);
    const hints = charadeHints('Lomo saltado', 'Comida peruana');
    assert.ok(hints.length >= 3);
    assert.ok(hints.every((h) => !matchesGuess(h, 'Lomo saltado')));
  });

  it('el mazo de retos no repite carta hasta agotar la categoría', () => {
    const cat = PROMPT_CATEGORIES[0];
    const deck = createPromptDeck(createSeededRng(8));
    const seen = Array.from({ length: cat.cards.length }, () => deck.next(cat.id));
    assert.equal(new Set(seen).size, cat.cards.length);
    assert.ok(deck.next(cat.id), 'al agotarse se vuelve a barajar');
  });
});

describe('Sapo y Jenga', () => {
  it('la boca de la rana vale 1000 y hay agujeros de menor puntaje', () => {
    assert.equal(Math.max(...SAPO_HOLES.map((h) => h.points)), 1000);
    assert.ok(SAPO_HOLES.length >= 5);
    assert.equal(SAPO_COINS_PER_ROUND, 12);
  });

  it('la torre de cannon-es tiene 54 bloques y se sostiene sola 3 segundos', () => {
    const j = createJengaWorld();
    assert.equal(j.blocks.length, JENGA_LEVELS * 3);
    wakeJenga(j);
    for (let i = 0; i < 6; i++) stepJenga(j, 0.5);
    assert.equal(jengaCollapsed(j), false);
  });
});

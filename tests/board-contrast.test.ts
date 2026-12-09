import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const css = readFileSync(new URL('../src/styles/academy-board.css', import.meta.url), 'utf8');

/** Lee las variables --oa-* de un bloque de selector exacto. */
function readTokens(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start >= 0, `falta el bloque ${selector}`);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/(--oa-[\w-]+):\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}

const NIGHT = readTokens(":root[data-theme='night']");
const THEMES = {
  night: NIGHT,
  day: { ...NIGHT, ...readTokens(":root[data-theme='day']") },
} as const;

function luminance(hex: string): number {
  assert.match(hex, /^#[0-9a-f]{6}$/i, `color no hexadecimal: ${hex}`);
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

for (const [theme, t] of Object.entries(THEMES)) {
  test(`Tablero ${theme}: piezas legibles sobre casillas claras y oscuras`, () => {
    for (const [side, sideName] of [['w', 'blanca'], ['b', 'negra']] as const) {
      const fill = t[`--oa-p${side}-fill`];
      const line = t[`--oa-p${side}-line`];
      assert.ok(contrast(fill, line) >= 7, `${theme}: relleno y contorno de pieza ${sideName} >= 7:1`);
      for (const sq of ['light', 'dark'] as const) {
        const bg = t[`--oa-sq-${sq}`];
        const best = Math.max(contrast(fill, bg), contrast(line, bg));
        assert.ok(best >= 4.5, `${theme}: pieza ${sideName} sobre casilla ${sq} (mejor borde ${best.toFixed(2)}) >= 4.5:1`);
      }
      const dark = t['--oa-sq-dark'];
      assert.ok(contrast(fill, dark) >= 3, `${theme}: relleno ${sideName} sobre casilla oscura >= 3:1`);
      assert.ok(contrast(line, dark) >= 3, `${theme}: contorno ${sideName} sobre casilla oscura >= 3:1`);
    }
  });

  test(`Tablero ${theme}: coordenadas y casillas se distinguen`, () => {
    assert.ok(contrast(t['--oa-sq-light-ink'], t['--oa-sq-light']) >= 4.5, 'coordenada sobre casilla clara >= 4.5:1');
    assert.ok(contrast(t['--oa-sq-dark-ink'], t['--oa-sq-dark']) >= 4.5, 'coordenada sobre casilla oscura >= 4.5:1');
    assert.ok(contrast(t['--oa-sq-light'], t['--oa-sq-dark']) >= 3, 'casilla clara vs oscura >= 3:1');
  });

  test(`Tablero ${theme}: marcas de selección, pista, cursor y jugadas llevan aro oscuro legible`, () => {
    const halo = t['--oa-mark-halo'];
    for (const sq of ['light', 'dark'] as const) {
      assert.ok(contrast(halo, t[`--oa-sq-${sq}`]) >= 3, `${theme}: aro sobre casilla ${sq} >= 3:1`);
    }
    for (const name of ['select', 'hint', 'cursor', 'legal', 'capture']) {
      assert.ok(contrast(t[`--oa-mark-${name}`], halo) >= 4.5, `${theme}: marca ${name} contra su aro >= 4.5:1`);
    }
  });
}

test('Tablero: el CSS no usa colores fijos oscuros en :hover ni en piezas', () => {
  const hoverRules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]*:hover[^{}]*)\{([^{}]*)\}/g)];
  for (const [, selector, body] of hoverRules) {
    assert.doesNotMatch(body, /#[0-9a-f]{3,8}\b/i, `${selector.trim()} usa un hex fijo en :hover`);
  }
});

test('Ajedrez: las piezas toman sus colores de los tokens, no de hex fijos', () => {
  const src = readFileSync(new URL('../src/games/ChessAcademyGame.ts', import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('function renderChessPieceSvg'), src.indexOf('const STAR_SVG'));
  assert.match(fn, /var\(--oa-pw-fill\)/);
  assert.match(fn, /var\(--oa-pb-line\)/);
  assert.doesNotMatch(fn, /#[0-9a-f]{6}/i);
});

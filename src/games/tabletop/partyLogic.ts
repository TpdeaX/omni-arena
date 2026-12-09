// Lógica pura de Mesa y Fiesta (sin DOM): la prueban los tests con node:test.

export const LEVEL_NAMES = ['Novato', 'Intermedio', 'Experto'];
export const EXAMPLE_NAMES = ['Lucía', 'Mateo', 'Camila', 'Diego', 'Valeria', 'Andrés', 'Rosa', 'Luis', 'Ana', 'Pedro'];

export const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Los nombres entran a plantillas HTML: se quitan los caracteres que podrían romperlas. */
export const cleanName = (s: string): string => s.replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

/** Nombres finales: vacíos por defecto y repetidos con número para no confundir a nadie. */
export function resolveNames(raw: string[]): string[] {
  const out: string[] = [];
  raw.forEach((value, i) => {
    let name = cleanName(value) || `Jugador ${i + 1}`;
    if (out.includes(name)) name = `${name} ${i + 1}`;
    out.push(name);
  });
  return out;
}

/** Nivel de los bots (0..2) según la dificultad elegida; en práctica siempre Novato. */
export function botLevelFor(difficulty: string, intensity: number, practice = false): number {
  if (practice || difficulty === 'chill') return 0;
  if (difficulty === 'standard') return 1;
  if (difficulty === 'hyper') return 2;
  return intensity < 0.98 ? 0 : intensity < 1.22 ? 1 : 2;
}

/** Puntaje del eje (0..1000) de una partida en Solitario: gana más quien vence a bots más fuertes. */
export function soloPerformance(outcome: 'win' | 'draw' | 'loss', level: number): number {
  if (outcome === 'win') return 520 + level * 140;
  if (outcome === 'draw') return 420;
  return 280 + level * 30;
}

// Lógica pura de cartas, palabras y fiesta (sin DOM): la prueban los tests con node:test.
import { pickWithRng, shuffleWithRng } from '../neuro/neuroEngines.ts';

type Rng = () => number;

const list = (s: string): string[] => s.split('|').map((x) => x.trim()).filter(Boolean);

export const normalizeWord = (s: string): string =>
  s
    .toLowerCase()
    .replace(/ñ/g, '\u0001')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\u0001/g, 'ñ')
    .replace(/\s+/g, ' ')
    .trim();

// ==================== UNO / 8 LOCOS ====================

export type UnoColor = 'r' | 'y' | 'g' | 'b';
export type UnoValue = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'skip' | 'rev' | '+2' | 'wild' | '+4';
export type UnoVariant = 'uno' | 'ochos';

export interface UnoCard {
  id: number;
  color: UnoColor | 'w';
  value: UnoValue;
}

export interface UnoState {
  variant: UnoVariant;
  hands: UnoCard[][];
  deck: UnoCard[];
  discard: UnoCard[];
  color: UnoColor;
  turn: number;
  dir: 1 | -1;
  winner: number | null;
  /** Jugador que quedó con 1 carta sin cantar UNO. */
  forgotUno: number | null;
}

export const UNO_COLORS: UnoColor[] = ['r', 'y', 'g', 'b'];
export const UNO_COLOR_NAME: Record<UnoColor, string> = { r: 'Rojo', y: 'Amarillo', g: 'Verde', b: 'Azul' };

export function createUnoDeck(): UnoCard[] {
  const cards: UnoCard[] = [];
  const add = (color: UnoCard['color'], value: UnoValue): void => {
    cards.push({ id: cards.length, color, value });
  };
  for (const c of UNO_COLORS) {
    add(c, '0');
    for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'rev', '+2'] as UnoValue[]) {
      add(c, v);
      add(c, v);
    }
  }
  for (let i = 0; i < 4; i++) {
    add('w', 'wild');
    add('w', '+4');
  }
  return cards;
}

export function createUnoState(players: number, variant: UnoVariant = 'uno', rng: Rng = Math.random): UnoState {
  const deck = shuffleWithRng(createUnoDeck(), rng);
  const hands = Array.from({ length: players }, () => deck.splice(0, 7));
  // La primera carta visible siempre es un número simple para no castigar al primer turno.
  const first = deck.findIndex((c) => /^[0-9]$/.test(c.value) && !(variant === 'ochos' && c.value === '8'));
  const [top] = deck.splice(first, 1);
  return {
    variant,
    hands,
    deck,
    discard: [top],
    color: top.color as UnoColor,
    turn: 0,
    dir: 1,
    winner: null,
    forgotUno: null,
  };
}

export const isWildCard = (s: UnoState, c: UnoCard): boolean =>
  c.color === 'w' || (s.variant === 'ochos' && c.value === '8');

export function canPlayUno(s: UnoState, c: UnoCard): boolean {
  const top = s.discard[s.discard.length - 1];
  return isWildCard(s, c) || c.color === s.color || c.value === top.value;
}

const seatAfter = (s: UnoState, from: number, steps = 1): number => {
  const n = s.hands.length;
  return (((from + s.dir * steps) % n) + n) % n;
};

function drawInto(s: UnoState, seat: number, count: number, rng: Rng): void {
  for (let i = 0; i < count; i++) {
    if (!s.deck.length) {
      if (s.discard.length <= 1) return;
      const top = s.discard.pop() as UnoCard;
      s.deck = shuffleWithRng(s.discard, rng);
      s.discard = [top];
    }
    s.hands[seat].push(s.deck.pop() as UnoCard);
  }
}

/** Juega la carta `cardId` del jugador en turno. Devuelve false si la jugada es ilegal. */
export function playUno(
  s: UnoState,
  cardId: number,
  chosen: UnoColor | null,
  saidUno: boolean,
  rng: Rng = Math.random
): boolean {
  if (s.winner !== null) return false;
  const seat = s.turn;
  const hand = s.hands[seat];
  const idx = hand.findIndex((c) => c.id === cardId);
  if (idx < 0 || !canPlayUno(s, hand[idx])) return false;
  const card = hand[idx];
  if (isWildCard(s, card) && !chosen) return false;
  hand.splice(idx, 1);
  s.discard.push(card);
  s.color = isWildCard(s, card) ? (chosen as UnoColor) : (card.color as UnoColor);
  s.forgotUno = hand.length === 1 && !saidUno ? seat : null;

  let steps = 1;
  if (card.value === 'rev') {
    s.dir = s.dir === 1 ? -1 : 1;
    if (s.hands.length === 2) steps = 2;
  } else if (card.value === 'skip') {
    steps = 2;
  } else if (card.value === '+2' || card.value === '+4') {
    drawInto(s, seatAfter(s, seat), card.value === '+2' ? 2 : 4, rng);
    steps = 2;
  }
  if (!hand.length) {
    s.winner = seat;
    return true;
  }
  s.turn = seatAfter(s, seat, steps);
  return true;
}

/** Robar una carta pasa el turno (regla simplificada para pasar el dispositivo sin ambigüedad). */
export function drawUnoTurn(s: UnoState, rng: Rng = Math.random): void {
  if (s.winner !== null) return;
  s.forgotUno = null;
  drawInto(s, s.turn, 1, rng);
  s.turn = seatAfter(s, s.turn);
}

export function penalizeForgottenUno(s: UnoState, rng: Rng = Math.random): boolean {
  if (s.forgotUno === null) return false;
  drawInto(s, s.forgotUno, 2, rng);
  s.forgotUno = null;
  return true;
}

export function chooseUnoBotMove(
  s: UnoState,
  level: number,
  rng: Rng = Math.random
): { cardId: number; color: UnoColor | null; saidUno: boolean } | null {
  const hand = s.hands[s.turn];
  const legal = hand.filter((c) => canPlayUno(s, c));
  if (!legal.length) return null;
  const weight = (c: UnoCard): number => (isWildCard(s, c) ? 0 : /^[0-9]$/.test(c.value) ? 2 : 3);
  const card = level === 0 ? pickWithRng(legal, rng) : [...legal].sort((a, b) => weight(b) - weight(a))[0];
  let color: UnoColor | null = null;
  if (isWildCard(s, card)) {
    const count = (col: UnoColor): number => hand.filter((c) => c.id !== card.id && c.color === col).length;
    color = [...UNO_COLORS].sort((a, b) => count(b) - count(a))[0];
  }
  return { cardId: card.id, color, saidUno: level > 0 || rng() > 0.5 };
}

export const unoHandPoints = (hand: UnoCard[]): number =>
  hand.reduce((sum, c) => sum + (c.color === 'w' ? 50 : /^[0-9]$/.test(c.value) ? Number(c.value) : 20), 0);

// ==================== TUTI FRUTI ====================

export const TUTI_CATEGORIES = ['Nombre', 'Apellido', 'Ciudad o país', 'Animal', 'Comida o fruta', 'Objeto', 'Color'] as const;
export type TutiCategory = (typeof TUTI_CATEGORIES)[number];

export const TUTI_LETTERS = 'ABCDEFGHILMNOPRSTV'.split('');

// Diccionario local de los bots; las respuestas humanas fuera de él se aceptan si el grupo no las tacha.
export const TUTI_BANK: Record<TutiCategory, string[]> = {
  Nombre: list(
    'Ana|Andrés|Beatriz|Bruno|Carla|Carlos|Diana|Diego|Elena|Esteban|Fabiola|Fernando|Gabriela|Gustavo|Hilda|Hugo|Inés|Iván|Lucía|Luis|María|Mateo|Nadia|Nicolás|Olga|Óscar|Paola|Pedro|Rosa|Raúl|Sofía|Samuel|Teresa|Tomás|Valeria|Víctor'
  ),
  Apellido: list(
    'Aguilar|Álvarez|Benavides|Bustamante|Castillo|Cárdenas|Delgado|Díaz|Espinoza|Escobar|Flores|Farfán|García|Gutiérrez|Huamán|Herrera|Ibáñez|Infante|López|Loayza|Mamani|Mendoza|Navarro|Núñez|Ortiz|Ochoa|Paredes|Pérez|Quispe|Rojas|Ramos|Salazar|Soto|Torres|Tello|Vargas|Vásquez'
  ),
  'Ciudad o país': list(
    'Arequipa|Argentina|Bolivia|Brasil|Cusco|Chile|Dinamarca|Dublín|Ecuador|Egipto|Francia|Florencia|Guatemala|Granada|Huancayo|Honduras|Iquitos|Italia|Lima|Londres|Madrid|México|Nicaragua|Nazca|Oslo|Oxapampa|Piura|Panamá|Roma|Rusia|Sullana|Suecia|Tacna|Trujillo|Venezuela|Viena'
  ),
  Animal: list(
    'Alpaca|Águila|Ballena|Búho|Cóndor|Cuy|Delfín|Dromedario|Elefante|Erizo|Foca|Flamenco|Gato|Gallito de las rocas|Hormiga|Hipopótamo|Iguana|Impala|León|Llama|Mono|Mariposa|Nutria|Ñandú|Oso|Otorongo|Perro|Puma|Rana|Ratón|Sapo|Serpiente|Tortuga|Tigre|Vicuña|Vaca'
  ),
  'Comida o fruta': list(
    'Ají de gallina|Aguaymanto|Butifarra|Banana|Ceviche|Chirimoya|Durazno|Dulce de leche|Empanada|Espárrago|Fresa|Frejoles|Granadilla|Guanábana|Humita|Higo|Inchicapi|Lúcuma|Lomo saltado|Mango|Mazamorra|Naranja|Níspero|Olluquito|Pachamanca|Papaya|Rocoto relleno|Raspadilla|Sandía|Seco|Tacacho|Tamal|Uva|Vainilla'
  ),
  Objeto: list(
    'Anillo|Almohada|Balde|Botella|Cuchara|Cuaderno|Dado|Destornillador|Escoba|Espejo|Foco|Frazada|Gorra|Grapadora|Hacha|Hilo|Imán|Impresora|Lápiz|Llave|Mesa|Mochila|Navaja|Olla|Paraguas|Peine|Reloj|Regla|Silla|Sartén|Tijera|Taza|Ventilador|Vaso'
  ),
  Color: list(
    'Amarillo|Azul|Beige|Blanco|Celeste|Carmesí|Dorado|Durazno|Esmeralda|Escarlata|Fucsia|Gris|Granate|Hueso|Índigo|Lila|Lavanda|Marrón|Morado|Naranja|Negro|Ocre|Oro|Plateado|Púrpura|Rojo|Rosado|Salmón|Sepia|Turquesa|Terracota|Verde|Violeta'
  ),
};

/** Ruleta: letra al azar sin repetir hasta agotar el abecedario jugable. */
export function spinLetter(used: string[], rng: Rng = Math.random): string {
  const left = TUTI_LETTERS.filter((l) => !used.includes(l));
  return pickWithRng(left.length ? left : TUTI_LETTERS, rng);
}

export function isValidTutiAnswer(answer: string, letter: string): boolean {
  const a = normalizeWord(answer);
  return a.length >= 2 && a.startsWith(normalizeWord(letter)) && /^[a-zñ ]+$/.test(a) && !/^(.)\1+$/.test(a);
}

export function tutiBotAnswers(letter: string, level: number, rng: Rng = Math.random): string[] {
  const hitRate = [0.45, 0.7, 0.9][level] ?? 0.7;
  return TUTI_CATEGORIES.map((cat) => {
    const options = TUTI_BANK[cat].filter((w) => isValidTutiAnswer(w, letter));
    return options.length && rng() < hitRate ? pickWithRng(options, rng) : '';
  });
}

/** sheets[jugador][categoría] -> 100 única válida, 50 repetida, 0 vacía o inválida. */
export function scoreTuti(sheets: string[][], letter: string, rejected: Set<string> = new Set()): number[][] {
  return sheets.map((sheet, p) =>
    sheet.map((answer, c) => {
      if (!isValidTutiAnswer(answer, letter) || rejected.has(`${p}:${c}`)) return 0;
      const key = normalizeWord(answer);
      const repeated = sheets.some(
        (other, q) => q !== p && !rejected.has(`${q}:${c}`) && normalizeWord(other[c] ?? '') === key
      );
      return repeated ? 50 : 100;
    })
  );
}

// ==================== EL IMPOSTOR ====================

export interface ImpostorEntry {
  category: string;
  word: string;
  clues: string[];
}

export const IMPOSTOR_BANK: ImpostorEntry[] = (
  [
    ['Comida peruana', 'Ceviche', 'limón|fresco|pescado|cebolla|verano|picante'],
    ['Comida peruana', 'Lomo saltado', 'sartén|papas|fuego|carne|tomate|criollo'],
    ['Comida peruana', 'Picarones', 'miel|anillo|dulce|frito|zapallo|octubre'],
    ['Comida peruana', 'Anticucho', 'palito|parrilla|corazón|noche|humo|carretilla'],
    ['Lugares del Perú', 'Machu Picchu', 'montaña|piedra|tren|turistas|niebla|inca'],
    ['Lugares del Perú', 'Lago Titicaca', 'altura|bote|islas|totora|frontera|azul'],
    ['Lugares del Perú', 'Líneas de Nazca', 'desierto|avioneta|dibujo|misterio|mono|arena'],
    ['Lugares del Perú', 'Río Amazonas', 'selva|corriente|largo|delfines|lancha|humedad'],
    ['Tecnología', 'Celular', 'pantalla|bolsillo|batería|llamada|cámara|notificación'],
    ['Tecnología', 'Contraseña', 'secreto|olvidar|candado|letras|cuenta|cambiar'],
    ['Tecnología', 'Videojuego', 'control|niveles|jefe|horas|pantalla|puntos'],
    ['Tecnología', 'Audífonos', 'oídos|cable|música|enredo|volumen|bus'],
    ['Cotidiano', 'Despertador', 'mañana|ruido|posponer|sueño|alarma|velador'],
    ['Cotidiano', 'Paraguas', 'lluvia|abrir|olvidado|mango|gotas|viento'],
    ['Cotidiano', 'Ascensor', 'piso|botón|espejo|silencio|subir|puertas'],
    ['Cotidiano', 'Cumpleaños', 'torta|velas|regalo|canción|invitados|año'],
    ['Animales', 'Cuy', 'pequeño|roedor|granja|sierra|chillido|pelaje'],
    ['Animales', 'Cóndor', 'alas|altura|cañón|planear|andes|enorme'],
    ['Animales', 'Alpaca', 'lana|escupe|manada|puna|suave|cuello'],
    ['Deportes', 'Vóley', 'red|saque|rodillas|mate|set|equipo'],
    ['Deportes', 'Fulbito', 'losa|arco|barrio|apuesta|gol|zapatillas'],
    ['Deportes', 'Surf', 'ola|tabla|playa|equilibrio|neopreno|mar'],
  ] as const
).map(([category, word, clues]) => ({ category, word, clues: list(clues) }));

export interface ImpostorRound {
  entry: ImpostorEntry;
  impostor: number;
}

export function dealImpostor(players: number, used: string[] = [], rng: Rng = Math.random): ImpostorRound {
  if (players < 3) throw new Error('El Impostor necesita al menos 3 jugadores');
  const left = IMPOSTOR_BANK.filter((e) => !used.includes(e.word));
  return { entry: pickWithRng(left.length ? left : IMPOSTOR_BANK, rng), impostor: Math.floor(rng() * players) };
}

/** El grupo gana solo si el más votado es el impostor y no hay empate. */
export function tallyImpostorVotes(votes: number[], players: number): { accused: number | null; counts: number[] } {
  const counts = Array.from({ length: players }, (_, i) => votes.filter((v) => v === i).length);
  const max = Math.max(...counts);
  const top = counts.flatMap((c, i) => (c === max && max > 0 ? [i] : []));
  return { accused: top.length === 1 ? top[0] : null, counts };
}

/** Tripulantes: pistas reales. Impostor: algo vago o, si es `plausible`, una pista de otra palabra afín. */
export function impostorBotClue(
  entry: ImpostorEntry,
  isImpostor: boolean,
  used: string[],
  rng: Rng = Math.random,
  plausible = false
): string {
  const vague = list('común|conocido|divertido|depende|grande|especial|de siempre|agradable|curioso|popular');
  const cousins = IMPOSTOR_BANK.filter((e) => e.category === entry.category && e.word !== entry.word).flatMap(
    (e) => e.clues
  );
  const source = !isImpostor ? entry.clues : plausible && rng() < 0.65 ? cousins : vague;
  const pool = source.filter((c) => !used.includes(c));
  return pickWithRng(pool.length ? pool : vague, rng);
}

// ==================== CHARADAS ====================

export interface CharadeCategory {
  id: string;
  name: string;
  words: string[];
}

export const CHARADE_CATEGORIES: CharadeCategory[] = [
  {
    id: 'comida',
    name: 'Comida peruana',
    words: list(
      'Ceviche|Lomo saltado|Ají de gallina|Anticucho|Picarones|Pachamanca|Causa limeña|Papa a la huancaína|Arroz chaufa|Tacacho con cecina|Rocoto relleno|Suspiro limeño|Mazamorra morada|Chicha morada|Juane|Cuy chactado|Turrón de Doña Pepa|Chupe de camarones|Carapulcra|Emoliente'
    ),
  },
  {
    id: 'peliculas',
    name: 'Películas',
    words: list(
      'Titanic|El Rey León|Buscando a Nemo|Toy Story|Harry Potter|Jurassic Park|Avatar|Matrix|Rocky|Frozen|Shrek|El Padrino|Volver al futuro|Spider-Man|Coco|Up|Piratas del Caribe|Star Wars|Intensamente|Asu Mare'
    ),
  },
  {
    id: 'animales',
    name: 'Animales',
    words: list(
      'Alpaca|Cóndor|Delfín rosado|Otorongo|Pingüino|Canguro|Elefante|Mono|Serpiente|Gallo|Cangrejo|Jirafa|Murciélago|Tortuga|Gorila|Flamenco|Perezoso|Tiburón|Gato|Vicuña'
    ),
  },
  {
    id: 'acciones',
    name: 'Acciones',
    words: list(
      'Cocinar|Nadar|Bailar marinera|Tomar una selfie|Cambiar una llanta|Planchar|Pescar|Lavarse los dientes|Escalar|Remar|Tejer|Estornudar|Pasear al perro|Armar una carpa|Tocar cajón|Subir a un bus lleno|Pintar una pared|Pelar una cebolla|Hacer yoga|Volar cometa'
    ),
  },
  {
    id: 'anime',
    name: 'Anime y gaming',
    words: list(
      'Goku|Naruto|Pikachu|Mario Bros|Sonic|Minecraft|Luffy|Pac-Man|Zelda|Totoro|Sailor Moon|Tetris|Kirby|Sasuke|Among Us|Fortnite|Pokébola|Kamehameha|Nezuko|Donkey Kong'
    ),
  },
  {
    id: 'historia',
    name: 'Historia',
    words: list(
      'Túpac Amaru|Miguel Grau|Cleopatra|Cristóbal Colón|Pirámides de Egipto|Pachacútec|Francisco Bolognesi|Napoleón|Los vikingos|Leonardo da Vinci|Llegada a la Luna|José de San Martín|Micaela Bastidas|Gladiador romano|Muralla China|Simón Bolívar|Señor de Sipán|Alfonso Ugarte|Revolución Francesa|Quipu'
    ),
  },
];

/** Pistas del modo Solo, de la más vaga a la más reveladora. */
export function charadeHints(word: string, categoryName: string): string[] {
  const letters = word.replace(/[^\p{L}]/gu, '');
  const words = word.split(/\s+/).length;
  const mask = word.replace(/\p{L}/gu, (ch, i: number) => (i === 0 || word[i - 1] === ' ' || i % 3 === 0 ? ch : '_'));
  return [
    `Categoría: ${categoryName}.`,
    `Tiene ${words} ${words === 1 ? 'palabra' : 'palabras'} y ${letters.length} letras.`,
    `Empieza con "${word[0]}" y termina con "${word[word.length - 1]}".`,
    `Completa: ${mask}`,
  ];
}

export const matchesGuess = (guess: string, word: string): boolean => {
  const clean = (s: string): string => normalizeWord(s).replace(/[^a-zñ0-9]/g, '');
  return clean(guess) === clean(word);
};

// ==================== RETOS Y PREGUNTAS ====================

export interface PromptCategory {
  id: string;
  name: string;
  cards: string[];
}

export const PROMPT_CATEGORIES: PromptCategory[] = [
  {
    id: 'rompehielos',
    name: 'Rompehielos',
    cards: list(`
¿Cuál fue tu primer apodo y quién te lo puso?|¿Qué canción te sabes completa aunque no lo admitas?|¿Qué comida podrías repetir toda una semana?|Cuenta el mejor regalo que hayas recibido.|¿Qué querías ser cuando tenías ocho años?|¿Qué talento raro tienes? Muéstralo si se puede.|¿Cuál es tu plan perfecto para un domingo?|¿Qué serie recomendarías sin pensarlo?|¿Prefieres playa, sierra o selva, y por qué?|¿Qué aprendiste este mes que te sorprendió?|Di tres cosas que siempre llevas contigo.|¿Cuál es tu recuerdo favorito del colegio?
¿Qué olor te transporta a la infancia?|¿A qué hora funciona mejor tu cabeza?|¿Qué mascota tendrías si no hubiera límites?|¿Cuál fue tu peor corte de pelo?|¿Qué palabra usas demasiado?|¿Qué harías con una hora libre ahora mismo?|¿Quién te enseñó algo que todavía usas?|¿Qué juego de la infancia revivirías hoy?|¿Qué cosa pequeña te alegra el día?|¿Cuál es el viaje que más recuerdas?|¿Qué plato te sale realmente bien?|¿Qué película has visto más veces?
¿Eres de madrugar o de trasnochar? Defiéndelo.|¿Qué cosa te da risa aunque la veas mil veces?|¿Qué aplicación borrarías del mundo?|¿Qué superstición sigues por si acaso?|¿Cuál fue tu primer trabajo o encargo pagado?|¿Qué te gustaría que te preguntaran más seguido?|¿Qué canción pondrías para empezar una fiesta?|Describe tu cuarto en tres palabras.|¿Qué sabor de helado nunca pides?|¿Qué habilidad aprenderías en un solo día?|¿Qué cosa antigua conservas sin saber por qué?|¿Cuál es tu feriado favorito?
¿Qué harías si mañana no hubiera internet?|¿Cuál es la mejor excusa que has usado para llegar tarde?|¿Qué personaje de ficción invitarías a almorzar?|¿Qué te pone de buen humor en cinco minutos?|¿Qué deporte probarías sin miedo?|¿Cuál es tu bebida de confianza?|¿Qué te da más pereza hacer en casa?|¿Qué foto de tu galería describe tu semana?|¿Con qué animal te identificas hoy?|¿Qué consejo le darías a tu yo de hace cinco años?|¿Qué cosa nueva quieres probar este año?|¿Cuál es tu lugar favorito de tu ciudad?
¿Qué sonido no soportas?|¿Qué tradición familiar te gusta mantener?|¿Qué cosa haces distinto a todos?|¿Cuál es tu emoción más fácil de leer en la cara?|¿Qué libro o cómic te marcó?|¿Qué harías en un día con presupuesto libre?|¿Qué nombre le pondrías a tu propio restaurante?|¿Qué te hace perder la noción del tiempo?|¿Cuál fue tu mayor despiste?|¿Qué cumplido recuerdas todavía?|¿Qué te gustaría celebrar pronto?|Elige a alguien de la mesa y di algo bueno de esa persona.
`.replace(/\n/g, '|')),
  },
  {
    id: 'debate',
    name: 'Debate',
    cards: list(`
¿La piña va o no va en la pizza?|¿Es mejor mandar audios o escribir?|¿Trabajar desde casa o en oficina?|¿El ceviche se come de día o a cualquier hora?|¿Ver películas dobladas o subtituladas?|¿Gatos o perros como compañeros de piso?|¿Playa en verano o sierra en invierno?|¿Leer el libro antes o después de la película?|¿Es mejor planificar o improvisar un viaje?|¿Los exámenes miden lo que uno sabe?|¿Las redes sociales acercan o alejan?|¿El desayuno es realmente la comida más importante?
¿Regalar dinero está bien o es poco personal?|¿Madrugar hace más productiva a la gente?|¿La cancha se come antes o con el plato de fondo?|¿Videojuegos como deporte: sí o no?|¿Cocinar o lavar los platos?|¿Vivir en el centro o en las afueras?|¿Fiesta grande o reunión pequeña?|¿Es de mala educación mirar el celular en la mesa?|¿El arte digital vale igual que el tradicional?|¿Mejor pedir permiso o pedir disculpas?|¿Los feriados largos deberían ser fijos?|¿Una semana laboral de cuatro días funcionaría?
¿Se aprende más del éxito o del error?|¿Hay que prestar libros?|¿El transporte público debería ser gratuito?|¿La puntualidad es respeto o costumbre?|¿Comprar experiencias o cosas?|¿Spoilers: crimen o exageración?|¿Es mejor tener muchos conocidos o pocos amigos?|¿La música actual es peor que la de antes?|¿Se puede ser creativo bajo presión?|¿Las tareas escolares deberían desaparecer?|¿Sopa antes o después del segundo?|¿Los animales de circo deberían estar prohibidos?
¿Un robot podría ser buen profesor?|¿El talento importa más que la constancia?|¿Mejor saber un poco de todo o mucho de algo?|¿Se debe revisar el correo fuera del horario?|¿Las colas virtuales son más justas?|¿Aguadito o caldo de gallina para el frío?|¿Los trailers cuentan demasiado?|¿Es mejor estudiar solo o en grupo?|¿Los memes son una forma de cultura?|¿Pagar a medias o por turnos?|¿Cambiar de carrera tarde es buena idea?|¿La inteligencia artificial hará más libre el tiempo?
¿Se puede disfrutar viajando sin fotos?|¿Los uniformes ayudan en la escuela?|¿El verano está sobrevalorado?|¿Hace falta saber cocinar para independizarse?|¿Quien invita elige el lugar?|¿Una ciudad sin autos sería mejor?|¿Aprender un idioma o un instrumento?|¿Es válido abandonar un libro a la mitad?|¿El ají debe ir en la mesa siempre?|¿Los finales felices son necesarios?|¿Es mejor decir la verdad aunque incomode?|¿Quién debe lavar: quien cocinó o quien comió?
`.replace(/\n/g, '|')),
  },
  {
    id: 'creatividad',
    name: 'Creatividad',
    cards: list(`
Inventa un plato y descríbelo como carta de restaurante.|Narra tu mañana como locutor deportivo.|Crea un eslogan para una escoba.|Dibuja en el aire un animal y que adivinen.|Inventa un feriado y explica cómo se celebra.|Cuenta una historia de tres frases con un cuy astronauta.|Haz el ruido de tres cosas de tu casa.|Vende al grupo un objeto que tengas cerca.|Rima tu nombre con dos palabras.|Inventa una app inútil y su nombre.|Describe el color azul sin nombrar cosas azules.|Crea un saludo secreto con la persona de tu derecha.
Improvisa un comercial de emoliente.|Continúa la frase: "El último bus de la noche..."|Inventa un superpoder pequeño pero útil.|Ponle título de película a tu semana.|Haz una estatua que represente la alegría.|Di cinco usos distintos para una cuchara.|Inventa una palabra y defínela.|Cuenta el final alternativo de un cuento conocido.|Canta una receta con la melodía que quieras.|Diseña con palabras tu casa ideal en la selva.|Imita a un guía turístico en tu propia sala.|Crea un horóscopo para el signo "lunes".
Di un trabalenguas inventado y repítelo dos veces.|Explica el internet a alguien de 1800.|Inventa el himno de este grupo en dos versos.|Ordena una historia con las palabras sapo, tren y torta.|Presenta el clima como si fuera un drama.|Haz una entrevista a una silla.|Crea un nuevo sabor de helado peruano.|Inventa la regla más absurda para un juego.|Describe a alguien del grupo como héroe de cómic.|Haz un poema de cuatro líneas sobre el tráfico.|Inventa el nombre de tu banda y su primer éxito.|Actúa como si el piso fuera de gelatina.
Narra una receta como cuento de misterio.|Crea un refrán nuevo con una alpaca.|Inventa un mensaje que venga del año 2100.|Reemplaza la letra de una canción infantil.|Presenta tu zapato como pieza de museo.|Di tres excusas imposibles por llegar tarde.|Crea una coreografía de diez segundos.|Inventa un monumento para tu barrio.|Cuenta algo cotidiano al estilo de una leyenda.|Describe una comida sin decir sus ingredientes.|Haz de GPS y guía a alguien hasta la puerta.|Inventa el empaque de las nubes en lata.
Crea un personaje con tres rasgos y dale voz.|Da un discurso de premio por haber dormido bien.|Inventa una planta mágica y sus cuidados.|Di una historia donde cada frase empiece con la siguiente letra.|Resume una película famosa muy mal a propósito.|Crea un menú de tres tiempos para extraterrestres.|Haz el pronóstico de la fiesta de hoy.|Diseña una bandera para la mesa y explícala.|Inventa un oficio del futuro.|Cuenta tu nombre como si fuera marca de lujo.|Improvisa un diálogo entre el sol y la lluvia.|Propón un juego nuevo con lo que haya a mano.
`.replace(/\n/g, '|')),
  },
  {
    id: 'peru',
    name: 'Cultura peruana',
    cards: list(`
¿Qué plato peruano presentarías a un visitante primero?|Nombra tres departamentos de la selva.|Baila cinco segundos de festejo, huayno o marinera.|¿Qué significa "pata" en la calle?|Di tres frutas que crecen en el Perú.|¿Cuál es tu postre criollo favorito?|Nombra dos culturas anteriores a los incas.|Imita un pregón de vendedor ambulante.|¿Qué fiesta regional te gustaría conocer?|¿Quién cocina el mejor ají de gallina que has probado?|Di tres palabras de origen quechua que uses.|¿En qué región queda el Cañón del Colca?
Nombra tres ríos del Perú.|¿Qué llevarías en una lonchera bien peruana?|Cuenta una leyenda que te contaron de niño.|¿Qué jerga peruana te hace más gracia?|Nombra tres instrumentos de la música peruana.|¿Cuál es la capital de Loreto?|Di dos animales que aparecen en las Líneas de Nazca.|¿Pollo a la brasa con papas y qué crema?|¿Qué danza representa mejor a tu región?|Nombra un escritor peruano y una de sus obras.|¿Qué se come en tu casa en Fiestas Patrias?|¿Dónde probaste el mejor ceviche?
Nombra tres cantantes peruanos.|¿Qué es una pachamanca? Explícalo en una frase.|Di el nombre de dos nevados.|¿Qué mercado recomiendas visitar?|Completa: "más peruano que..."|¿Qué bebida tradicional prefieres?|Nombra tres lugares para ver en Cusco además de Machu Picchu.|¿Qué animal peruano elegirías como mascota nacional?|Di tres tipos de papa.|¿Qué significa "al toque"?|¿Qué canción criolla conoces mejor?|Nombra dos playas de la costa.
¿Qué hacen en tu familia el 28 de julio?|Di tres platos de la sierra.|¿Quién fue Micaela Bastidas?|Nombra una artesanía y su región.|¿Qué es el quipu?|Imita el acento de tu región favorita con cariño.|¿Dónde está el Señor de Sipán?|¿Qué plato extrañarías más si vivieras fuera?|Nombra tres dulces de feria.|¿En qué mes es la procesión del Señor de los Milagros?|Di dos reservas naturales del Perú.|¿Qué es la minka?
¿Cuál es el color de la mazamorra y de qué maíz sale?|Nombra tres distritos de Lima.|¿Qué fruta amazónica te falta probar?|¿Qué recuerdo tienes de un viaje en bus por el país?|Di el nombre de un volcán de Arequipa.|¿Qué es el ayni?|¿Qué sánguche peruano pedirías ahora?|Nombra dos deportistas peruanos destacados.|¿Qué fiesta se celebra el Día de la Canción Criolla?|¿Qué lugar del Perú pondrías en una postal?|Di tres ingredientes de la causa.|¿Qué orgullo peruano contarías afuera?
`.replace(/\n/g, '|')),
  },
];

export interface PromptDeck {
  next(categoryId: string): string;
  remaining(categoryId: string): number;
}

/** Mazo barajado por categoría: no repite carta hasta agotarlo. */
export function createPromptDeck(rng: Rng = Math.random): PromptDeck {
  const piles = new Map<string, string[]>();
  const pile = (id: string): string[] => {
    let p = piles.get(id);
    if (!p || !p.length) {
      p = shuffleWithRng((PROMPT_CATEGORIES.find((c) => c.id === id) ?? PROMPT_CATEGORIES[0]).cards, rng);
      piles.set(id, p);
    }
    return p;
  };
  return {
    next: (id) => pile(id).pop() as string,
    remaining: (id) => pile(id).length,
  };
}

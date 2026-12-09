// Fichas de la suite Mesa y Fiesta (11 juegos). Se separan de catalog.ts para no engordarlo;
// los textos de `controls` repiten los de cada `*Game.ts` (lo que ve el jugador en pantalla).
import type { GameDescriptor, GuideExampleFrame } from './types.ts';

export type BoardPartyId =
  | 'uno2d'
  | 'jenga3d'
  | 'sapo3d'
  | 'cacho2d'
  | 'tutifruti2d'
  | 'battleship2d'
  | 'connect4_2d'
  | 'domino2d'
  | 'impostor2d'
  | 'charades2d'
  | 'partycards2d';

export const BOARDPARTY_IDS: BoardPartyId[] = [
  'uno2d',
  'jenga3d',
  'sapo3d',
  'cacho2d',
  'tutifruti2d',
  'battleship2d',
  'connect4_2d',
  'domino2d',
  'impostor2d',
  'charades2d',
  'partycards2d',
];

function frame(accent: string, inner: string, caption: string): GuideExampleFrame {
  const svg = `<svg viewBox="0 0 320 180" width="320" height="180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${caption.replace(/"/g, '&quot;')}"><rect x="1" y="1" width="318" height="178" rx="10" fill="var(--bg-elevated)" stroke="var(--border-strong)" stroke-width="1.5"/><g style="--frame-accent:${accent}">${inner}</g></svg>`;
  return { svg, caption };
}

const text = (x: number, y: number, label: string, size = 12, fill = 'var(--ink-primary)', weight = 700): string =>
  `<text x="${x}" y="${y}" text-anchor="middle" fill="${fill}" font-size="${size}" font-weight="${weight}">${label}</text>`;

const curtainFrame = (accent: string, who: string): GuideExampleFrame =>
  frame(
    accent,
    `<rect x="52" y="30" width="216" height="120" rx="12" fill="var(--bg-panel)" stroke="${accent}" stroke-width="2"/>${text(160, 72, `Pasa el dispositivo a ${who}`, 13)}${text(160, 92, 'Lo privado queda oculto', 11, 'var(--ink-secondary)', 400)}<rect x="96" y="106" width="128" height="30" rx="6" fill="${accent}"/>${text(160, 126, `Soy ${who}, mostrar`, 11, '#fff')}`,
    'En Fiesta, una cortina tapa lo privado hasta que el siguiente jugador confirma.'
  );

const soft = (hex: string): string => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, 0.14)`;
};

type Spec = Omit<GameDescriptor, 'id' | 'category' | 'accentSoft' | 'supportsInfinite'>;

const entry = (id: BoardPartyId, spec: Spec): GameDescriptor => ({
  ...spec,
  id,
  category: 'boardparty',
  tags: ['boardparty'],
  accentSoft: soft(spec.accent),
});

const card = (x: number, y: number, fill: string, label: string, ink = '#fff'): string =>
  `<rect x="${x}" y="${y}" width="50" height="70" rx="7" fill="${fill}" stroke="#fff" stroke-width="3"/>${text(x + 25, y + 44, label, 22, ink, 800)}`;

const dice = (x: number, y: number, held: boolean, pips: [number, number][]): string =>
  `<rect x="${x}" y="${y}" width="46" height="46" rx="9" fill="#f6f1e3" stroke="${held ? 'var(--accent-cyan)' : '#8b7d62'}" stroke-width="${held ? 4 : 2}"/>${pips
    .map(([px, py]) => `<circle cx="${x + px}" cy="${y + py}" r="4" fill="#26231c"/>`)
    .join('')}`;

export const BOARDPARTY_CATALOG: Record<BoardPartyId, GameDescriptor> = {
  uno2d: entry('uno2d', {
    title: 'UNO / 8 LOCOS',
    subtitle: 'Cartas por colores · Solitario o Fiesta',
    dimension: '2D',
    axis: 'logic',
    accent: '#DC2626',
    controlsPC: '1-9 jugar carta · D robar · U cantar UNO · A acusar',
    controlsTouch: 'Toca la carta resaltada o el botón Robar',
    description:
      'Queda sin cartas antes que nadie igualando color, número o símbolo. Incluye Salta, Reversa, +2, +4, comodines y la variante 8 Locos.',
    keywords: ['uno', 'cartas', 'ocho locos', 'fiesta', 'bots', 'familia'],
    guide: {
      objective: 'Quédate sin cartas antes que nadie. Entrena planificación del color y memoria de lo que ya salió.',
      howToPlay: [
        'Juega una carta del mismo color, número o símbolo que la de arriba; los comodines sirven siempre.',
        'Si no puedes o no quieres jugar, roba una carta y pasa el turno.',
        'Al jugar tu penúltima carta pulsa UNO antes; si lo olvidas y te acusan, robas 2.',
      ],
      sectionTutorials: [
        {
          name: 'Cartas especiales',
          tip: 'Salta quita el turno al siguiente, Reversa cambia el sentido, +2 y +4 hacen robar al siguiente, y el comodín te deja elegir el color.',
        },
        { name: 'Variante 8 Locos', tip: 'Cada 8 hace de comodín y cambia el color; el resto de las reglas no cambia.' },
        {
          name: 'Solitario y Fiesta',
          tip: 'Solitario te enfrenta a hasta 3 bots que mejoran con la dificultad. En Fiesta una cortina oculta tu mano entre turnos.',
        },
      ],
      controls: [
        { keys: ['1-9'], touch: 'Toca la carta', action: 'Jugar la carta de tu mano', tone: 'primary' },
        { keys: ['D'], touch: 'Botón Robar', action: 'Robar una carta y pasar' },
        { keys: ['U'], touch: 'Botón UNO', action: 'Cantar UNO antes de tu penúltima carta' },
        { keys: ['A'], touch: 'Botón Acusar', action: 'Acusar a quien no cantó UNO' },
      ],
      example: {
        frames: [
          frame(
            '#DC2626',
            `${card(135, 14, '#dc2626', '7')}${text(160, 108, 'Color actual: Rojo', 11, 'var(--ink-secondary)', 600)}${card(66, 112, '#dc2626', '3')}${card(135, 112, '#16a34a', '7')}${card(204, 112, '#eab308', 'Salta', '#1b1400')}`,
            'Las cartas resaltadas coinciden en color o número con la de arriba.'
          ),
          curtainFrame('#DC2626', 'Lucía'),
        ],
      },
      practice: 'Juega contra bots novatos y aprende el efecto de cada carta sin presión.',
      challenge: 'Gana a bots más fuertes: tu sesión en Solitario cuenta para tu eje de Lógica.',
    },
  }),

  jenga3d: entry('jenga3d', {
    title: 'JENGA 3D',
    subtitle: 'Torre con física real · Solitario o Fiesta',
    dimension: '3D',
    axis: 'aim',
    accent: '#B45309',
    controlsPC: 'Flechas elegir bloque · Espacio sacar o colocar · Q/E girar cámara',
    controlsTouch: 'Arrastra un bloque para sacarlo; arrastra el fondo para girar',
    description:
      'Saca un bloque de la torre de 54 y colócalo arriba sin derribarla. La física es real: el que tumba la torre pierde.',
    keywords: ['jenga', 'torre', 'bloques', 'fisica', 'pulso', 'fiesta'],
    guide: {
      objective: 'Saca bloques y apílalos arriba sin derribar la torre. Entrena pulso y lectura de equilibrio.',
      howToPlay: [
        'Arrastra un bloque a lo largo de su lado largo hasta que salga; los pisos de arriba no se tocan.',
        'Con el bloque en la mano, toca el hueco verde de la cima para colocarlo.',
        'Quien derriba la torre pierde. Dejar un piso con un solo costado la desequilibra.',
      ],
      sectionTutorials: [
        { name: 'Qué bloque sacar', tip: 'Los del centro de cada piso suelen ser los más seguros; evita quitar dos costados del mismo piso.' },
        { name: 'Cámara y teclado', tip: 'Q y E giran la cámara; con flechas eliges el bloque y Espacio lo saca o lo coloca.' },
        { name: 'Solitario y Fiesta', tip: 'El bot elige con más cuidado según la dificultad. En Fiesta se alternan los turnos en la misma pantalla.' },
      ],
      controls: [
        { keys: ['↑', '↓', '←', '→'], touch: 'Arrastra el bloque', action: 'Elegir bloque' },
        { keys: ['Espacio'], touch: 'Soltar fuera', action: 'Sacar o colocar', tone: 'primary' },
        { keys: ['Q', 'E'], touch: 'Arrastra el fondo', action: 'Girar cámara' },
      ],
      example: {
        frames: [
          frame(
            '#B45309',
            `<g fill="#d9a566" stroke="#6b4423" stroke-width="2"><rect x="96" y="28" width="128" height="20" rx="3"/><rect x="96" y="52" width="40" height="20" rx="3"/><rect x="144" y="52" width="32" height="20" rx="3" fill="none" stroke-dasharray="4 3"/><rect x="184" y="52" width="40" height="20" rx="3"/><rect x="96" y="76" width="128" height="20" rx="3"/><rect x="96" y="100" width="128" height="20" rx="3"/><rect x="96" y="124" width="128" height="20" rx="3"/></g><path d="M176 62h60m-8-7l8 7-8 7" stroke="var(--accent-cyan)" stroke-width="3" fill="none"/>`,
            'Saca un bloque de un piso inferior arrastrándolo a lo largo.'
          ),
          curtainFrame('#B45309', 'Mateo'),
        ],
      },
      practice: 'Aprende a leer la torre contra un bot cuidadoso o descuidado.',
      challenge: 'Vence a bots más precisos: cuenta para tu eje de Puntería.',
    },
  }),

  sapo3d: entry('sapo3d', {
    title: 'SAPO PERUANO 3D',
    subtitle: 'Lanza fichas a la boca de la rana',
    dimension: '3D',
    axis: 'aim',
    accent: '#A16207',
    controlsPC: '←/→ apuntar · ↑/↓ fuerza · Espacio lanzar',
    controlsTouch: 'Arrastra sobre la mesa y suelta para lanzar',
    description:
      'Lanza fichas de bronce a los agujeros de la mesa del sapo. La boca de la rana dorada vale 1000 puntos y gana al instante.',
    keywords: ['sapo', 'rana', 'puntería', 'fichas', 'peruano', 'fiesta'],
    guide: {
      objective: 'Suma puntos metiendo fichas en los agujeros. Entrena puntería y control de fuerza.',
      howToPlay: [
        'Arrastra sobre la mesa: a los lados apuntas y hacia abajo cargas fuerza; al soltar, lanzas.',
        'Cada agujero marca sus puntos; la boca de la rana vale 1000 y gana la partida al instante.',
        'Cada jugador tiene 12 fichas, en turnos de 4 lanzamientos.',
      ],
      sectionTutorials: [
        { name: 'Guía de puntos', tip: 'Los puntos blancos muestran solo el inicio del tiro y la mano tiembla un poco: afina por tanteo.' },
        { name: 'Con teclado o botones', tip: 'Las flechas ajustan dirección y fuerza; Espacio lanza. También hay botones para pantalla táctil.' },
        { name: 'Solitario y Fiesta', tip: 'El bot apunta peor en Novato y casi siempre a la boca en Experto. En Fiesta se alternan los turnos.' },
      ],
      controls: [
        { keys: ['←', '→'], touch: 'Arrastrar a los lados', action: 'Apuntar' },
        { keys: ['↑', '↓'], touch: 'Arrastrar abajo', action: 'Fuerza' },
        { keys: ['Espacio'], touch: 'Soltar', action: 'Lanzar', tone: 'primary' },
      ],
      example: {
        frames: [
          frame(
            '#A16207',
            `<rect x="80" y="24" width="160" height="132" rx="8" fill="#15624a" stroke="#8a5a2b" stroke-width="4"/><circle cx="160" cy="84" r="13" fill="#0b0b0b" stroke="#d4a017" stroke-width="3"/>${text(160, 88, '1000', 9, '#fdf6e3')}<circle cx="160" cy="46" r="11" fill="#0b0b0b" stroke="#d4a017" stroke-width="2"/><circle cx="116" cy="66" r="11" fill="#0b0b0b" stroke="#d4a017" stroke-width="2"/><circle cx="204" cy="66" r="11" fill="#0b0b0b" stroke="#d4a017" stroke-width="2"/><circle cx="160" cy="138" r="8" fill="#b0732f"/><path d="M160 128V100" stroke="#fff" stroke-width="2" stroke-dasharray="3 4"/>`,
            'Apunta, carga fuerza y suelta: la ficha vuela hacia el agujero.'
          ),
          curtainFrame('#A16207', 'Camila'),
        ],
      },
      practice: 'Practica dirección y fuerza contra un bot que falla bastante.',
      challenge: 'Vence a bots más certeros: cuenta para tu eje de Puntería.',
    },
  }),

  cacho2d: entry('cacho2d', {
    title: 'CACHO PERUANO',
    subtitle: 'Dados con 11 casillas · Solitario o Fiesta',
    dimension: '2D',
    axis: 'logic',
    accent: '#7C2D12',
    controlsPC: 'R o Espacio tirar · 1-5 guardar dado · Tab y Enter anotar',
    controlsTouch: 'Toca el dado para guardarlo y la casilla para anotar',
    description:
      'Tira cinco dados hasta tres veces por turno y llena tus 11 casillas: números, escalera, full, póker, generala y dormida.',
    keywords: ['cacho', 'dados', 'generala', 'dormida', 'peruano', 'azar'],
    guide: {
      objective: 'Llena tus 11 casillas con la mayor suma. Entrena probabilidad y decisión bajo azar.',
      howToPlay: [
        'Agita el cubilete: tienes hasta 3 tiros por turno.',
        'Toca un dado para guardarlo; los demás vuelven al cubilete.',
        'Anota en una casilla libre. Si nada encaja, tacha una con 0.',
      ],
      sectionTutorials: [
        { name: 'Combinaciones', tip: 'Escalera vale 20, full 30, póker 40 y generala 50; en el primer tiro suman 5 extra (escalera, full y póker).' },
        { name: 'Dormida', tip: 'Cinco dados iguales en el primer tiro es Dormida y vale 100: decide al instante si la anotas.' },
        { name: 'Solitario y Fiesta', tip: 'Hasta 4 jugadores en la misma hoja. El bot guarda los dados que más repite y anota donde menos pierde.' },
      ],
      controls: [
        { keys: ['R', 'Espacio'], touch: 'Agitar cubilete', action: 'Tirar', tone: 'primary' },
        { keys: ['1-5'], touch: 'Toca el dado', action: 'Guardar dado' },
        { keys: ['Tab', 'Enter'], touch: 'Toca la casilla', action: 'Anotar' },
      ],
      example: {
        frames: [
          frame(
            '#7C2D12',
            `${dice(24, 40, true, [[12, 12], [34, 34], [23, 23]])}${dice(80, 40, true, [[12, 12], [34, 34], [23, 23]])}${dice(136, 40, false, [[12, 12], [34, 34]])}${dice(192, 40, true, [[12, 12], [34, 34], [23, 23]])}${dice(248, 40, false, [[12, 12], [34, 12], [12, 34], [34, 34]])}${text(160, 118, 'Tres trenes guardados', 12, 'var(--ink-primary)')}${text(160, 140, 'Tira los otros dos dados', 11, 'var(--ink-secondary)', 400)}`,
            'El borde marca los dados guardados; el resto vuelve al cubilete.'
          ),
          curtainFrame('#7C2D12', 'Diego'),
        ],
      },
      practice: 'Aprende qué casilla conviene sin que el bot te apure.',
      challenge: 'Supera a bots más afinados: cuenta para tu eje de Lógica.',
    },
  }),

  tutifruti2d: entry('tutifruti2d', {
    title: 'TUTI FRUTI',
    subtitle: 'Palabras por categoría · Solitario o Fiesta',
    dimension: '2D',
    axis: 'logic',
    accent: '#C2410C',
    controlsPC: 'Escribe · Enter siguiente campo · Enter en el último: ¡Alto!',
    controlsTouch: 'Escribe cada respuesta y toca ¡Alto!',
    description:
      'Gira la ruleta, escribe una palabra por categoría con esa letra y gana puntos si nadie más la puso. El grupo puede tachar respuestas inventadas.',
    keywords: ['tuti fruti', 'basta', 'palabras', 'letras', 'categorias', 'vocabulario'],
    guide: {
      objective: 'Escribe una palabra por categoría con la letra sorteada. Entrena fluidez verbal y velocidad de recuerdo.',
      howToPlay: [
        'Gira la ruleta: la letra no se repite entre rondas.',
        'Completa las 7 categorías antes de que se acabe el tiempo y pulsa ¡Alto!.',
        'Puntos: 100 si nadie más la puso, 50 si se repite y 0 si falta o no empieza con la letra.',
      ],
      sectionTutorials: [
        { name: 'Revisión del grupo', tip: 'Al final de cada ronda puedes tachar respuestas que parezcan inventadas; las tachadas valen 0.' },
        { name: 'Rondas y tiempo', tip: 'Elige 3, 5 o 7 rondas y 60, 90 o 120 segundos antes de empezar.' },
        { name: 'Solitario y Fiesta', tip: 'En Solitario los bots responden con un diccionario propio. En Fiesta cada jugador escribe a solas, con cortina entre turnos.' },
      ],
      controls: [
        { keys: ['Enter'], touch: 'Siguiente campo', action: 'Avanzar de categoría' },
        { keys: ['Enter'], touch: 'Botón ¡Alto!', action: 'En el último campo, ¡Alto!', tone: 'primary' },
      ],
      example: {
        frames: [
          frame(
            '#C2410C',
            `<circle cx="70" cy="90" r="44" fill="var(--bg-panel)" stroke="#C2410C" stroke-width="3"/>${text(70, 108, 'T', 52, '#C2410C', 800)}<rect x="132" y="42" width="164" height="28" rx="6" fill="var(--bg-panel)" stroke="var(--border-strong)"/>${text(214, 61, 'Animal: Tigre', 12)}<rect x="132" y="78" width="164" height="28" rx="6" fill="var(--bg-panel)" stroke="var(--border-strong)"/>${text(214, 97, 'Color: Turquesa', 12)}<rect x="132" y="114" width="164" height="28" rx="6" fill="var(--bg-panel)" stroke="var(--border-strong)"/>${text(214, 133, 'Ciudad: Tacna', 12)}`,
            'Cada respuesta debe empezar con la letra del sorteo.'
          ),
          curtainFrame('#C2410C', 'Valeria'),
        ],
      },
      practice: 'Escribe sin prisa y aprende qué palabras reconoce el diccionario de los bots.',
      challenge: 'Vence a bots que aciertan casi todo: cuenta para tu eje de Lógica.',
    },
  }),

  battleship2d: entry('battleship2d', {
    title: 'BATALLA NAVAL',
    subtitle: 'Flota de 5 barcos · Solitario o Fiesta',
    dimension: '2D',
    axis: 'logic',
    accent: '#0369A1',
    controlsPC: 'R girar · Flechas mover cursor · Enter colocar o disparar',
    controlsTouch: 'Toca la casilla para colocar o disparar',
    description:
      'Coloca 5 barcos en un mar de 10 por 10 y hunde la flota rival antes de que hundan la tuya. El bot caza y remata los barcos tocados.',
    keywords: ['batalla naval', 'barcos', 'flota', 'hundir', 'tablero'],
    guide: {
      objective: 'Hunde la flota rival antes de que hundan la tuya. Entrena deducción espacial.',
      howToPlay: [
        'Coloca 5 barcos en tu mar de 10 por 10; pulsa R para girar antes de colocar.',
        'Por turnos, dispara a una casilla del mar rival: agua, tocado o hundido.',
        'Tras un tocado, prueba las casillas vecinas para seguir la línea del barco.',
      ],
      sectionTutorials: [
        { name: 'Colocación', tip: 'Puedes colocar al azar o borrar y repetir; los barcos no se solapan.' },
        { name: 'Caza y remate', tip: 'Dispara en damero para cubrir más mar y, al tocar, alinea los disparos en la misma fila o columna.' },
        { name: 'Solitario y Fiesta', tip: 'En Fiesta una cortina oculta cada mar entre turnos, y el bot ajusta su puntería a la dificultad.' },
      ],
      controls: [
        { keys: ['R'], touch: 'Girar barco', action: 'Rotar' },
        { keys: ['↑', '↓', '←', '→'], touch: 'Toca la casilla', action: 'Mover cursor' },
        { keys: ['Enter'], touch: 'Toca la casilla', action: 'Colocar o disparar', tone: 'primary' },
      ],
      example: {
        frames: [
          frame(
            '#0369A1',
            `<g stroke="rgba(255,255,255,0.3)" fill="#1f4e70">${Array.from({ length: 25 }, (_, i) => `<rect x="${100 + (i % 5) * 24}" y="${30 + Math.floor(i / 5) * 24}" width="22" height="22" rx="3"/>`).join('')}</g><g fill="#d9701f"><rect x="124" y="54" width="22" height="22" rx="3"/><rect x="148" y="54" width="22" height="22" rx="3"/></g><g fill="#123246"><rect x="196" y="102" width="22" height="22" rx="3"/></g>${text(135, 70, '×', 18, '#fff', 800)}${text(159, 70, '×', 18, '#fff', 800)}`,
            'Las casillas naranjas son impactos; las oscuras, agua.'
          ),
          curtainFrame('#0369A1', 'Andrés'),
        ],
      },
      practice: 'Dispara contra un bot que a veces erra al azar y aprende su patrón.',
      challenge: 'Vence a un bot que remata cada barco: cuenta para tu eje de Lógica.',
    },
  }),

  connect4_2d: entry('connect4_2d', {
    title: 'CONECTA 4',
    subtitle: 'Cuatro en línea · Solitario o Fiesta',
    dimension: '2D',
    axis: 'logic',
    accent: '#1D4ED8',
    controlsPC: '1-7 soltar ficha · Flechas y Enter elegir columna',
    controlsTouch: 'Toca la columna para soltar tu ficha',
    description:
      'Alinea cuatro fichas en horizontal, vertical o diagonal antes que tu rival. El bot usa minimax y bloquea tus amenazas de tres.',
    keywords: ['conecta 4', 'cuatro en linea', 'fichas', 'minimax', 'tablero'],
    guide: {
      objective: 'Alinea 4 fichas antes que tu rival. Entrena anticipación y lectura de amenazas.',
      howToPlay: [
        'Elige una columna: la ficha cae hasta la casilla libre más baja.',
        'Gana quien alinee 4 en horizontal, vertical o diagonal.',
        'Antes de atacar, bloquea cualquier línea rival de 3.',
      ],
      sectionTutorials: [
        { name: 'Control del centro', tip: 'La columna central participa en más líneas posibles: dispútala pronto.' },
        { name: 'Amenazas dobles', tip: 'Dos líneas de 3 abiertas a la vez no se pueden bloquear con una sola ficha.' },
        { name: 'Solitario y Fiesta', tip: 'El bot mira 2, 4 o 6 jugadas adelante según la dificultad. En Fiesta alternan quién empieza cada partida.' },
      ],
      controls: [
        { keys: ['1-7'], touch: 'Toca la columna', action: 'Soltar ficha', tone: 'primary' },
        { keys: ['←', '→', 'Enter'], touch: 'Toca la columna', action: 'Elegir y soltar' },
      ],
      example: {
        frames: [
          frame(
            '#1D4ED8',
            `<rect x="66" y="22" width="188" height="140" rx="10" fill="#1d3f9c"/>${Array.from({ length: 28 }, (_, i) => {
              const r = Math.floor(i / 7);
              const c = i % 7;
              const fill = r === 3 && c >= 2 && c <= 5 ? '#ef4444' : r === 2 && c === 3 ? '#facc15' : r === 3 && c === 1 ? '#facc15' : '#0d1f4d';
              return `<circle cx="${86 + c * 25}" cy="${42 + r * 32}" r="10" fill="${fill}"/>`;
            }).join('')}`,
            'Cuatro fichas rojas seguidas en la fila de abajo ganan la partida.'
          ),
          curtainFrame('#1D4ED8', 'Rosa'),
        ],
      },
      practice: 'Juega contra un bot que solo mira dos jugadas adelante.',
      challenge: 'Vence al bot que calcula seis jugadas: cuenta para tu eje de Lógica.',
    },
  }),

  domino2d: entry('domino2d', {
    title: 'DOMINÓ DOBLE 6',
    subtitle: '28 fichas · 2 a 4 jugadores',
    dimension: '2D',
    axis: 'logic',
    accent: '#334155',
    controlsPC: '1-9 elegir ficha · ←/→ extremo · D robar · P pasar',
    controlsTouch: 'Toca la ficha y el extremo donde ponerla',
    description:
      'Coloca todas tus fichas antes que nadie encajando los puntos en los extremos de la cadena. Si todos pasan, gana quien suma menos.',
    keywords: ['domino', 'fichas', 'tranca', 'cadena', 'peruano'],
    guide: {
      objective: 'Coloca todas tus fichas primero o gana la tranca con menos puntos. Entrena memoria y conteo.',
      howToPlay: [
        'Sale quien tiene el doble más alto. Cada ficha debe coincidir con un extremo de la cadena.',
        'Si tu ficha encaja en los dos extremos, elige izquierda o derecha.',
        'Sin jugada, roba del pozo; si está vacío, pasa.',
      ],
      sectionTutorials: [
        { name: 'Tranca', tip: 'Si todos pasan seguidos hay tranca: gana quien suma menos puntos en la mano.' },
        { name: 'Contar fichas', tip: 'Anota qué números van saliendo: si ya salieron las 7 fichas de un número, nadie más lo tiene.' },
        { name: 'Solitario y Fiesta', tip: 'Hasta 3 bots que juegan mejor en dificultad alta. En Fiesta tu mano se oculta entre turnos.' },
      ],
      controls: [
        { keys: ['1-9'], touch: 'Toca la ficha', action: 'Elegir ficha', tone: 'primary' },
        { keys: ['←', '→'], touch: 'Botones de extremo', action: 'Elegir extremo' },
        { keys: ['D', 'P'], touch: 'Robar / Pasar', action: 'Sin jugada' },
      ],
      example: {
        frames: [
          frame(
            '#334155',
            `<g fill="#f4efe2" stroke="#4a4538" stroke-width="2"><rect x="40" y="38" width="76" height="38" rx="6"/><rect x="122" y="38" width="76" height="38" rx="6"/><rect x="204" y="38" width="76" height="38" rx="6"/><rect x="82" y="108" width="76" height="38" rx="6" stroke="var(--accent-cyan)" stroke-width="3"/></g><g stroke="#4a4538" stroke-width="2"><line x1="78" y1="42" x2="78" y2="72"/><line x1="160" y1="42" x2="160" y2="72"/><line x1="242" y1="42" x2="242" y2="72"/><line x1="120" y1="112" x2="120" y2="142"/></g>${text(59, 63, '2', 16, '#26231c')}${text(97, 63, '4', 16, '#26231c')}${text(141, 63, '4', 16, '#26231c')}${text(179, 63, '6', 16, '#26231c')}${text(223, 63, '6', 16, '#26231c')}${text(261, 63, '1', 16, '#26231c')}${text(101, 133, '1', 16, '#26231c')}${text(139, 133, '3', 16, '#26231c')}`,
            'La ficha 1-3 encaja en el extremo derecho, que termina en 1.'
          ),
          curtainFrame('#334155', 'Luis'),
        ],
      },
      practice: 'Juega contra bots que eligen fichas al azar y aprende a contar.',
      challenge: 'Vence a bots que cuidan sus fichas: cuenta para tu eje de Lógica.',
    },
  }),

  impostor2d: entry('impostor2d', {
    title: 'EL IMPOSTOR',
    subtitle: 'Palabra secreta · 3 a 10 jugadores',
    dimension: '2D',
    axis: 'logic',
    accent: '#9333EA',
    controlsPC: 'Espacio (mantener) ver rol · Tab y Enter votar',
    controlsTouch: 'Mantén pulsado para ver tu rol; toca un nombre para votar',
    description:
      'Todos conocen una palabra secreta menos el impostor. Den pistas sin revelarla y voten a quién creen que no la sabe.',
    keywords: ['impostor', 'palabra secreta', 'deduccion', 'fiesta', 'grupo'],
    guide: {
      objective: 'Descubre quién no conoce la palabra secreta, o disimula si eres tú. Entrena deducción social.',
      howToPlay: [
        'Cada persona mantiene pulsado el botón para ver en secreto la palabra o si es el impostor.',
        'Por turnos, cada una dice una pista corta sin revelar la palabra.',
        'Después de discutir, voten a quien crean que es el impostor.',
      ],
      sectionTutorials: [
        { name: 'Pistas útiles', tip: 'Una buena pista es clara para quien sabe la palabra pero no la regala a quien no la sabe.' },
        { name: 'Puntos', tip: 'Si descubren al impostor, cada tripulante suma 1; si escapa o hay empate, el impostor suma 2.' },
        { name: 'Solitario y Fiesta', tip: 'En Solitario tú conoces la palabra y los bots dan pistas: encuentra al intruso. En Fiesta, la cortina protege el rol de cada uno.' },
      ],
      controls: [
        { keys: ['Espacio'], touch: 'Mantener pulsado', action: 'Ver tu rol', tone: 'primary' },
        { keys: ['Tab', 'Enter'], touch: 'Toca un nombre', action: 'Votar' },
      ],
      example: {
        frames: [
          frame(
            '#9333EA',
            `<rect x="52" y="30" width="216" height="46" rx="10" fill="var(--bg-panel)" stroke="#9333EA" stroke-width="2" stroke-dasharray="5 4"/>${text(160, 58, 'La palabra es: Ceviche', 14)}<rect x="96" y="96" width="128" height="34" rx="8" fill="#9333EA"/>${text(160, 118, 'Mantener para ver', 12, '#fff')}${text(160, 152, 'Suelta y la pantalla vuelve a ocultarse', 10, 'var(--ink-secondary)', 400)}`,
            'El rol solo se ve mientras mantienes pulsado el botón.'
          ),
          curtainFrame('#9333EA', 'Ana'),
        ],
      },
      practice: 'Lee las pistas de los bots y aprende a detectar respuestas vagas.',
      challenge: 'Descubre al impostor entre bots que disimulan mejor.',
    },
  }),

  charades2d: entry('charades2d', {
    title: 'CHARADAS',
    subtitle: 'Actúa y adivina contra el reloj',
    dimension: '2D',
    axis: 'logic',
    accent: '#BE185D',
    controlsPC: 'Enter ¡Acertó! · P pasar',
    controlsTouch: 'Toca ¡Acertó! o Pasar',
    description:
      'Quien actúa mira la palabra y la representa sin hablar mientras el grupo adivina. En Solitario adivinas con pistas que se van abriendo.',
    keywords: ['charadas', 'mimica', 'adivinar', 'palabras', 'fiesta', 'pistas'],
    guide: {
      objective: 'Actúa o deduce palabras contra el reloj. Entrena expresión y asociación rápida.',
      howToPlay: [
        'En Fiesta, quien actúa mira la palabra y la representa sin hablar.',
        'Si adivinan, pulsa ¡Acertó!; si se traban, Pasar.',
        'Cada acierto suma 1 punto a quien actúa.',
      ],
      sectionTutorials: [
        { name: 'Categorías', tip: 'Elige entre comida peruana, películas, animales, acciones, anime y gaming, o historia antes de empezar.' },
        { name: 'Solitario con pistas', tip: 'Adivinas 6 palabras: cuantas menos pistas abras, más puntos ganas. Las tildes y mayúsculas no importan.' },
        { name: 'Fiesta', tip: 'Cada persona actúa durante 45, 60 o 90 segundos; una cortina oculta la palabra al resto antes de empezar.' },
      ],
      controls: [
        { keys: ['Enter'], touch: '¡Acertó!', action: 'Sumar punto o responder', tone: 'primary' },
        { keys: ['P'], touch: 'Pasar', action: 'Saltar palabra' },
      ],
      example: {
        frames: [
          frame(
            '#BE185D',
            `${text(160, 40, 'Quedan 42 s · Aciertos: 2', 12, 'var(--ink-secondary)', 600)}<rect x="62" y="54" width="196" height="50" rx="10" fill="var(--bg-panel)" stroke="#BE185D" stroke-width="2"/>${text(160, 87, 'Lomo saltado', 22, 'var(--ink-primary)', 800)}<rect x="62" y="120" width="104" height="32" rx="8" fill="#BE185D"/>${text(114, 141, '¡Acertó!', 13, '#fff')}<rect x="176" y="120" width="82" height="32" rx="8" fill="var(--bg-panel)" stroke="var(--border-strong)"/>${text(217, 141, 'Pasar', 13)}`,
            'Quien actúa ve la palabra y marca ¡Acertó! o Pasar.'
          ),
          curtainFrame('#BE185D', 'Pedro'),
        ],
      },
      practice: 'Adivina con pistas sin reloj de grupo y aprende cada categoría.',
      challenge: 'Acierta las 6 palabras abriendo pocas pistas.',
    },
  }),

  partycards2d: entry('partycards2d', {
    title: 'RETOS Y PREGUNTAS',
    subtitle: 'Cartas para romper el hielo',
    dimension: '2D',
    axis: 'logic',
    accent: '#0F766E',
    controlsPC: 'Espacio sacar carta · C cumplido · P paso',
    controlsTouch: 'Toca una categoría y marca Cumplido o Paso',
    description:
      'Saca cartas de rompehielos, debate, creatividad o cultura peruana. Una ruleta elige a quién le toca y el mazo no repite hasta agotarse.',
    keywords: ['retos', 'preguntas', 'rompehielos', 'cartas', 'fiesta', 'debate'],
    guide: {
      objective: 'Responde preguntas y cumple retos amables. Entrena expresión oral y escucha.',
      howToPlay: [
        'En Fiesta, la ruleta elige quién sigue; nadie repite hasta que pasen todos.',
        'Elige una categoría y saca carta; el mazo no repite hasta agotarse.',
        'Marca Cumplido para sumar 1 punto o Paso sin castigo.',
      ],
      sectionTutorials: [
        { name: 'Categorías', tip: 'Rompehielos, Debate, Creatividad y Cultura peruana. Con Al azar cada carta sale de una categoría distinta.' },
        { name: 'Sin presión', tip: 'Cualquiera puede saltar una carta que le incomode: no hay castigo por pasar.' },
        { name: 'Solitario y Fiesta', tip: 'En Solitario practicas respuestas a solas. En Fiesta la ruleta reparte los turnos y la ronda termina cuando quieran.' },
      ],
      controls: [
        { keys: ['Espacio'], touch: 'Sacar carta', action: 'Girar o sacar', tone: 'primary' },
        { keys: ['C', 'P'], touch: 'Cumplido / Paso', action: 'Resolver carta' },
      ],
      example: {
        frames: [
          frame(
            '#0F766E',
            `<rect x="56" y="22" width="208" height="86" rx="12" fill="var(--bg-panel)" stroke="#0F766E" stroke-width="2"/>${text(160, 44, 'CREATIVIDAD', 10, '#0F766E', 700)}${text(160, 70, 'Inventa un feriado y explica', 13)}${text(160, 88, 'cómo se celebra.', 13)}<rect x="62" y="124" width="104" height="32" rx="8" fill="#0F766E"/>${text(114, 145, 'Cumplido', 13, '#fff')}<rect x="176" y="124" width="82" height="32" rx="8" fill="var(--bg-panel)" stroke="var(--border-strong)"/>${text(217, 145, 'Paso', 13)}`,
            'Cada carta propone una pregunta o un reto; puedes cumplirla o pasar.'
          ),
          curtainFrame('#0F766E', 'Sofía'),
        ],
      },
      practice: 'Responde a solas para soltar la voz sin público.',
      challenge: 'Completa la ronda en grupo con la ruleta eligiendo a cada persona.',
    },
  }),
};

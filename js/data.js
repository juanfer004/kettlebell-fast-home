// Ejercicios y poses. Cada pose fija cadera, inclinación, pies y manos;
// figure.js calcula rodillas y codos. Lienzo de 200 x 200, suelo en y = 180.

const STAND = { p: [95, 104.8], t: 4, f: [[92, 176], [102, 176]] };
const HINGE = { p: [74, 128], t: 60, f: [[90, 176], [100, 176]] };
const LYING = { p: [95, 166], t: -90, f: [[138, 176], [142, 176]] };
const both = (x, y) => [[x, y], [x + 3, y + 1]];

export const EXERCISES = [
  {
    id: 'sentadilla', reps: '8 repeticiones', loads: ['rodillas'], name: 'Sentadilla con kettlebell al pecho', short: 'Sentadilla al pecho',
    zone: 'piernas', pattern: 'rodilla', level: 1, space: 1,
    steps: ['Sujeta la kettlebell por los lados del asa, pegada al pecho.', 'Baja la cadera entre las rodillas con la espalda larga.', 'Empuja el suelo y sube sin bloquear de golpe.'],
    mistake: 'Que las rodillas se metan hacia dentro. Llévalas en la dirección de los pies.',
    a: { ...STAND, h: both(116, 74), b: [3, 7] },
    b: { p: [74, 146], t: 26, f: STAND.f, h: both(116, 118), b: [3, 7] },
  },
  {
    id: 'peso-muerto', reps: '10 repeticiones', loads: ['espalda'], name: 'Peso muerto', short: 'Peso muerto',
    zone: 'piernas', pattern: 'cadera', level: 1, space: 1,
    steps: ['Pon la kettlebell entre los pies.', 'Lleva la cadera atrás y baja con la espalda recta.', 'Aprieta los glúteos para levantarte.'],
    mistake: 'Redondear la espalda. Si te pasa, baja menos.',
    a: { ...STAND, h: both(99, 105), b: [1, 13] },
    b: { ...HINGE, h: both(110, 150), b: [1, 13] },
  },
  {
    id: 'peso-muerto-escalonado', reps: '6 por lado', loads: ['espalda'], name: 'Peso muerto con un pie atrás', short: 'Peso muerto, pie atrás',
    zone: 'piernas', pattern: 'cadera', level: 2, space: 1, sides: true,
    steps: ['Retrasa un pie y apoya solo la punta.', 'Carga el peso en la pierna de delante y lleva la cadera atrás.', 'Sube empujando con el talón de delante.'],
    mistake: 'Girar la cadera. Mantén los dos lados mirando al frente.',
    a: { p: [92, 104.8], t: 4, f: [[100, 176], [74, 171]], toe2: [10, 9], h: [[99, 105], [92, 104]], b: [1, 13] },
    b: { p: [76, 126], t: 60, f: [[100, 176], [66, 171]], toe2: [10, 9], h: [[114, 148], [100, 126]], b: [1, 13] },
  },
  {
    id: 'talones', reps: '15 repeticiones', loads: [], name: 'Elevación de talones', short: 'Elevación de talones',
    zone: 'piernas', pattern: 'tobillo', level: 1, space: 1,
    steps: ['Sujeta la kettlebell con las dos manos por delante.', 'Sube despacio sobre las puntas.', 'Aguanta un segundo y baja con control.'],
    mistake: 'Rebotar. Cuanto más lento bajes, mejor.',
    a: { ...STAND, h: both(99, 105), b: [1, 13] },
    b: { p: [97, 97], t: 4, f: [[94, 166], [104, 166]], toe: [9, 13], h: both(101, 95), b: [1, 13] },
  },
  {
    id: 'sentadilla-aguantada', reps: 'Aguanta 30 segundos', loads: ['rodillas'], name: 'Sentadilla aguantada', short: 'Sentadilla aguantada',
    zone: 'piernas', pattern: 'rodilla', level: 1, space: 1,
    steps: ['Baja a una sentadilla que puedas mantener.', 'Pega la kettlebell al pecho y respira.', 'Si te cansas, sube un poco y sigue.'],
    mistake: 'Aguantar la respiración. Suelta el aire despacio.',
    a: { p: [75, 140], t: 24, f: STAND.f, h: both(114, 111), b: [3, 7] },
    b: { p: [75, 143], t: 24, f: STAND.f, h: both(114, 114), b: [3, 7] },
  },
  {
    id: 'zancada', reps: '5 por lado', loads: ['rodillas'], name: 'Zancada hacia atrás', short: 'Zancada atrás',
    zone: 'piernas', pattern: 'rodilla', level: 2, space: 2, sides: true,
    steps: ['Sujeta la kettlebell al pecho.', 'Da un paso atrás y baja la rodilla cerca del suelo.', 'Empuja con el pie de delante para volver.'],
    mistake: 'Dar un paso demasiado corto. La rodilla de delante debe ir cómoda.',
    a: { p: [97, 104.8], t: 4, f: [[100, 176], [94, 176]], h: both(118, 74), b: [3, 7] },
    b: { p: [90, 133], t: 6, f: [[112, 176], [57, 168]], toe2: [8, 13], h: both(114, 100), b: [3, 7] },
  },
  {
    id: 'swing', reps: '12 repeticiones', loads: ['espalda', 'hombros'], name: 'Swing a dos manos', short: 'Swing',
    zone: 'piernas', pattern: 'cadera', level: 2, space: 2,
    steps: ['Comprueba que no hay nadie ni nada delante.', 'Lleva la kettlebell atrás entre las piernas con la cadera.', 'Extiende la cadera con fuerza: el peso sube solo hasta el pecho.'],
    mistake: 'Levantarla con los brazos. La fuerza sale de la cadera.',
    a: { p: [74, 122], t: 58, f: STAND.f, h: both(88, 130), b: [-11, 7] },
    b: { p: [96, 104.8], t: 0, f: STAND.f, h: both(141, 66), b: [13, 1] },
  },
  {
    id: 'puente', reps: '12 repeticiones', loads: ['suelo'], name: 'Puente de glúteo con peso', short: 'Puente de glúteo',
    zone: 'piernas', pattern: 'cadera', level: 1, space: 2, floor: true,
    steps: ['Túmbate y apoya la kettlebell sobre la cadera.', 'Sujétala con las dos manos.', 'Sube la cadera apretando los glúteos y baja despacio.'],
    mistake: 'Arquear la zona lumbar. Sube solo hasta quedar en línea recta.',
    a: { ...LYING, h: both(86, 157), b: [6, -5] },
    b: { p: [90, 146], t: -115, n: -90, f: LYING.f, h: both(82, 139), b: [6, -5] },
  },
  {
    id: 'remo', reps: '7 por lado', loads: ['espalda'], name: 'Remo a una mano', short: 'Remo a una mano',
    zone: 'superior', pattern: 'tirar', level: 1, space: 1, sides: true,
    steps: ['Inclínate con la espalda recta y apoya la otra mano en el muslo.', 'Lleva el codo hacia la cadera.', 'Baja el peso con control.'],
    mistake: 'Girar el tronco para ayudarte. Usa menos peso o menos recorrido.',
    a: { p: [76, 118], t: 58, f: [[96, 176], [76, 176]], h: [[116, 139], [101, 124]], b: [1, 13] },
    b: { p: [76, 118], t: 58, f: [[96, 176], [76, 176]], h: [[103, 113], [101, 124]], b: [1, 13] },
  },
  {
    id: 'press', behind: true, reps: '5 por lado', loads: ['hombros'], name: 'Press por encima de la cabeza', short: 'Press vertical',
    zone: 'superior', pattern: 'empujar', level: 2, space: 1, sides: true, overhead: true,
    steps: ['Coloca la kettlebell a la altura del hombro, apoyada en el antebrazo.', 'Aprieta abdomen y glúteos.', 'Empuja hacia arriba hasta estirar el brazo y baja despacio.'],
    mistake: 'Echar la espalda atrás. Si ocurre, el peso es demasiado.',
    a: { ...STAND, h: [[113, 64], [94, 104]], b: [9, 7] },
    b: { ...STAND, h: [[106, 13], [94, 104]], b: [12, 5] },
  },
  {
    id: 'press-frente', reps: '10 repeticiones', loads: ['hombros'], name: 'Press al frente', short: 'Press al frente',
    zone: 'superior', pattern: 'empujar', level: 1, space: 1,
    steps: ['Sujeta la kettlebell por los lados, pegada al pecho.', 'Apriétala entre las manos y estira los brazos al frente.', 'Vuelve al pecho sin soltar la tensión.'],
    mistake: 'Subir los hombros hacia las orejas.',
    a: { ...STAND, h: both(114, 74), b: [5, 0] },
    b: { ...STAND, h: both(140, 68), b: [6, 0] },
  },
  {
    id: 'press-suelo', reps: '6 por lado', loads: ['hombros', 'suelo'], name: 'Press en el suelo', short: 'Press en el suelo',
    zone: 'superior', pattern: 'empujar', level: 1, space: 2, sides: true, floor: true,
    steps: ['Túmbate con las rodillas dobladas.', 'Empuja la kettlebell hacia el techo.', 'Baja hasta que el codo toque el suelo con suavidad.'],
    mistake: 'Doblar la muñeca. Mantenla recta sobre el codo.',
    a: { ...LYING, h: [[58, 143], [70, 172]], b: [9, 0] },
    b: { ...LYING, h: [[49, 120], [70, 172]], b: [9, 0] },
  },
  {
    id: 'curl', reps: '10 repeticiones', loads: [], name: 'Curl a dos manos', short: 'Curl a dos manos',
    zone: 'superior', pattern: 'tirar', level: 1, space: 1,
    steps: ['Sujeta el asa con las dos manos.', 'Dobla los codos sin moverlos del costado.', 'Baja contando dos segundos.'],
    mistake: 'Balancear el cuerpo para subir el peso.',
    a: { ...STAND, h: both(101, 104), b: [1, 13] },
    b: { ...STAND, h: both(117, 70), b: [6, -11] },
  },
  {
    id: 'halo', behind: true, reps: '4 vueltas por sentido', loads: ['hombros'], name: 'Halo alrededor de la cabeza', short: 'Halo',
    zone: 'superior', pattern: 'hombro', level: 1, space: 1,
    steps: ['Sujeta la kettlebell por los lados, boca abajo.', 'Haz un círculo lento alrededor de la cabeza.', 'Cambia de sentido en cada vuelta.'],
    mistake: 'Mover la cabeza para esquivarla. Mueve los brazos, no el cuello.',
    a: { ...STAND, h: both(121, 50), b: [2, -8] },
    b: { ...STAND, h: both(80, 42), b: [-5, 9] },
  },
  {
    id: 'marcha', reps: '10 pasos por lado', loads: [], name: 'Marcha en el sitio con peso a un lado', short: 'Marcha con peso',
    zone: 'superior', pattern: 'core', level: 1, space: 1, sides: true,
    steps: ['Sujeta la kettlebell a un lado, como una maleta.', 'Levanta una rodilla y luego la otra, sin avanzar.', 'Mantén los hombros a la misma altura.'],
    mistake: 'Inclinarte hacia el peso. Crece hacia el techo.',
    a: { p: [95, 104.8], t: 2, f: [[94, 176], [100, 176]], h: [[97, 105], [90, 104]], b: [0, 13] },
    b: { p: [95, 104.8], t: 2, f: [[94, 176], [114, 138]], h: [[97, 105], [86, 103]], b: [0, 13] },
  },
  {
    id: 'bicho-muerto', reps: '6 por lado', loads: ['suelo'], name: 'Abdomen tumbado, pierna a pierna', short: 'Abdomen tumbado',
    zone: 'superior', pattern: 'core', level: 1, space: 2, floor: true,
    steps: ['Túmbate, sujeta la kettlebell sobre el pecho y sube las rodillas.', 'Estira una pierna sin tocar el suelo.', 'Vuelve y cambia de pierna.'],
    mistake: 'Despegar la zona lumbar. Estira menos la pierna si pasa.',
    a: { ...LYING, f: [[132, 131], [135, 132]], toe: [5, -10], h: both(48, 121), b: [1, -6] },
    b: { ...LYING, f: [[132, 131], [163, 158]], toe: [5, -10], h: both(48, 121), b: [1, -6] },
  },
];

export const WARMUP = [
  { id: 'c1', short: 'Bisagra sin peso', tip: 'Lleva la cadera atrás y vuelve, sin prisa.', a: { ...STAND, h: both(103, 104) }, b: { ...HINGE, h: both(98, 134) } },
  { id: 'c2', short: 'Brazos arriba y abajo', tip: 'Sube los brazos al coger aire.', a: { ...STAND, h: both(104, 104) }, b: { ...STAND, h: both(112, 16) } },
];
export const WARM_ALT = { id: 'c3', short: 'Marcha suave sin peso', tip: 'Levanta las rodillas solo hasta donde estés a gusto.', a: { ...STAND, h: both(101, 103) }, b: { ...STAND, f: [[92, 176], [112, 144]], h: both(101, 103) } };
export const COOLDOWN = { id: 'v', short: 'Respira y suelta', tip: 'Coge aire por la nariz y suéltalo despacio.', a: { ...STAND, h: both(102, 104) }, b: { ...STAND, p: [95, 105.4], h: both(114, 92) } };

// Colores inspirados en el código de colores de las kettlebells de competición.
export const WEIGHTS = {
  8: { name: 'rosa', c: '#F4A3BC' }, 12: { name: 'azul', c: '#7DB9F2' }, 16: { name: 'amarilla', c: '#F6C833' },
  20: { name: 'morada', c: '#BDA3F2' }, 24: { name: 'verde', c: '#67CB92' }, 28: { name: 'naranja', c: '#F79C52' }, 32: { name: 'roja', c: '#F5837A' },
};
export const ZONES = { todo: 'Todo el cuerpo', piernas: 'Piernas', superior: 'Brazos y abdomen' };
export const byId = (id) => EXERCISES.find((e) => e.id === id);
export const AVOID = { rodillas: 'Doblar mucho las rodillas', espalda: 'Inclinarme con peso', hombros: 'Cargar los hombros', suelo: 'Tumbarme en el suelo' };

// Plan de 4 semanas: [minutos, zona, formato] por sesión.
export const PLAN = [
  [[8, 'todo', 'intervalos'], [8, 'piernas', 'intervalos'], [10, 'superior', 'intervalos']],
  [[10, 'todo', 'intervalos'], [10, 'piernas', 'intervalos'], [12, 'superior', 'intervalos']],
  [[12, 'todo', 'minuto'], [12, 'piernas', 'intervalos'], [12, 'superior', 'minuto']],
  [[15, 'todo', 'minuto'], [12, 'piernas', 'minuto'], [15, 'todo', 'intervalos']],
];
export const FORMATS = { intervalos: 'Trabajo y descanso', minuto: 'Cada minuto' };

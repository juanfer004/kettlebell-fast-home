// Generador de rutinas: funciones puras, sin DOM.
import { EXERCISES, WARMUP, WARM_ALT, COOLDOWN } from './data.js';

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function available({ level, space, lowCeiling, zone = 'todo', avoid = [] }) {
  return EXERCISES.filter((e) => e.level <= level && e.space <= space
    && !(lowCeiling && e.overhead) && !e.loads.some((l) => avoid.includes(l)) && (zone === 'todo' || e.zone === zone));
}

export function intervals(level, restAdjust = 0) {
  const base = level === 1 ? { work: 30, rest: 20 } : { work: 40, rest: 15 };
  return { work: base.work, rest: Math.max(10, base.rest + restAdjust) };
}

// Elige ejercicios sin repetir y evita dos seguidos con el mismo movimiento.
function pick(pool, size, rand, zone) {
  let left = pool.map((e) => [rand(), e]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const out = [];
  while (out.length < size && left.length) {
    const last = out[out.length - 1];
    const used = new Set(out.map((e) => e.pattern));
    const next = left.find((e) => last && zone === 'todo' && e.zone !== last.zone && !used.has(e.pattern))
      || left.find((e) => !used.has(e.pattern))
      || left.find((e) => !last || e.pattern !== last.pattern) || left[0];
    out.push(next);
    left = left.filter((e) => e !== next);
  }
  return out;
}

function warmMoves(avoid) {
  if (avoid.includes('espalda') && avoid.includes('hombros')) return [WARM_ALT];
  return [avoid.includes('espalda') ? WARM_ALT : WARMUP[0], avoid.includes('hombros') ? WARM_ALT : WARMUP[1]];
}
function warmSteps(secs, avoid) {
  const moves = warmMoves(avoid), each = Math.floor(secs / moves.length);
  return moves.map((ex, i) => ({ type: 'warm', ex, secs: i ? secs - each : each }));
}

// La duración total siempre es exactamente la que pidió la persona.
export function buildRoutine(opts) {
  const { minutes, level, zone = 'todo', restAdjust = 0, seed = 1, avoid = [], format = 'intervalos' } = opts;
  const emom = format === 'minuto';
  const { work, rest } = emom ? { work: 60, rest: 0 } : intervals(level, restAdjust);
  let pool = available(opts), used = zone;
  // Si lo que se evita deja la zona sin ejercicios suficientes, se usa todo el cuerpo.
  if (pool.length < 3) { used = 'todo'; pool = available({ ...opts, zone: 'todo' }); }
  const total = minutes * 60;
  const max = Math.floor((total - 60 - 30 + rest) / (work + rest));

  let best = { n: 0, size: 0 };
  for (const size of [5, 4, 6, 7, 3]) {
    if (size > pool.length) continue;
    const n = Math.floor(max / size) * size;
    if (n > best.n) best = { n, size };
  }
  const circuit = pick(pool, best.size, rng(seed), used);

  const extra = total - (best.n * (work + rest) - rest);
  const cool = Math.min(60, Math.floor(extra / 2));
  let warm = extra - cool;
  // Si sobra mucho tiempo, va a pausas entre vueltas y no a un calentamiento eterno.
  const breaks = best.n / best.size - 1, cap = warmMoves(avoid).length === 1 ? 90 : 120;
  let pause = breaks ? Math.floor((warm - cap) / breaks) : 0;
  if (pause < 10) pause = 0;
  warm -= pause * breaks;

  const steps = warmSteps(warm, avoid);
  for (let i = 0; i < best.n; i++) {
    const ex = circuit[i % best.size];
    const gap = rest + (i % best.size ? 0 : pause);
    if (i && gap) steps.push({ type: 'rest', ex, secs: gap, ...(gap > rest && { lap: true }) });
    steps.push({ type: 'work', ex, secs: work, round: Math.floor(i / best.size) + 1, ...(emom && { reps: ex.reps }) });
  }
  steps.push({ type: 'cool', ex: COOLDOWN, secs: cool });
  return { steps, circuit, rounds: best.n / best.size, work, rest, total, minutes, format, zone: used, fellBack: used !== zone };
}

// Alternativas para cambiar un ejercicio: primero las del mismo movimiento.
export function alternatives(r, id, opts) {
  const old = r.circuit.find((e) => e.id === id), inUse = new Set(r.circuit);
  if (!old) return [];
  const score = (e) => (e.pattern === old.pattern ? 2 : 0) + (e.zone === old.zone ? 1 : 0);
  return available({ ...opts, zone: r.zone }).filter((e) => !inUse.has(e)).sort((a, b) => score(b) - score(a));
}
export function swap(r, from, to) {
  const ex = EXERCISES.find((e) => e.id === to);
  if (!ex || r.circuit.includes(ex) || !r.circuit.some((e) => e.id === from)) return r;
  return { ...r, circuit: r.circuit.map((e) => (e.id === from ? ex : e)),
    steps: r.steps.map((s) => (s.ex.id === from ? { ...s, ex, ...(s.reps && { reps: ex.reps }) } : s)) };
}

// Rutina creada por la persona: respeta su orden, vueltas y tiempos.
export function buildCustom(c, avoid = []) {
  const circuit = c.ex.map((id) => EXERCISES.find((e) => e.id === id)).filter(Boolean);
  const steps = warmSteps(60, avoid);
  for (let r = 1; r <= c.rounds; r++) {
    for (const ex of circuit) {
      if (steps.at(-1).type === 'work') steps.push({ type: 'rest', ex, secs: c.rest });
      steps.push({ type: 'work', ex, secs: c.work, round: r });
    }
  }
  steps.push({ type: 'cool', ex: COOLDOWN, secs: 30 });
  const total = steps.reduce((a, s) => a + s.secs, 0);
  return { steps, circuit, rounds: c.rounds, work: c.work, rest: c.rest, total, minutes: Math.max(1, Math.round(total / 60)), format: 'intervalos', zone: 'todo' };
}

// Lunes de la semana de una fecha, en hora local.
export function weekStart(d) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
export const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Semanas seguidas con el objetivo cumplido. La semana en curso no rompe la racha.
export function weekStreak(sessions, goal, now = new Date()) {
  const days = new Set(sessions.map((s) => dayKey(new Date(s.date))));
  const count = (start) => {
    let n = 0;
    for (let i = 0; i < 7; i++) if (days.has(dayKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)))) n++;
    return n;
  };
  const cur = weekStart(now);
  const back = (w) => new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() - 7 * w);
  let streak = count(cur) >= goal ? 1 : 0;
  for (let w = 1; count(back(w)) >= goal; w++) streak++;
  return streak;
}

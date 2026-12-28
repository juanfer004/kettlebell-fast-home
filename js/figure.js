// Figura articulada en SVG. Interpola entre dos poses y resuelve codos y rodillas.
const rad = (d) => (d * Math.PI) / 180;
const mix = (a, b, k) => a + (b - a) * k;
const mix2 = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];

function joint(a, b, len, dir) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const d = Math.min(Math.hypot(dx, dy), len * 2 - 0.01) || 0.01;
  const ang = Math.atan2(dy, dx) + dir * Math.acos(d / (2 * len));
  return [a[0] + len * Math.cos(ang), a[1] + len * Math.sin(ang)];
}

function solve(A, B, k) {
  const p = mix2(A.p, B.p, k), t = rad(mix(A.t, B.t, k));
  const n = rad(mix(A.n ?? A.t, B.n ?? B.t, k));
  const s = [p[0] + 48 * Math.sin(t), p[1] - 48 * Math.cos(t)];
  const head = [s[0] + 19 * Math.sin(n), s[1] - 19 * Math.cos(n)];
  const toes = [A.toe || [12, 3], B.toe || [12, 3]], toes2 = [A.toe2 || toes[0], B.toe2 || toes[1]];
  const legs = [0, 1].map((i) => {
    const f = mix2(A.f[i], B.f[i], k);
    const toe = mix2(...(i ? toes2 : toes), k);
    return [p, joint(p, f, 36, -1), f, [f[0] + toe[0], f[1] + toe[1]]];
  });
  const arms = [0, 1].map((i) => {
    const h = mix2(A.h[i], B.h[i], k);
    return [s, joint(s, h, 24, 1), h];
  });
  const bell = A.b ? [arms[0][2], mix2(A.b, B.b, k)] : null;
  return { p, s, n, head, legs, arms, bell };
}

const f1 = (v) => v.toFixed(1);
const dot = ([x, y], r) => `M${f1(x - r)},${f1(y)}a${r},${r} 0 1 0 ${r * 2},0a${r},${r} 0 1 0 ${-r * 2},0z`;

// Curva cerrada y suave que pasa por todos los puntos.
function smooth(q) {
  const n = q.length;
  let d = `M${f1(q[0][0])},${f1(q[0][1])}`;
  for (let i = 0; i < n; i++) {
    const a = q[(i + n - 1) % n], b = q[i], c = q[(i + 1) % n], e = q[(i + 2) % n];
    // Tiradores proporcionales al tramo: así no salen picos en los bordes cortos.
    const len = Math.hypot(c[0] - b[0], c[1] - b[1]), k1 = Math.min(1 / 6, len / 3 / (Math.hypot(c[0] - a[0], c[1] - a[1]) || 1)), k2 = Math.min(1 / 6, len / 3 / (Math.hypot(e[0] - b[0], e[1] - b[1]) || 1));
    d += `C${f1(b[0] + (c[0] - a[0]) * k1)},${f1(b[1] + (c[1] - a[1]) * k1)} ${f1(c[0] - (e[0] - b[0]) * k2)},${f1(c[1] - (e[1] - b[1]) * k2)} ${f1(c[0])},${f1(c[1])}`;
  }
  return d + 'z';
}

// Perfiles anatómicos: [posición, grosor delante, grosor detrás].
const THIGH = [[-0.1, 9, 10], [0.08, 11.8, 12.6], [0.32, 12.6, 11.6], [0.58, 11.6, 9.8], [0.76, 10, 7.6], [0.9, 7.6, 6.2], [1.04, 6, 5.2]];
const SHIN = [[-0.08, 5.2, 4.8], [0.06, 6.8, 6], [0.18, 6, 8.6], [0.32, 5.8, 10.2], [0.48, 5.2, 8.8], [0.62, 4.4, 5.6], [0.82, 3.7, 3.9], [1.02, 3.6, 4]];
const UPPER = [[-0.26, 4, 4], [-0.14, 8.4, 8.2], [0.06, 10.4, 9.8], [0.24, 9.4, 9.2], [0.4, 7.6, 8.2], [0.56, 8.2, 8], [0.74, 7, 6.6], [0.9, 5, 5], [1.04, 4.2, 4.6]];
const DELT = [[-0.3, 4, 4], [-0.18, 8, 7.8], [0.04, 9.8, 9.4], [0.26, 8, 8], [0.44, 3.6, 3.6]];
const FORE = [[-0.08, 4, 4.2], [0.08, 6.2, 5.6], [0.26, 6.8, 5.8], [0.48, 5.4, 4.8], [0.76, 3.8, 3.6], [1, 3, 3]];
const SHORTS = [[-0.12, 7, 8], [0.06, 12.4, 13.2], [0.26, 13.4, 13], [0.43, 13.2, 12.4], [0.48, 12.6, 11.8]];
const TRUNK = [[0.6, 11, 10.4], [0.8, 12.6, 12], [0.93, 9.6, 11.4], [1.02, 6.4, 8.6], [1.1, 4.8, 5.8]];
const TEE = [[0.13, 9.2, 10.4], [0.18, 9.4, 10], [0.36, 9, 9], [0.56, 11.2, 10.6], [0.76, 14, 12.4], [0.88, 12.4, 12.4], [0.95, 9.2, 11], [0.98, 7.8, 9.8]];
const NECK = [[-0.3, 5.6, 7], [0.1, 5.4, 7], [0.6, 4.8, 5.8], [1.3, 4.8, 5]];
const HIPS = [[-0.16, 6, 8], [-0.04, 10, 12.4], [0.12, 10.6, 11.8], [0.22, 10.2, 10.8], [0.25, 9.6, 10]];

// Convierte un perfil en silueta. Con shade solo cubre la parte de atrás, en sombra.
function shape(a, b, prof, side = 1, shade = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  const n = [(dy / d) * side, (-dx / d) * side];
  const put = (t, w) => [a[0] + dx * t + n[0] * w, a[1] + dy * t + n[1] * w];
  return smooth([...prof.map(([t, f, k]) => put(t, shade ? -k * shade : f)), ...prof.map(([t, , k]) => put(t, -k)).reverse()]);
}
// Una pieza = color base + sombra propia, que es lo que le da volumen.
const piece = (cls, a, b, prof, side) => `<path class="${cls}" d="${shape(a, b, prof, side)}"/>${[0.05, 0.42, 0.7].map((v) => `<path class="sh" d="${shape(a, b, prof, side, v)}"/>`).join('')}`;
const edge = (...list) => `<path class="edge" d="${list.join('')}"/>`;
// Coordenadas locales: x hacia delante, y hacia arriba.
const frame = (o, ang, k = 1) => (x, y) => [o[0] + (Math.cos(ang) * x + Math.sin(ang) * y) * k, o[1] + (Math.sin(ang) * x - Math.cos(ang) * y) * k];
const line = (cls, q) => `<path class="${cls}" d="M${q.map((v) => `${f1(v[0])},${f1(v[1])}`).join('L')}"/>`;

// Puntos sobre un hueso (t a lo largo, w hacia delante) para marcar músculos y brillos.
const along = (a, b, side = 1) => { const x = b[0] - a[0], y = b[1] - a[1], d = Math.hypot(x, y) || 1; return (t, w) => [a[0] + x * t + (y / d) * w * side, a[1] + y * t - (x / d) * w * side]; };
// Trazo curvo: una sombra ancha y suave con una línea fina encima.
const curve = (cls, [a, b, c, d]) => `<path class="${cls}" d="M${f1(a[0])},${f1(a[1])}C${f1(b[0])},${f1(b[1])} ${f1(c[0])},${f1(c[1])} ${f1(d[0])},${f1(d[1])}"/>`;
const cut = (...q) => curve('cut-s', q) + curve('cut', q);
const glow = (...q) => curve('glow', q);

function leg([hip, knee, foot, toe], cls) {
  const F = frame(foot, Math.atan2(toe[1] - foot[1], toe[0] - foot[0]) - Math.atan2(3, 12));
  const shoe = smooth([[-3.8, 3.6], [-5.6, 0], [-6.6, -4], [-6.2, -7.4], [0, -7.8], [8, -7.8], [14.6, -7.6], [15.8, -5.4], [13, -2.6], [8, -0.4], [4.6, 2.6], [3.6, 3.8]].map((q) => F(...q)));
  const sole = smooth([[-6.7, -5.8], [-6.5, -8], [4, -8], [14.8, -8], [16, -6], [8, -6.2], [2, -5.8]].map((q) => F(...q)));
  const T = along(hip, knee), S = along(knee, foot);
  return `<g class="${cls}">${edge(shape(knee, foot, SHIN), shape(hip, knee, THIGH), shape(hip, knee, SHORTS))}${piece('skin', knee, foot, SHIN)}${cut(S(0.14, -1.6), S(0.3, -3), S(0.44, -3.4), S(0.54, -6.4))}${glow(S(0.18, -6), S(0.26, -7.4), S(0.34, -7.4), S(0.42, -6.2))}${glow(S(0.2, 3.4), S(0.4, 3.2), S(0.5, 2.6), S(0.64, 2.2))}${piece('skin', hip, knee, THIGH)}
    ${cut(T(0.46, -4), T(0.62, -3), T(0.78, -2.8), T(0.92, -3.2))}${cut(T(0.66, 2), T(0.78, 1), T(0.88, 1.6), T(0.92, 4.4))}${glow(T(0.5, 7.6), T(0.6, 7.8), T(0.7, 7), T(0.8, 5.6))}
    <path class="sock" d="${smooth([[-4.4, 5.8], [4.2, 5.8], [4.4, 1], [-5, 1]].map((q) => F(...q)))}"/><path class="shoe" d="${shoe}"/><path class="sole" d="${sole}"/>
    ${line('lace', [F(4.2, 1.6), F(6.6, 2.4)])}${line('lace', [F(6.2, 0), F(8.6, 1)])}
    ${edge(shape(hip, knee, SHORTS))}${piece('shorts', hip, knee, SHORTS)}</g>`;
}

function arm([sh, elbow, hand], cls) {
  const ang = Math.atan2(hand[1] - elbow[1], hand[0] - elbow[0]);
  const H = frame(hand, ang), fist = smooth([[-4, 2.8], [0, 3.8], [4, 3.4], [5.4, 0.4], [4.4, -3.2], [0, -3.8], [-4, -2.8]].map((q) => H(...q)));
  const U = along(sh, elbow), L = along(elbow, hand);
  return `<g class="${cls}">${edge(shape(elbow, hand, FORE), shape(sh, elbow, UPPER), fist)}${piece('skin', elbow, hand, FORE)}${cut(L(0.06, 1.4), L(0.24, 1.8), L(0.42, 1), L(0.62, -0.4))}${glow(L(0.14, 4), L(0.24, 4.6), L(0.36, 4), L(0.48, 3))}${piece('skin', sh, elbow, UPPER)}
    ${cut(U(0.1, 8.6), U(0.3, 5.6), U(0.4, 2.6), U(0.45, 0.4))}${cut(U(0.16, -8), U(0.32, -5), U(0.42, -2), U(0.45, 0.4))}${cut(U(0.45, 0.4), U(0.6, -0.8), U(0.76, -0.8), U(0.9, 0))}
    ${glow(U(-0.06, 3.6), U(0.04, 5.6), U(0.14, 5.4), U(0.24, 3.8))}${glow(U(0.5, 4.6), U(0.58, 5.2), U(0.66, 4.8), U(0.74, 3.6))}
    <path class="skin" d="${fist}"/>${[-0.6, 1.4, 3.3].map((x) => line('crease', [H(x, 0.4), H(x + 0.3, 3)])).join('')}</g>`;
}

const FACE = [[1, 10], [6.4, 8.8], [8.8, 5], [8.9, 2.6], [8.6, 1.2], [10.2, -1], [11.5, -2.7], [9.6, -3.7], [9.3, -4.4], [10, -5.4], [9.2, -6.1], [9.7, -7], [8.5, -8.1], [8.8, -9.8], [6.8, -11.3], [2.6, -10], [-2, -7], [-4.6, -3], [-5, 4]];
const HAIR = [[7.7, 7.6], [5.6, 11], [0, 12.7], [-6, 11.4], [-10.2, 7], [-11, 1], [-9, -4.4], [-5.8, -6.6], [-4.4, -4], [-4.6, 0], [-2.6, 1.6], [-1, 0.4], [0, 2.4], [1.6, 5.4], [4.6, 6.6]];

// Con el brazo por detrás del cuerpo, el hombro se dibuja aparte sobre la camiseta.
function shoulder([sh, elbow]) {
  const U = along(sh, elbow);
  return piece('skin', sh, elbow, DELT) + cut(U(-0.24, -5), U(0, -11), U(0.24, -9.4), U(0.42, -2)) + glow(U(-0.1, 2.6), U(0, 4.4), U(0.1, 4.2), U(0.2, 2.8));
}

function body(o, cap) {
  const F = frame(o.head, o.n, 0.95), nape = F(-2.4, -6), tie = F(-10.4, 5);
  // La coleta cae por su peso, sea cual sea la postura.
  const tip = [tie[0] - 5 * Math.cos(o.n) - 1, Math.min(tie[1] + 17, 178)], mid = [(tie[0] + tip[0]) / 2 - 3.6, (tie[1] + tip[1]) / 2];
  const T = (t, w) => { const d = [o.s[0] - o.p[0], o.s[1] - o.p[1]]; return [o.p[0] + d[0] * t - (d[1] / 48) * w, o.p[1] + d[1] * t + (d[0] / 48) * w]; };
  return `<path class="hair" d="${smooth([[tie[0] + 1, tie[1] - 3], [mid[0] - 3.4, mid[1] - 2], [tip[0] - 1, tip[1] - 1], tip, [mid[0] + 3, mid[1] + 2], [tie[0] + 2.4, tie[1] + 2.4]])}"/>
    ${edge(shape(o.s, nape, NECK, -1), shape(o.p, o.s, TRUNK, -1), shape(o.p, o.s, TEE, -1), smooth(FACE.map((q) => F(...q))))}${piece('skin', o.s, nape, NECK, -1)}
    ${piece('skin', o.p, o.s, TRUNK, -1)}${cut(F(-3, -8), F(-2, -11), F(0, -14), F(3, -16))}
    ${piece('shorts', o.p, o.s, HIPS, -1)}${piece('tee', o.p, o.s, TEE, -1)}${cap ? shoulder(o.arms[0]) : ''}
    ${line('fold', [T(0.24, 7), T(0.3, 1), T(0.28, -4)])}${line('fold', [T(0.42, 8), T(0.45, 3)])}${line('fold', [T(0.74, -3), T(0.62, -7)])}
    <path class="skin" d="${smooth(FACE.map((q) => F(...q)))}"/><path class="sh" d="${smooth([[2.6, -10], [6, -10.8], [4, -8], [0, -4.6], [-3.4, -1], [-4.8, -3], [-2, -7]].map((q) => F(...q)))}"/>
    <path class="blush" d="${dot(F(5.4, -3.4), 2)}"/>
    <path class="hair" d="${smooth(HAIR.map((q) => F(...q)))}"/>${line('shine-h', [F(-6.6, 8.2), F(-2, 10.2), F(2.6, 9.8)])}
    <path class="skin" d="${smooth([[-2.8, 1.2], [-1, 0.6], [-1.2, -2], [-2.6, -3.4], [-3.6, -1]].map((q) => F(...q)))}"/>${line('crease', [F(-2.6, 0), F(-1.9, -1.6)])}
    ${line('brow', [F(4.8, 3.3), F(6.6, 4.2), F(8.2, 3.9)])}<path class="eye-w" d="${smooth([[5.6, 1.1], [7, 1.9], [8, 1], [7, 0.4]].map((q) => F(...q)))}"/><path class="eye" d="${dot(F(7.2, 1.1), 0.75)}"/>${line('lash', [F(5.4, 1.4), F(7, 2.1), F(8.1, 1.3)])}
    ${line('lip', [F(7, -5.2), F(7.9, -5.8), F(9.2, -5.9)])}<path class="band" d="${dot(tie, 2)}"/>`;
}

let kilos = '';
export const setWeight = (kg) => { kilos = String(kg); };

function kettlebell(o) {
  if (!o.bell) return '';
  const [h, off] = o.bell;
  const c = [h[0] + off[0], h[1] + off[1]];
  const ang = (Math.atan2(off[1], off[0]) * 180) / Math.PI - 90;
  const loop = 'M-6.8,-6 C-11.5,-20 11.5,-20 6.8,-6';
  return `<g transform="translate(${f1(c[0])} ${f1(c[1])}) rotate(${f1(ang)})"><path class="loop-edge" d="${loop}"/><path class="loop" d="${loop}"/><path class="loop-l" d="M-6.6,-12 C-4,-16.6 4,-16.6 6.6,-12"/>
    <path class="bell" d="M-7,11.4 A13,13 0 1 1 7,11.4 Q0,12.6 -7,11.4z"/><path class="sh deep" d="M7,11.4 A13,13 0 0 0 7.4,-10 A15,15 0 0 1 -7,11.4 Q0,12.6 7,11.4z"/><path class="shine" d="M-9.4,-2.5 A10,10 0 0 1 -4,-8.4"/>
    <text class="kg" transform="rotate(${f1(-ang)})" y="4.4">${kilos}</text></g>`;
}

function markup(ex, k, ghost) {
  const o = solve(ex.a, ex.b, k);
  const xs = ex.floor ? [100, 84] : [mix(o.legs[0][2][0], o.legs[1][2][0], 0.5) + 5, 34];
  const ground = ghost ? '' : `<line class="floor" x1="8" y1="184" x2="192" y2="184"/>${ex.floor ? '<rect class="mat" x="8" y="180" width="172" height="6" rx="3"/>' : `<ellipse class="shade" cx="${f1(xs[0])}" cy="184" rx="${xs[1]}" ry="3.4"/>`}`;
  return `${ground}${leg(o.legs[1], 'far')}${arm(o.arms[1], 'far')}${ex.behind ? kettlebell(o) + arm(o.arms[0], 'near') : ''}${edge(shape(o.p, o.s, HIPS, -1))}${leg(o.legs[0], 'near')}${body(o, ex.behind)}${ex.behind ? '' : kettlebell(o) + arm(o.arms[0], 'near')}`;
}

// Con ghost, la postura inicial queda en tenue detrás y se entiende el recorrido.
export const still = (ex, k = 1, ghost = false) => `<svg class="fig" viewBox="0 -12 200 202" aria-hidden="true">${ghost ? `<g class="ghost">${markup(ex, 0, true)}</g>` : ''}${markup(ex, k)}</svg>`;

// Anima dentro de un elemento. Devuelve una función para detenerla.
// Los trazos se crean una vez y luego solo cambian sus coordenadas: gasta menos que rehacer el dibujo.
const MOVES = / (d|transform|cx)="([^"]*)"/g;
export function animate(el, ex, period = 3000) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.innerHTML = still(ex, calm ? 1 : 0, calm);
  if (calm) return () => {};
  const slots = [...el.firstElementChild.querySelectorAll('*')].flatMap((n) => [...n.attributes].filter((a) => ['d', 'transform', 'cx'].includes(a.name)));
  const t0 = performance.now();
  let id;
  const loop = (now) => {
    let i = 0;
    for (const m of markup(ex, (1 - Math.cos(((now - t0) / period) * 2 * Math.PI)) / 2).matchAll(MOVES)) {
      const a = slots[i++];
      if (a.value !== m[2]) a.value = m[2];
    }
    id = requestAnimationFrame(loop);
  };
  id = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(id);
}

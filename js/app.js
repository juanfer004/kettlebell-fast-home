import { EXERCISES, WEIGHTS, ZONES, AVOID, PLAN, FORMATS, byId } from './data.js';
import { buildRoutine, buildCustom, available, alternatives, swap, weekStart, weekStreak, dayKey } from './routine.js';
import { still, animate, setWeight } from './figure.js';
import { play } from './player.js';
import { reminder } from './calendar.js';

const DEFAULTS = { level: 1, space: 1, lowCeiling: false, weight: 12, minutes: 10, zone: 'todo', goal: 3, sound: true, voice: true, vibration: true, restAdjust: 0, avoid: [], format: 'intervalos', plan: null, ready: false };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
let settings = { ...DEFAULTS, ...load('um.settings', {}) };
let sessions = load('um.sessions', []);
let mine = load('um.mine', []), draft = null;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// Android ofrece instalar con un botón; en iPhone hay que hacerlo desde el menú de compartir.
let installer = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e; const b = document.getElementById('install'); if (b) b.hidden = false; });
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const share = async (btn) => {
  const url = new URL('./', location.href).href;
  if (navigator.share) { try { await navigator.share({ title: 'Kettlebell Fast Home', text: 'Rutinas cortas de kettlebell para hacer en casa, gratis.', url }); } catch { /* cancelado */ } return; }
  try { await navigator.clipboard.writeText(url); btn.textContent = 'Enlace copiado'; } catch { prompt('Copia este enlace:', url); }
};
let swaps = [], shuffle = 0, stopDemo = () => {}, finished = null;
const view = document.getElementById('view'), tabs = document.getElementById('tabs');

function set(key, value) {
  settings[key] = value; save('um.settings', settings);
  setWeight(settings.weight);
  document.documentElement.style.setProperty('--accent', WEIGHTS[settings.weight].c);
}
const radios = (name, legend, list, cls = '') => `<fieldset><legend>${legend}</legend><div class="opts ${cls}">${list.map(([v, t, sub]) =>
  `<label><input type="radio" name="${name}" value="${v}" ${String(settings[name]) === String(v) ? 'checked' : ''}><span>${t}${sub ? `<small>${sub}</small>` : ''}</span></label>`).join('')}</div></fieldset>`;
const check = (name, text) => `<label class="switch"><span>${text}</span><input type="checkbox" name="${name}" ${settings[name] ? 'checked' : ''}></label>`;
const avoidField = () => `<fieldset><legend>Prefiero evitar</legend><p class="muted">Quitaremos esos ejercicios de tus rutinas.</p>${Object.entries(AVOID).map(([k, t]) => `<label class="switch"><span>${t}</span><input type="checkbox" name="avoid" value="${k}" ${settings.avoid.includes(k) ? 'checked' : ''}></label>`).join('')}</fieldset>`;
const NUMERIC = ['level', 'space', 'weight', 'minutes', 'goal'];

const levelOpts = [[1, 'Estoy empezando', '30 s de trabajo, 20 s de descanso'], [2, 'Ya conozco los ejercicios', '40 s de trabajo, 15 s de descanso']];
const BRAND = '<p class="brand"><img src="icons/logo.svg" alt="" width="36" height="36">Kettlebell Fast Home</p>';
const spaceOpts = [[1, 'Un metro', 'De pie, casi sin moverme'], [2, 'Dos metros', 'Puedo tumbarme o dar un paso']];
const weightField = () => radios('weight', 'Tu kettlebell', Object.keys(WEIGHTS).map((k) => [k, `${k} kg`]), 'wrap');

const today = () => {
  const d = new Date();
  const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() + shuffle * 7919;
  return swaps.reduce((r, [a, b]) => swap(r, a, b), buildRoutine({ ...settings, seed }));
};

const detail = (r) => (r.format === 'minuto' ? 'Un ejercicio por minuto: haz las repeticiones y descansa lo que quede' : `${r.work} s de trabajo y ${r.rest} s de descanso`);
const listOf = (r, change = false) => `<ol>${r.circuit.map((e) => `<li>${still(e)}<span class="what"><a href="#ejercicios/${e.id}">${e.short}</a>${r.format === 'minuto' ? `<small>${e.reps}</small>` : ''}</span>${change && alternatives(r, e.id, settings).length ? `<button class="swap" data-swap="${e.id}" aria-label="Cambiar ${e.short}">Cambiar</button>` : ''}</li>`).join('')}</ol>`;
const start = (r, meta = {}) => play(r, settings, (done, mins) => { if (done) finish(r, mins, meta); else render(); });
const planStep = (n) => { const [minutes, zone, format] = PLAN[Math.floor(n / 3)][n % 3]; return { minutes, zone, format }; };
const planRoutine = (n) => buildRoutine({ ...settings, ...planStep(n), seed: 500 + (n % 3) + (n >= 6 ? 3 : 0) });
const mmss = (s) => `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;

const pages = {
  hoy() {
    const r = today();
    const adj = settings.restAdjust > 0 ? ` Descansos ${settings.restAdjust} s más largos, por tu última valoración.` : settings.restAdjust < 0 ? ` Descansos ${-settings.restAdjust} s más cortos, por tu última valoración.` : '';
    view.innerHTML = `${BRAND}<h1>¿Cuántos minutos tienes?</h1>
      ${radios('minutes', '<span class="sr">Minutos</span>', [[5, 5], [10, 10], [15, 15], [20, 20]], 'minutes')}
      ${settings.plan && settings.plan.done < 12 ? `<a class="planlink" href="#rutinas/plan">Tu plan: semana ${Math.floor(settings.plan.done / 3) + 1}, sesión ${(settings.plan.done % 3) + 1}</a>` : ''}
      <section class="plan"><h2>${r.rounds === 1 ? 'Una vuelta' : `${r.rounds} vueltas`} de ${r.circuit.length} ejercicios</h2>
      <p>${detail(r)}, con ${settings.weight} kg. Incluye calentamiento.${r.format === 'minuto' ? '' : adj}</p>${r.fellBack ? '<p><strong>Con lo que evitas quedan pocos ejercicios de esa zona, así que hoy toca todo el cuerpo.</strong></p>' : ''}
      <button class="btn main" id="start">Empezar ${r.minutes} minutos</button>
      ${listOf(r, true)}
      <button class="again" id="again">Otra rutina</button></section>
      ${radios('zone', 'Qué quieres trabajar', Object.entries(ZONES))}${radios('format', 'Formato', Object.entries(FORMATS))}`;
    view.querySelector('#start').onclick = () => start(r);
    view.querySelectorAll('[data-swap]').forEach((b, i) => { b.onclick = () => {
      const from = b.dataset.swap, opts = alternatives(r, from, settings), seen = new Set(swaps.flat());
      let next = opts.find((e) => !seen.has(e.id));
      if (!next) { swaps = swaps.filter(([a, c]) => a !== from && c !== from); next = opts[0]; }
      swaps.push([from, next.id]); render(); view.querySelectorAll('.plan li')[i]?.querySelector('button, a')?.focus({ preventScroll: true });
    }; });
    view.querySelector('#again').onclick = () => { shuffle++; swaps = []; render(); view.querySelector('#again').focus(); };
  },
  rutinas(id) {
    if (id === 'plan') return planPage();
    if (id === 'crear') return builder();
    const own = id && mine.find((m) => m.id === id);
    if (own) {
      const r = buildCustom(own, settings.avoid);
      const clash = r.circuit.filter((e) => e.loads.some((l) => settings.avoid.includes(l)));
      view.innerHTML = `<a class="back" href="#rutinas">Volver a rutinas</a><section class="plan"><h1>${esc(own.name)}</h1><p>${own.rounds} × ${r.circuit.length} ejercicios, ${mmss(r.total)}. ${detail(r)}.</p>
        ${clash.length ? `<p><strong>Incluye algo que prefieres evitar: ${clash.map((e) => e.short.toLowerCase()).join(', ')}.</strong></p>` : ''}
        <button class="btn main" id="start">Empezar</button>${listOf(r)}</section>
        <div class="row" style="margin-top:20px"><button class="btn" id="edit">Editar</button><button class="btn danger" id="del">Borrar</button></div>`;
      view.querySelector('#start').onclick = () => start(r, { label: own.name });
      view.querySelector('#edit').onclick = () => { draft = structuredClone(own); location.hash = '#rutinas/crear'; };
      view.querySelector('#del').onclick = () => { if (confirm(`¿Borrar «${own.name}»?`)) { mine = mine.filter((m) => m !== own); save('um.mine', mine); location.hash = '#rutinas'; } };
      return;
    }
    const p = settings.plan;
    view.innerHTML = `<h1>Rutinas</h1><section class="plan"><h2>Plan de 4 semanas</h2><p>3 sesiones por semana, de 8 a 15 minutos. Se adapta a tu espacio y a lo que evitas.</p>
      <a class="btn main link" href="#rutinas/plan">${p ? (p.done >= 12 ? 'Plan completado' : `Seguir: sesión ${p.done + 1} de 12`) : 'Ver el plan'}</a></section>
      <h2>Mis rutinas</h2>${mine.length ? `<ul class="log">${mine.map((m) => `<li><a href="#rutinas/${m.id}">${esc(m.name)}</a><span class="muted">${mmss(buildCustom(m).total)}</span></li>`).join('')}</ul>` : '<p>Elige tus ejercicios, el orden y los tiempos, y guárdala para repetirla.</p>'}
      <a class="btn link" href="#rutinas/crear" id="new">Crear una rutina</a>`;
    view.querySelector('#new').onclick = () => { draft = null; };
  },
  ejercicios(id) {
    const e = id && byId(id);
    if (e) {
      view.innerHTML = `<a class="back" href="#ejercicios">Volver a ejercicios</a><h1>${e.name}</h1><div class="demo" id="demo"></div>
        <div class="poses"><figure>${still(e, 0)}<figcaption>Inicio</figcaption></figure><figure>${still(e, 1)}<figcaption>Final</figcaption></figure></div>
        <ol class="steps">${e.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
        <p class="note"><strong>Error común:</strong> ${e.mistake}</p>
        <p class="muted">${[`Espacio: ${e.space === 1 ? 'un metro' : 'dos metros'}`, e.sides && 'se hace por los dos lados', e.floor && 'tumbado, mejor con esterilla', e.overhead && 'necesita techo alto', e.level === 2 && 'mejor con algo de experiencia'].filter(Boolean).join(', ')}.</p>`;
      stopDemo = animate(view.querySelector('#demo'), e);
      return;
    }
    const fit = new Set(available(settings).map((x) => x.id));
    const card = (x) => `<li><a href="#ejercicios/${x.id}">${still(x, 1, true)}<strong>${x.short}</strong><small>${ZONES[x.zone]}</small></a></li>`;
    const yes = EXERCISES.filter((x) => fit.has(x.id)), no = EXERCISES.filter((x) => !fit.has(x.id));
    view.innerHTML = `<h1>Ejercicios</h1><p class="muted">Estos ${yes.length} encajan con tus ajustes.</p><ul class="grid">${yes.map(card).join('')}</ul>
      ${no.length ? `<h2>Fuera de tus rutinas por ahora</h2><p class="muted">Necesitan más espacio, techo alto o experiencia, o son de los que prefieres evitar. Puedes cambiarlo en <a href="#ajustes">Ajustes</a>.</p><ul class="grid">${no.map(card).join('')}</ul>` : ''}`;
  },
  progreso() {
    const now = new Date(), start = weekStart(now), days = new Set(sessions.map((s) => dayKey(new Date(s.date))));
    const week = ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((l, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), k = dayKey(d), done = days.has(k);
      return `<div class="${done ? 'done' : ''} ${k === dayKey(now) ? 'today' : ''}">${l}<i>${d.getDate()}</i>${done ? '<span class="sr">entrenado</span>' : ''}</div>`;
    });
    const n = week.filter((w) => w.includes('class="done')).length, streak = weekStreak(sessions, settings.goal);
    const total = sessions.reduce((a, s) => a + s.minutes, 0);
    const fmt = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
    const effort = { suave: 'Suave', bien: 'En su punto', duro: 'Muy duro' };
    view.innerHTML = `<h1>${n >= settings.goal ? 'Objetivo de la semana cumplido' : `${n} de ${settings.goal} días esta semana`}</h1><div class="week">${week.join('')}</div>
      <dl class="nums"><div><dt>${streak === 1 ? 'semana cumplida' : 'semanas seguidas'}</dt><dd>${streak}</dd></div><div><dt>entrenos</dt><dd>${sessions.length}</dd></div><div><dt>minutos en total</dt><dd>${total}</dd></div></dl>
      <h2>Historial</h2>${sessions.length ? `<ul class="log">${[...sessions].reverse().map((s) => `<li><span>${fmt.format(new Date(s.date))}<br><span class="muted">${esc(s.label || ZONES[s.zone])}</span></span><span>${s.minutes} min, ${s.weight} kg<br><span class="muted">${effort[s.effort] || 'Sin valorar'}</span></span></li>`).join('')}</ul>`
        : '<p>Aún no hay entrenos. El primero puede ser de 5 minutos.</p><p><a href="#hoy">Ver la rutina de hoy</a></p>'}`;
  },
  ajustes() {
    view.innerHTML = `<h1>Ajustes</h1>${weightField()}${radios('space', 'Espacio libre', spaceOpts, 'list')}
      ${check('lowCeiling', 'Tengo el techo bajo')}${avoidField()}${radios('level', 'Experiencia', levelOpts, 'list')}
      ${radios('goal', 'Días por semana', [[2, 2], [3, 3], [4, 4], [5, 5]])}
      <h2>Avisos durante el entreno</h2>${check('sound', 'Pitidos')}${check('voice', 'Voz')}${check('vibration', 'Vibración')}
      <h2>Recordatorio</h2><p>Crea un aviso semanal en el calendario de tu móvil. Para quitarlo, bórralo desde el calendario.</p>
      <fieldset><legend>Días</legend><div class="opts days">${[[1, 'L', 'Lunes'], [2, 'M', 'Martes'], [3, 'X', 'Miércoles'], [4, 'J', 'Jueves'], [5, 'V', 'Viernes'], [6, 'S', 'Sábado'], [0, 'D', 'Domingo']].map(([v, l, n]) => `<label><input type="checkbox" name="r-day" value="${v}" aria-label="${n}" ${[1, 3, 5].includes(v) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
      <label class="field"><span>Hora</span><input type="time" id="r-time" value="19:00" required></label>
      <p class="err" id="r-err" role="alert"></p><button class="btn" id="r-go" style="margin-top:16px">Añadir a mi calendario</button>
      <h2>En tu móvil</h2>${installed() ? '' : `<p>Ponla en la pantalla de inicio para abrirla como una app. En iPhone: Compartir y «Añadir a pantalla de inicio». En Android: menú del navegador e «Instalar».</p>`}
      <div class="row"><button class="btn" id="install" ${installer ? '' : 'hidden'}>Instalar</button><button class="btn" id="share">Compartir la app</button></div>
      <h2>Tus datos</h2><p>Se guardan solo en este dispositivo. Si borras los datos del navegador, se pierden: guarda una copia de vez en cuando.</p>
      <div class="row"><button class="btn" id="export">Guardar una copia</button><button class="btn" id="import">Recuperar una copia</button><input type="file" id="file" accept=".json,application/json" hidden>
      <button class="btn danger" id="wipe">Borrar mi historial</button></div>
      <h2>Entrena con cuidado</h2><p>${SAFETY}</p><p><a href="proyecto.html">Cómo se hizo esta app</a></p>`;
    view.querySelector('#r-go').onclick = () => {
      const days = [...view.querySelectorAll('[name=r-day]:checked')].map((x) => Number(x.value)), time = view.querySelector('#r-time').value;
      const err = !days.length ? 'Elige al menos un día.' : !time ? 'Elige una hora.' : '';
      view.querySelector('#r-err').textContent = err;
      if (!err) download(reminder(days, time), 'text/calendar', 'recordatorio-kettlebell.ics');
    };
    view.querySelector('#install').onclick = async (e) => { const p = installer; installer = null; e.target.hidden = true; await p?.prompt(); };
    view.querySelector('#share').onclick = (e) => share(e.target);
    view.querySelector('#export').onclick = exportData;
    const file = view.querySelector('#file');
    view.querySelector('#import').onclick = () => file.click();
    file.onchange = () => file.files[0]?.text().then(importData);
    view.querySelector('#wipe').onclick = () => {
      if (!sessions.length) { alert('No hay entrenos guardados.'); return; }
      if (confirm(`¿Borrar ${sessions.length} entrenos? No se puede deshacer.`)) { sessions = []; save('um.sessions', sessions); set('restAdjust', 0); location.hash = '#progreso'; }
    };
  },
};
const SAFETY = 'Esta app da información general y no sustituye a un profesional. Consulta antes si tienes una lesión, estás embarazada o tienes un problema de salud. Para si notas dolor, mareo o presión en el pecho.';

function planPage() {
  const done = settings.plan?.done ?? 0, over = done >= 12;
  const r = over ? null : planRoutine(done);
  view.innerHTML = `<a class="back" href="#rutinas">Volver a rutinas</a><h1>Plan de 4 semanas</h1>
    ${over ? '<p>Has completado las 12 sesiones. Si te resultó cómodo, repítelo con más peso o cambia tu experiencia en Ajustes.</p><button class="btn" id="restart">Empezar de nuevo</button>'
      : `<section class="plan"><h2>Semana ${Math.floor(done / 3) + 1}, sesión ${(done % 3) + 1}</h2><p>${r.minutes} minutos, ${ZONES[r.zone].toLowerCase()}. ${detail(r)}.</p><button class="btn main" id="start">Empezar ${r.minutes} minutos</button>${listOf(r)}</section>`}
    ${PLAN.map((w, i) => `<h2>Semana ${i + 1}</h2><ul class="log">${w.map(([m, z, f], d) => { const n = i * 3 + d; return `<li><span>${m} min, ${ZONES[z].toLowerCase()}<br><span class="muted">${FORMATS[f]}</span></span><span>${n < done ? 'Hecha' : n === done ? 'Ahora' : ''}</span></li>`; }).join('')}</ul>`).join('')}
    <p class="muted">Deja al menos un día de descanso entre sesiones. Si te saltas una, sigue donde lo dejaste.</p>`;
  if (over) view.querySelector('#restart').onclick = () => { set('plan', null); render(); };
  else view.querySelector('#start').onclick = () => start(r, { label: `Plan, sesión ${done + 1}`, plan: done });
}

function builder() {
  draft ??= { id: null, name: '', ex: [], rounds: 3, work: 30, rest: 20 };
  const pickOpt = (key, legend, list, unit) => `<fieldset><legend>${legend}</legend><div class="opts">${list.map((v) => `<label><input type="radio" name="d-${key}" value="${v}" ${draft[key] === v ? 'checked' : ''}><span>${v}${unit}</span></label>`).join('')}</div></fieldset>`;
  const fit = new Set(available(settings).map((e) => e.id));
  view.innerHTML = `<a class="back" href="#rutinas">Volver sin guardar</a><h1>${draft.id ? 'Editar rutina' : 'Crear una rutina'}</h1>
    <label class="field"><span>Nombre</span><input type="text" id="d-name" maxlength="40" value="${esc(draft.name)}" autocomplete="off"></label>
    <h2>Tus ejercicios</h2><div id="d-list"></div>
    <label class="field"><span>Añadir ejercicio</span><select id="d-add"><option value="">Elige uno</option>${['Encajan con tus ajustes', 'Fuera de tus ajustes'].map((g, i) => `<optgroup label="${g}">${EXERCISES.filter((e) => fit.has(e.id) === !i).map((e) => `<option value="${e.id}">${e.short}</option>`).join('')}</optgroup>`).join('')}</select></label>
    ${pickOpt('rounds', 'Vueltas', [1, 2, 3, 4, 5], '')}${pickOpt('work', 'Trabajo', [20, 30, 40, 50], ' s')}${pickOpt('rest', 'Descanso', [10, 15, 20, 30], ' s')}
    <p id="d-total" aria-live="polite"></p><p id="d-err" class="err" role="alert"></p><button class="btn main" id="d-save">Guardar rutina</button>`;
  const $ = (s) => view.querySelector(s);
  const paint = () => {
    $('#d-list').innerHTML = draft.ex.length ? `<ol class="chosen">${draft.ex.map((id, i) => { const n = byId(id).short; return `<li><span>${n}</span><button data-up="${i}" aria-label="Subir ${n}" ${i ? '' : 'disabled'}>Subir</button><button data-rm="${i}" aria-label="Quitar ${n}">Quitar</button></li>`; }).join('')}</ol>` : '<p class="muted">Todavía no has añadido ninguno.</p>';
    $('#d-total').textContent = draft.ex.length ? `Duración: ${mmss(buildCustom(draft).total)}, con calentamiento.` : '';
  };
  paint();
  $('#d-name').oninput = (e) => { draft.name = e.target.value; };
  $('#d-add').onchange = (e) => { if (e.target.value && draft.ex.length < 12) draft.ex.push(e.target.value); $('#d-err').textContent = draft.ex.length >= 12 ? 'Has llegado al máximo de 12 ejercicios.' : ''; e.target.value = ''; paint(); };
  $('#d-list').onclick = (e) => {
    const { up, rm } = e.target.dataset;
    if (up) draft.ex.splice(up - 1, 0, draft.ex.splice(up, 1)[0]);
    if (rm) draft.ex.splice(rm, 1);
    if (up || rm) { paint(); ($('#d-list button:not(:disabled)') || $('#d-add')).focus(); }
  };
  ['rounds', 'work', 'rest'].forEach((k) => view.querySelectorAll(`[name=d-${k}]`).forEach((r) => { r.onchange = () => { draft[k] = Number(r.value); paint(); }; }));
  $('#d-save').onclick = () => {
    if (!draft.ex.length) { $('#d-err').textContent = 'Añade al menos un ejercicio para guardar.'; $('#d-add').focus(); return; }
    const item = { ...draft, name: draft.name.trim() || 'Mi rutina', id: draft.id || `r${Date.now().toString(36)}` };
    mine = draft.id ? mine.map((m) => (m.id === item.id ? item : m)) : [...mine, item];
    if (!save('um.mine', mine)) { $('#d-err').textContent = 'No se ha podido guardar: el navegador no permite almacenar datos.'; return; }
    draft = null; location.hash = `#rutinas/${item.id}`;
  };
}

function download(text, type, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
const exportData = () => download(JSON.stringify({ app: 'kettlebell-fast-home', version: 1, sessions, mine }, null, 1), 'application/json', `kettlebell-fast-home-${dayKey(new Date())}.json`);
// Solo entra lo que tiene la forma esperada; se suma a lo que ya hay sin duplicar.
export function cleanBackup(text) {
  const d = JSON.parse(text);
  if (d?.app !== 'kettlebell-fast-home' || !Array.isArray(d.sessions) || !Array.isArray(d.mine)) throw new Error('formato');
  const num = (v, lo, hi) => Number.isFinite(v) && v >= lo && v <= hi;
  return {
    sessions: d.sessions.filter((s) => s && !Number.isNaN(Date.parse(s.date)) && num(s.minutes, 1, 180) && num(s.weight, 1, 100) && Object.hasOwn(ZONES, s.zone))
      .map((s) => ({ date: new Date(s.date).toISOString(), minutes: s.minutes, weight: s.weight, zone: s.zone, effort: ['suave', 'bien', 'duro'].includes(s.effort) ? s.effort : null, ...(s.label && { label: String(s.label).slice(0, 60) }) })),
    mine: d.mine.filter((m) => m && /^r[a-z0-9]+$/.test(m.id) && Array.isArray(m.ex) && m.ex.length && m.ex.length <= 12 && m.ex.every((id) => typeof id === 'string' && byId(id)) && num(m.rounds, 1, 5) && num(m.work, 10, 60) && num(m.rest, 5, 60))
      .map((m) => ({ id: m.id, name: String(m.name || 'Mi rutina').slice(0, 40), ex: m.ex, rounds: Math.round(m.rounds), work: m.work, rest: m.rest })),
  };
}
function importData(text) {
  let d; try { d = cleanBackup(text); } catch { alert('Ese archivo no es una copia de Kettlebell Fast Home.'); return; }
  const have = new Set(sessions.map((s) => s.date)), ids = new Set(mine.map((m) => m.id));
  const s = d.sessions.filter((x) => !have.has(x.date)), m = d.mine.filter((x) => !ids.has(x.id));
  sessions = [...sessions, ...s].sort((a, b) => a.date.localeCompare(b.date)); mine = [...mine, ...m];
  const ok = save('um.sessions', sessions) && save('um.mine', mine);
  alert(ok ? `Recuperado: ${s.length} entrenos y ${m.length} rutinas nuevas.` : 'No se ha podido guardar la copia en este navegador.');
}

function welcome() {
  tabs.hidden = true;
  view.innerHTML = `${BRAND}<h1>Entrena con una kettlebell y un metro libre</h1><p>Dinos con qué cuentas y tendrás una rutina lista cada día.</p>
    ${weightField()}${radios('space', 'Espacio libre', spaceOpts, 'list')}${check('lowCeiling', 'Tengo el techo bajo')}${avoidField()}${radios('level', 'Experiencia', levelOpts, 'list')}
    <p class="note" style="margin-top:24px">${SAFETY}</p><button class="btn main" id="go">Entendido, ver mi rutina</button>`;
  view.querySelector('#go').onclick = () => { set('ready', true); location.hash = '#hoy'; render(); scrollTo(0, 0); };
}

function finish(r, mins, meta) {
  const session = { date: new Date().toISOString(), minutes: Math.min(r.minutes, Math.max(1, mins)), zone: r.zone, weight: settings.weight, effort: null, ...(meta.label && { label: meta.label }) };
  if (meta.plan !== undefined) set('plan', { done: meta.plan + 1 });
  sessions.push(session); const ok = save('um.sessions', sessions);
  navigator.storage?.persist?.().catch(() => {}); // pide al navegador que no borre el historial por falta de sitio
  finished = () => {
    view.innerHTML = `<h1>Hecho. ${session.minutes} ${session.minutes === 1 ? 'minuto' : 'minutos'} con ${session.weight} kg.</h1>
      ${ok ? '' : '<p class="note">No se ha podido guardar: el navegador no permite almacenar datos.</p>'}
      <h2>¿Cómo ha ido?</h2><p class="muted">Ajustaremos los descansos de la próxima rutina.</p>
      <div class="row"><button class="btn" data-e="suave">Suave</button><button class="btn" data-e="bien">En su punto</button><button class="btn" data-e="duro">Muy duro</button></div>
      <button class="again" data-e="">Ahora no</button>`;
    view.querySelectorAll('[data-e]').forEach((b) => { b.onclick = () => {
      const e = b.dataset.e || null; session.effort = e; save('um.sessions', sessions);
      if (e === 'duro') set('restAdjust', Math.min(10, settings.restAdjust + 5));
      if (e === 'suave') set('restAdjust', Math.max(-5, settings.restAdjust - 5));
      finished = null; location.hash = '#progreso'; render();
    }; });
    view.focus();
  };
  render();
}

function render() {
  stopDemo(); stopDemo = () => {};
  if (!settings.ready) return welcome();
  tabs.hidden = false;
  if (finished) return finished();
  const [page, id] = location.hash.slice(1).split('/');
  const name = Object.hasOwn(pages, page) ? page : 'hoy';
  tabs.querySelectorAll('a').forEach((a) => (a.hash === '#' + name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  pages[name](id);
}

view.addEventListener('change', (e) => {
  const { name, type, value, checked } = e.target;
  if (name === 'avoid') { swaps = []; set('avoid', checked ? [...settings.avoid, value] : settings.avoid.filter((x) => x !== value)); return; }
  if (!(name in DEFAULTS)) return;
  set(name, type === 'checkbox' ? checked : NUMERIC.includes(name) ? Number(value) : value);
  if (['minutes', 'zone', 'space', 'level', 'lowCeiling'].includes(name)) swaps = [];
  if (['minutes', 'zone', 'format'].includes(name)) { render(); view.querySelector(`[name=${name}]:checked`).focus(); }
});
addEventListener('hashchange', () => { finished = null; render(); scrollTo(0, 0); view.focus({ preventScroll: true }); });
set('weight', WEIGHTS[settings.weight] ? settings.weight : 12);
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// Entreno guiado. El tiempo sale del reloj, no de contar ticks, así no se desvía.
import { animate } from './figure.js';

let ctx;
const LABEL = { warm: 'Calentamiento, sin peso', rest: 'Descanso', work: 'Trabajo', cool: 'Vuelta a la calma' };
export const clock = (s) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s));

export function play(routine, settings, onEnd) {
  const el = document.getElementById('player');
  const behind = [document.getElementById('view'), document.getElementById('tabs')];
  const { steps, rounds } = routine;
  let i = 0, left = steps[0].secs * 1000, end = 0, paused = false, timer, stopFig = () => {}, lock, lastSec = -1, switched = false, warned = false, active = 0, mark = 0;

  if (settings.sound) { try { ctx = ctx || new AudioContext(); ctx.resume(); } catch { ctx = null; } }
  const beep = (freq, dur = 0.12) => {
    if (!settings.sound || !ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.3, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  };
  const say = (text) => {
    if (!settings.voice || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'es-ES'; speechSynthesis.speak(u);
  };
  const buzz = (p) => { if (settings.vibration && navigator.vibrate) navigator.vibrate(p); };
  const wake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* sin permiso */ } };

  el.innerHTML = `<div class="p-top"><span id="p-round"></span><button id="p-exit">Salir</button></div>
    <div class="p-bar"><i id="p-prog"></i></div><div class="p-fig" id="p-fig"></div>
    <div class="p-body"><p class="p-phase" id="p-phase"></p><div class="p-time" id="p-time" role="timer"></div>
    <h2 id="p-name"></h2><p class="p-tip" id="p-tip"></p></div>
    <div class="p-ctl"><button class="btn" id="p-prev">Atrás</button><button class="btn solid" id="p-pause">Pausa</button><button class="btn" id="p-next">Saltar</button></div>
    <div class="sr" aria-live="assertive" id="p-live"></div>`;
  const $ = (id) => el.querySelector('#' + id);
  el.hidden = false; behind.forEach((b) => { b.inert = true; });
  document.body.style.overflow = 'hidden';

  function enter(n) {
    i = n; const s = steps[i];
    left = s.secs * 1000; end = performance.now() + left; lastSec = -1; switched = false; warned = false;
    el.className = s.type;
    const shown = settings.level === 1 && s.ex.steps ? s.ex.steps[1] : s.ex.tip || s.ex.steps?.[1] || '';
    $('p-phase').textContent = s.reps ? 'Al acabar, descansa lo que quede' : s.lap ? 'Pausa entre vueltas' : LABEL[s.type];
    $('p-name').textContent = (s.type === 'rest' ? 'Ahora: ' : '') + s.ex.short;
    $('p-tip').textContent = s.type === 'rest' ? s.ex.steps[0] : s.reps ? s.reps : s.ex.sides ? `${shown} Cambia de lado a la mitad.` : shown;
    const r = s.round || steps.slice(i).find((x) => x.round)?.round || rounds;
    $('p-round').textContent = `Vuelta ${r} de ${rounds}`;
    stopFig(); stopFig = animate($('p-fig'), s.ex); if (paused) stopFig();
    const line = s.type === 'rest' ? `Descansa. Después, ${s.ex.short}` : s.reps ? `${s.ex.short}. ${s.reps}` : s.type === 'work' ? 'Empieza' : s.ex.short;
    $('p-live').textContent = line; say(line);
    if (s.type === 'work') { beep(880, 0.35); buzz(200); } else beep(440, 0.25);
    paint();
  }
  function paint() {
    const s = steps[i], sec = Math.max(0, Math.ceil(left / 1000));
    if (sec === lastSec) return;
    if (lastSec > 0 && sec <= 3 && sec > 0) { beep(660); buzz(60); }
    lastSec = sec;
    $('p-time').textContent = clock(sec);
    const done = steps.slice(0, i).reduce((a, x) => a + x.secs, 0) + s.secs - sec;
    $('p-prog').style.transform = `scaleX(${done / routine.total})`;
    if (s.reps && !warned && sec <= 10) {
      warned = true; const nx = steps[i + 1];
      if (nx) { $('p-phase').textContent = `Después: ${nx.ex.short}`; say(`Después, ${nx.ex.short}`); }
    }
    if (s.type === 'work' && !s.reps && s.ex.sides && !switched && sec <= s.secs / 2) {
      switched = true; $('p-phase').textContent = 'Cambia de lado'; $('p-live').textContent = 'Cambia de lado';
      say('Cambia de lado'); beep(990, 0.2); buzz([100, 60, 100]);
    }
  }
  function tick() {
    if (paused) return;
    const now = performance.now();
    active += now - mark; mark = now;
    left = end - now; paint();
    if (left <= 0) { if (i + 1 < steps.length) enter(i + 1); else close(true); }
  }
  function setPaused(v) {
    if (v === paused) return;
    paused = v;
    if (v) { left = Math.max(0, end - performance.now()); window.speechSynthesis?.cancel(); stopFig(); } else { mark = performance.now(); end = mark + left; wake(); stopFig = animate($('p-fig'), steps[i].ex); }
    $('p-pause').textContent = v ? 'Seguir' : 'Pausa';
    $('p-live').textContent = v ? 'En pausa' : 'Seguimos';
  }
  const onHide = () => { if (document.hidden) setPaused(true); };
  const onKey = (e) => {
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPaused(!paused); }
    if (e.key === 'Escape') exit();
  };
  const onBack = () => close(false);
  function exit() { setPaused(true); if (confirm('¿Salir del entreno? No se guardará en tu progreso.')) history.back(); }
  function close(done) {
    clearInterval(timer); stopFig(); lock?.release?.();
    document.removeEventListener('visibilitychange', onHide); removeEventListener('keydown', onKey); removeEventListener('popstate', onBack);
    behind.forEach((b) => { b.inert = false; }); document.body.style.overflow = '';
    el.hidden = true; el.className = ''; el.innerHTML = '';
    if (done) { history.back(); beep(880, 0.5); say('Entreno terminado. Buen trabajo.'); } else window.speechSynthesis?.cancel();
    onEnd(done, Math.round(active / 60000));
  }
  $('p-pause').onclick = () => setPaused(!paused);
  // Tras saltar en pausa, el nuevo paso queda también en pausa y con su tiempo completo.
  $('p-next').onclick = () => { if (i + 1 < steps.length) enter(i + 1); else close(true); };
  $('p-prev').onclick = () => enter(Math.max(0, i - 1));
  $('p-exit').onclick = exit;
  history.pushState({ player: true }, '');
  document.addEventListener('visibilitychange', onHide); addEventListener('keydown', onKey); addEventListener('popstate', onBack);
  mark = performance.now(); wake(); enter(0); $('p-pause').focus();
  timer = setInterval(tick, 100);
}

// Recordatorio semanal como archivo de calendario (.ics), en hora local.
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const p2 = (n) => String(n).padStart(2, '0');

// days: 0 = domingo ... 6 = sábado. time: "HH:MM".
export function reminder(days, time, now = new Date()) {
  const [h, m] = time.split(':').map(Number);
  let d;
  for (let i = 0; i < 8; i++) {
    d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, h, m);
    if (days.includes(d.getDay()) && d > now) break;
  }
  const local = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}T${p2(h)}${p2(m)}00`;
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kettlebell Fast Home//ES', 'BEGIN:VEVENT', `UID:${stamp}-kettlebell-fast-home`, `DTSTAMP:${stamp}`,
    `DTSTART:${local}`, 'DURATION:PT15M', `RRULE:FREQ=WEEKLY;BYDAY=${[...days].sort().map((x) => DAYS[x]).join(',')}`,
    'SUMMARY:Entreno con kettlebell', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Entreno con kettlebell', 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

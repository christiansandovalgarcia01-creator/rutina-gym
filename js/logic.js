// Reglas puras (sin DOM ni red): ciclo, ausencias, progresión, calendario y migración.
import { GYM_DAYS, EX_BY_ID, HOME_CYCLE } from './data.js';

// ---------- Fechas (siempre fecha local del teléfono, formato AAAA-MM-DD) ----------
export const pad = n => String(n).padStart(2, '0');
export const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const daysBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
export const weekdayIdx = s => (parseYmd(s).getDay() + 6) % 7; // 0 = lunes
export const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };

// ---------- Sesiones ----------
export const sessionList = (sessions, plan) =>
  Object.values(sessions || {}).filter(s => !plan || s.plan === plan)
    .sort((a, b) => a.date === b.date ? (a.startedAt || 0) - (b.startedAt || 0) : a.date < b.date ? -1 : 1);

export const doneSets = s => s.plan === 'casa' ? (s.finished ? 1 : 0)
  : Object.values(s.sets || {}).reduce((n, arr) => n + arr.filter(x => x && x.done).length, 0) + (s.cardio ? 1 : 0);

export const counted = s => doneSets(s) > 0; // una sesión cuenta como asistencia si se marcó algo

export const lastCounted = (sessions, plan, before) => {
  const l = sessionList(sessions, plan).filter(counted).filter(s => !before || s.date < before);
  return l[l.length - 1] || null;
};

// ---------- Ciclo de gimnasio ----------
// Una rutina cuenta como ejecutada con al menos una serie de pesas marcada (solo caminata = asistencia, no rutina).
export const routineDone = s => s.plan === 'gym' && Object.values(s.sets || {}).some(arr => arr.some(x => x && x.done));

// Un ciclo se cierra cuando se ejecutaron las 5 rutinas, en cualquier orden y en cualquier fecha.
// Repetir una rutina antes de cerrar el ciclo no lo adelanta. Se calcula del historial: no se guarda nada extra.
export function cycleInfo(sessions) {
  const completed = [], bySession = {};
  let n = 1, done = new Set();
  for (const s of sessionList(sessions, 'gym').filter(routineDone)) {
    bySession[s.id] = n;
    done.add(s.dayIdx);
    if (done.size === GYM_DAYS.length) { completed.push({ n, date: s.date }); n++; done = new Set(); }
  }
  return { n, done, completed, bySession };
}

// Rutina que toca: si hoy ya empezaste una, esa; si no, la siguiente en orden que falte en el ciclo actual.
export function nextGymDay(sessions, today) {
  const all = sessionList(sessions, 'gym'), now = all.filter(s => s.date === today);
  const t = now.filter(routineDone).pop() || now.pop();
  if (t) return t.dayIdx;
  const last = all.filter(s => routineDone(s) && s.date < today).pop();
  if (!last) return 0;
  const { done } = cycleInfo(sessions), len = GYM_DAYS.length;
  for (let k = 1; k <= len; k++) { const i = (last.dayIdx + k) % len; if (!done.has(i)) return i; }
  return 0;
}

// Registros con peso de un ejercicio, del más antiguo al más reciente: última serie marcada de cada sesión.
export function exerciseHistory(sessions, exId) {
  const { bySession } = cycleInfo(sessions);
  return sessionList(sessions, 'gym').map(s => {
    const a = ((s.sets || {})[exId] || []).filter(x => x && x.done && +x.w > 0), top = a[a.length - 1];
    return top ? { date: s.date, cycle: bySession[s.id], w: +top.w, r: +top.r || 0 } : null;
  }).filter(Boolean);
}

export function nextHomeKey(sessions, today, perWeek) {
  const cyc = HOME_CYCLE[perWeek] || HOME_CYCLE[5];
  const t = sessionList(sessions, 'casa').find(s => s.date === today);
  if (t) return { key: t.key, pos: t.pos };
  const last = lastCounted(sessions, 'casa');
  const pos = last ? ((last.pos ?? -1) + 1) % cyc.length : 0;
  return { key: cyc[pos], pos };
}

// ---------- Ausencias ----------
// 0–6 días: normal. 7–13: 90 % del peso y sin serie al fallo. 14+: reentrada al 80 %.
export function absence(sessions, plan, today) {
  const last = lastCounted(sessions, plan, today);
  if (!last) return { gap: null, level: 'first', factor: 1, noFailure: false, last: null };
  const gap = daysBetween(last.date, today); // días desde el último entrenamiento
  const rest = gap - 1; // días completos de descanso
  if (rest >= 14) return { gap, level: 'reentry', factor: 0.8, noFailure: true, last };
  if (rest >= 7) return { gap, level: 'reduce', factor: 0.9, noFailure: true, last };
  return { gap, level: 'normal', factor: 1, noFailure: false, last };
}

export function absenceText(a, plan) {
  if (a.level === 'first') return null;
  const d = a.gap;
  if (d <= 1) return null;
  const head = 'Último entrenamiento ' + (plan === 'casa' ? 'en casa' : 'en gimnasio') + ': hace ' + d + ' días';
  if (plan === 'casa') {
    if (a.level === 'normal') return { head, body: 'Sigues donde te quedaste. Descansar es parte del plan.', tone: 'info' };
    return { head, body: 'Hoy baja el ritmo: haz los bloques a paso cómodo y reduce 1 bloque si te cansas.', tone: 'warn' };
  }
  if (a.level === 'normal') return { head, body: 'Sigues con el día que toca y el mismo peso. Ese descanso no te quita músculo: hoy llegas fresco.', tone: 'warn' };
  if (a.level === 'reduce') return { head, body: 'Hoy los pesos van al 90 % y sin llegar al fallo. La próxima sesión vuelves a la normalidad.', tone: 'warn' };
  return { head, body: 'Semana de regreso: pesos al 80 % y sin fallo. Así evitas lesiones mientras el cuerpo se readapta.', tone: 'warn' };
}

// ---------- Progresión (doble progresión, Heavy Duty) ----------
const roundTo = (w, step) => Math.round(w / step) * step;

// Sesión con pesos reducidos por ausencia (90 u 80 %): no marca el nivel real del ejercicio.
const reduced = s => !!(s.adj && s.adj.factor < 1);

// Último registro de un ejercicio: peso y reps de la última serie con datos.
// Tras una sesión reducida devuelve el último peso normal (back: true), salvo que ese día hayas igualado o superado ese peso.
export function lastRecord(sessions, exId, seeds, beforeDate) {
  const l = sessionList(sessions, 'gym').filter(s => !beforeDate || s.date < beforeDate);
  let light = null; // sesión reducida más reciente
  for (let i = l.length - 1; i >= 0; i--) {
    const arr = (l[i].sets || {})[exId];
    if (!arr) continue;
    const withW = arr.filter(x => x && x.done && +x.w > 0);
    if (!withW.length) continue;
    const top = withW[withW.length - 1];
    const rec = { date: l[i].date, w: +top.w, r: +top.r || 0, all: arr.filter(x => x && x.done).map(x => ({ w: +x.w || 0, r: +x.r || 0 })) };
    if (reduced(l[i])) { light = light || rec; continue; }
    return !light ? rec : light.w >= rec.w ? light : { ...rec, back: true };
  }
  const s = seeds && seeds[exId];
  const seed = s && +s.w > 0 ? { date: null, w: +s.w, r: 0, all: [], seed: true } : null;
  if (light) return seed && seed.w > light.w ? { ...seed, back: true } : light;
  return seed;
}

export function suggestion(rec, ex, abs) {
  if (!rec) return { w: '', kind: 'new', text: 'Primera vez: elige un peso con el que llegues a 8–10 reps con buena técnica.' };
  const inc = ex.inc || 5, step = inc < 5 ? 2.5 : 5;
  if (abs && abs.factor < 1) {
    const w = roundTo(rec.w * abs.factor, step);
    return { w, kind: 'down', text: `Hoy ${w} lb (${Math.round(abs.factor * 100)} % de ${rec.w}). Sin llegar al fallo.` };
  }
  if (rec.back) return { w: rec.w, kind: 'keep', text: `Vuelve a tu peso normal: ${rec.w} lb. La vez pasada fue con peso reducido.` };
  if (rec.seed || !rec.r) return { w: rec.w, kind: 'keep', text: `Último peso: ${rec.w} lb. Anota las reps de la última serie para que la app sepa cuándo subir.` };
  if (rec.r >= 10) return { w: rec.w + inc, kind: 'up', text: `Sube a ${rec.w + inc} lb (+${inc}). Llegaste a ${rec.r} reps en la última serie.` };
  if (rec.r < 6) { const w = roundTo(rec.w * 0.9, step); return { w, kind: 'down', text: `Baja a ${w} lb. Con ${rec.r} reps el peso está muy alto para crecer.` }; }
  return { w: rec.w, kind: 'keep', text: `Mantén ${rec.w} lb. Meta: 10 reps en la última serie (la vez pasada ${rec.r}).` };
}

// ---------- ¿Voy bien? ----------
// Criterio: a las 8 semanas, 15 ejercicios con más peso o reps, y brazo o muslo +0.5 cm con cintura estable (hasta +1 cm).
export const GOAL = { weeks: 8, lifts: 15, limbCm: 0.5, waistCm: 1, bodyDays: 28 };
export const BODY = [['arm', 'Brazo', 'cm', 15, 70], ['thigh', 'Muslo', 'cm', 30, 110], ['waist', 'Cintura', 'cm', 40, 200], ['weight', 'Peso', 'kg', 30, 250]];

// Más peso, o mismo peso con más reps, es avance.
const liftDiff = (a, b) => b.w - a.w || (a.r && b.r ? b.r - a.r : 0);

// Compara el primer registro normal de cada ejercicio con el más reciente.
export function liftTrend(sessions) {
  const normal = Object.fromEntries(Object.entries(sessions || {}).filter(([, s]) => !reduced(s)));
  const out = { up: [], same: [], down: [], pending: [] };
  for (const id of Object.keys(EX_BY_ID)) {
    const h = exerciseHistory(normal, id);
    if (h.length < 2) { out.pending.push(id); continue; }
    const d = liftDiff(h[0], h[h.length - 1]);
    out[d > 0 ? 'up' : d < 0 ? 'down' : 'same'].push(id);
  }
  return out;
}

// Medidas: { 'AAAA-MM-DD': { arm, thigh, waist, weight } }. El cambio de cada una es entre su primer y su último registro.
export function bodyTrend(body, today) {
  const dates = Object.keys(body || {}).sort(), change = {};
  for (const [k] of BODY) {
    const ds = dates.filter(d => +body[d][k] > 0);
    if (ds.length) { const a = ds[0], b = ds[ds.length - 1]; change[k] = { first: +body[a][k], last: +body[b][k], diff: Math.round((body[b][k] - body[a][k]) * 10) / 10, days: daysBetween(a, b) }; }
  }
  const last = dates[dates.length - 1] || null;
  return { last, change, due: !last || daysBetween(last, today) >= GOAL.bodyDays, next: last && addDays(last, GOAL.bodyDays) };
}

// kind: early (aún no toca juzgar) | missing (faltan medidas) | good | adjust
export function progressCheck(sessions, body, today) {
  const lifts = liftTrend(sessions), b = bodyTrend(body, today);
  const first = sessionList(sessions, 'gym').find(routineDone);
  const week = first ? Math.floor(daysBetween(first.date, today) / 7) + 1 : 0;
  const base = { lifts, body: b, week };
  if (week <= GOAL.weeks) return { ...base, kind: 'early', why: [] };
  const { arm, thigh, waist } = b.change, ok = c => c && c.days >= GOAL.bodyDays;
  const why = [];
  if (lifts.up.length < GOAL.lifts) why.push('fuerza');
  if (!(ok(arm) || ok(thigh)) || !ok(waist)) return { ...base, kind: 'missing', why };
  if (![arm, thigh].some(c => ok(c) && c.diff >= GOAL.limbCm)) why.push('medidas');
  if (waist.diff > GOAL.waistCm) why.push('cintura');
  return { ...base, kind: why.length ? 'adjust' : 'good', why };
}

// ---------- Cierre mensual ----------
// Se calcula del historial, igual que los ciclos: corregir una fecha pasada corrige el cierre y su ajuste.
// Los meses se escriben 'AAAA-MM'. El ajuste de un mes sale del cierre del mes anterior.
export const MONTH = {
  minDays: 14,      // con menos días de registro no se juzga el mes
  attendance: 0.8,  // desde aquí la asistencia es suficiente para juzgar los pesos
  minRecords: 3,    // registros en el mes para decir que un ejercicio está estancado
  deloadMin: 5,     // ejercicios comparables que hacen falta para pedir descarga
  deloadShare: 0.5, // parte de ellos estancada que la activa
  deloadFactor: 0.9,
  extraRest: 30     // segundos extra de descanso en ejercicios estancados
};
export const monthOf = date => date.slice(0, 7);
export const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number); return ymd(new Date(y, m - 1 + n, 1)).slice(0, 7); };
const monthEnd = ym => addDays(shiftMonth(ym, 1) + '-01', -1);
const profileDays = p => +p.daysPerWeek || (p.trainDays || []).length || 5;
const firstDate = (sessions, p) => p.startDate || (sessionList(sessions).find(counted) || {}).date || null;

// Asistencia del mes contra su meta. El primer mes cuenta desde el día en que empezaste.
export function monthAttendance(sessions, profile, ym) {
  const from0 = firstDate(sessions, profile), first = ym + '-01', to = monthEnd(ym);
  const from = from0 && from0 > first ? from0 : first;
  const days = from0 && from <= to ? daysBetween(from, to) + 1 : 0, perWeek = monthPerWeek(sessions, profile, ym);
  const trained = new Set(sessionList(sessions).filter(s => counted(s) && monthOf(s.date) === ym).map(s => s.date)).size;
  const goal = Math.round(perWeek * days / 7), avg = days ? trained / days * 7 : 0;
  return { from, to, days, perWeek, trained, goal, avg, judged: days >= MONTH.minDays && trained > 0, ok: trained >= goal * MONTH.attendance };
}

// Meta semanal del mes. Si el mes anterior quedó corto, baja a un escalón alcanzable
// (tu promedio real + 1 día); al cumplirlo, sube un día hasta volver a la del perfil.
function monthPerWeek(sessions, profile, ym) {
  const full = profileDays(profile), start = firstDate(sessions, profile);
  if (!start || ym <= monthOf(start) || (profile.monthKeep || {})[ym]) return full;
  const prev = monthAttendance(sessions, profile, shiftMonth(ym, -1));
  if (!prev.judged) return prev.perWeek;
  if (prev.ok) return Math.min(full, prev.perWeek + 1);
  return Math.min(prev.perWeek, Math.max(2, Math.floor(prev.avg) + 1));
}
export const weekGoal = (sessions, profile, date) => monthPerWeek(sessions, profile, monthOf(date));

// Fuerza del mes: último registro normal antes del mes (o el primero del mes) contra el último del mes.
// gain = cambio promedio de la fuerza estimada (Epley: peso × (1 + reps / 30)), en %.
export function monthLifts(sessions, ym) {
  const normal = Object.fromEntries(Object.entries(sessions || {}).filter(([, s]) => !reduced(s)));
  const out = { up: [], same: [], down: [], stalled: [], comparable: 0, gain: null }, gains = [];
  const e1 = x => x.w * (1 + x.r / 30);
  for (const id of Object.keys(EX_BY_ID)) {
    const h = exerciseHistory(normal, id), cur = h.filter(x => monthOf(x.date) === ym);
    const base = h.filter(x => monthOf(x.date) < ym).pop() || cur[0], last = cur[cur.length - 1];
    if (!last || base === last) continue;
    if (base.w === last.w && !(base.r && last.r)) continue; // sin reps no se sabe si avanzó
    const d = liftDiff(base, last);
    out[d > 0 ? 'up' : d < 0 ? 'down' : 'same'].push(id);
    if (base.r && last.r) gains.push(e1(last) / e1(base) - 1);
    if (cur.length >= MONTH.minRecords) { out.comparable++; if (d <= 0) out.stalled.push(id); }
  }
  if (gains.length) out.gain = Math.round(gains.reduce((a, b) => a + b, 0) / gains.length * 1000) / 10;
  return out;
}

// Caminata del mes: totales y pulso promedio (ponderado por minutos) de las sesiones que lo traen.
export function monthWalk(sessions, ym) {
  const l = sessionList(sessions, 'gym').filter(s => s.cardio && s.walk && monthOf(s.date) === ym).map(s => s.walk);
  const sum = (a, f) => a.reduce((n, w) => n + f(w), 0), p = l.filter(w => w.pulse > 0 && w.min > 0);
  return { min: sum(l, w => w.min || 0), kcal: sum(l, w => w.kcal || 0), pulse: p.length ? Math.round(sum(p, w => w.pulse * w.min) / sum(p, w => w.min)) : null };
}

// Ajuste vigente en un mes, según el cierre del anterior.
// kind: none (sin mes anterior que juzgar) | keep (sin cambios) | days (faltó asistencia) | deload | rest
export function monthPlan(sessions, profile, ym) {
  const plan = { kind: 'none', perWeek: monthPerWeek(sessions, profile, ym), deload: false, slow: [], kept: !!(profile.monthKeep || {})[ym] };
  const start = firstDate(sessions, profile);
  if (!start || ym <= monthOf(start)) return plan;
  const prevYm = shiftMonth(ym, -1), prev = monthAttendance(sessions, profile, prevYm);
  if (!prev.judged) return plan;
  if (!prev.ok) return { ...plan, kind: 'days' }; // primero ir; los pesos no se tocan
  const { stalled, comparable } = monthLifts(sessions, prevYm);
  if (!stalled.length) return { ...plan, kind: 'keep' };
  const deload = comparable >= MONTH.deloadMin && stalled.length >= comparable * MONTH.deloadShare;
  if (plan.kept) return { ...plan, kind: deload ? 'deload' : 'rest' };
  return { ...plan, kind: deload ? 'deload' : 'rest', deload, slow: deload ? [] : stalled };
}

// Ajuste con el que nace una sesión de gimnasio: manda la ausencia; si no hay, la descarga del mes.
// La descarga dura una vuelta: la primera vez que haces cada rutina en el mes.
export function sessionAdj(sessions, profile, dayIdx, date) {
  const { level, factor, noFailure } = absence(sessions, 'gym', date);
  if (factor < 1 || !monthPlan(sessions, profile, monthOf(date)).deload) return { level, factor, noFailure };
  const repeat = sessionList(sessions, 'gym').some(s => s.dayIdx === dayIdx && monthOf(s.date) === monthOf(date) && s.date < date && routineDone(s));
  return repeat ? { level, factor, noFailure } : { level: 'deload', factor: MONTH.deloadFactor, noFailure: true };
}

// ---------- Calendario de asistencia ----------
// Sin días fijos: cada semana (lun–dom) tienes 7 − N días de descanso para usar cuando quieras.
// Un día pasado sin entrenar cuenta como descanso mientras quede descanso en esa semana; después, como falta.
// estado por día: done | miss | rest | today | future | none
export function dayStatus(sessions, plan, profile, today) {
  const trained = new Set(sessionList(sessions, plan).filter(counted).map(s => s.date));
  const start = profile.startDate || today, budgets = {};
  const budget = date => budgets[date.slice(0, 7)] ??= Math.max(0, 7 - weekGoal(sessions, profile, date));
  const memo = {};
  return date => {
    if (memo[date]) return memo[date];
    let st;
    if (trained.has(date)) st = 'done';
    else if (date === today) st = 'today';
    else if (date > today) st = 'future';
    else if (date < start) st = 'none';
    else {
      const mon = addDays(date, -weekdayIdx(date));
      let used = 0;
      for (let d = mon; d < date; d = addDays(d, 1)) if (d >= start && !trained.has(d)) used++;
      st = used < budget(date) ? 'rest' : 'miss';
    }
    return (memo[date] = st);
  };
}

export function monthGrid(sessions, plan, profile, year, month, today) {
  const status = dayStatus(sessions, plan, profile, today);
  const first = new Date(year, month, 1), n = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < (first.getDay() + 6) % 7; i++) cells.push(null);
  for (let d = 1; d <= n; d++) {
    const date = year + '-' + pad(month + 1) + '-' + pad(d);
    cells.push({ d, date, st: status(date), today: date === today });
  }
  return cells;
}

// Reparte lo que falta de la semana entre hoy y el domingo, dejando descansos intercalados.
export function weekPlan(sessions, plan, profile, today) {
  const per = weekGoal(sessions, profile, today), status = dayStatus(sessions, plan, profile, today);
  const mon = addDays(today, -weekdayIdx(today));
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const done = days.filter(d => status(d) === 'done').length;
  const left = days.filter(d => d >= today && status(d) !== 'done');
  const need = Math.min(left.length, Math.max(0, per - done));
  const pick = new Set();
  for (let i = 0; i < need; i++) pick.add(left[Math.floor(i * left.length / need)]);
  return days.map(d => ({ date: d, st: status(d), train: pick.has(d) }));
}

export function weekCount(sessions, plan, today) {
  const mon = addDays(today, -weekdayIdx(today));
  return sessionList(sessions, plan).filter(counted).filter(s => s.date >= mon && s.date <= today).length;
}

// ---------- Migración desde la versión 1 (localStorage del teléfono) ----------
// v1 guardaba: sets-<dia>-<A>-<M>-<D> = {"<dia><i>":[n,...], "<dia>w":[1]} y w-<dia><i> = peso (lb)
export function migrateV1(entries) {
  const byOld = Object.fromEntries(GYM_DAYS.map(d => [d.oldId, d]));
  const sessions = {}, seeds = {};
  for (const [k, v] of entries) {
    let m = /^sets-([a-z]+)-(\d+)-(\d+)-(\d+)$/.exec(k);
    if (m && byOld[m[1]]) {
      let obj; try { obj = JSON.parse(v || '{}'); } catch { continue; }
      const day = byOld[m[1]], date = m[2] + '-' + pad(+m[3]) + '-' + pad(+m[4]);
      const sets = {}; let any = false, cardio = false;
      for (const [key, arr] of Object.entries(obj)) {
        if (!Array.isArray(arr) || !arr.length) continue;
        if (key === day.oldId + 'w') { cardio = true; any = true; continue; }
        const ex = day.ex[+key.slice(day.oldId.length)];
        if (!ex) continue;
        sets[ex.id] = Array.from({ length: ex.sets }, (_, j) => arr.includes(j + 1) ? { w: '', r: '', done: true } : null);
        any = true;
      }
      if (any) { const id = 'v1-' + date + '-' + day.idx; sessions[id] = { id, plan: 'gym', date, dayIdx: day.idx, sets, cardio, migrated: true, startedAt: parseYmd(date).getTime() + day.idx }; }
      continue;
    }
    m = /^w-([a-z]+)(\d+)$/.exec(k);
    if (m && byOld[m[1]]) {
      const ex = byOld[m[1]].ex[+m[2]], w = parseFloat(String(v).replace(',', '.'));
      if (ex && w > 0) seeds[ex.id] = { w };
    }
  }
  return { sessions, seeds };
}

// ---------- Lugar de entrenamiento ----------
export const placeDefaults = place => ({ goal: place === 'casa' ? 'Bajar grasa' : 'Volumen', equipment: [] });

// Cambia entre gimnasio y casa sin perder el objetivo ni el equipo elegidos en cada lugar.
export function switchPlace(profile, place) {
  if (profile.place === place) return profile;
  const byPlace = Object.assign({}, profile.byPlace);
  if (profile.place) byPlace[profile.place] = { goal: profile.goal, equipment: profile.equipment || [] };
  return Object.assign({}, profile, placeDefaults(place), byPlace[place], { place, byPlace });
}

export const exById = id => EX_BY_ID[id];

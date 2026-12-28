// Interfaz de la app. Vistas: login, perfil, inicio, sesion, progreso.
// Todo se dibuja con plantillas; los eventos van por data-act (delegación).
import * as store from './store.js';
import { ART, FONDOS, GYM_DAYS, EX_BY_ID, EQUIP_LABEL, HOME_SESSIONS, HOME_CYCLE, WEEKDAYS } from './data.js';
import { ymd, parseYmd, addDays, weekdayIdx, sessionList, counted, doneSets, nextGymDay, nextHomeKey, absence, absenceText, lastRecord, suggestion, monthGrid, weekCount, weekPlan, switchPlace, cycleInfo, routineDone, exerciseHistory, progressCheck, GOAL, BODY, MONTH, monthOf, shiftMonth, weekGoal, monthAttendance, monthLifts, monthWalk, monthPlan, sessionAdj } from './logic.js';
import { setFondo, removeFondo, showFondo, hasOwnFondo } from './fondos.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => ymd(new Date());
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DAYNAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const longDate = s => { const d = parseYmd(s); return DAYNAMES[d.getDay()][0].toUpperCase() + DAYNAMES[d.getDay()].slice(1) + ' ' + d.getDate() + ' de ' + MONTHS[d.getMonth()]; };
const shortDate = s => { const d = parseYmd(s); return WEEKDAYS[(d.getDay() + 6) % 7] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); };
const series = n => n + (n === 1 ? ' serie' : ' series');
const fmt = s => Math.floor(s / 60) + ':' + String(Math.max(0, s) % 60).padStart(2, '0');
const ICON = {
  back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  check: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
  lock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  google: '<svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C1 16.5 0 20.1 0 24s1 7.5 2.6 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>'
};

const ui = { view: 'inicio', cal: null, sel: null, mes: null, prog: null, draft: null, skipLogin: !!localStorage.getItem('v2:skip'), homeIdx: 0, homePaused: false };
const D = () => store.get();
const P = () => D().profile || {};
const isHome = () => P().place === 'casa';

// ---------- Avisos ----------
let toastT = 0;
function toast(msg, tone = 'ok') {
  const t = $('#toast'); t.textContent = msg; t.className = 'toast ' + tone; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600);
}

// ---------- Navegación ----------
function go(view, push = true) {
  ui.view = view;
  if (push && location.hash !== '#' + view) history.pushState(null, '', '#' + view);
  render(); scrollTo(0, 0);
}
addEventListener('popstate', () => { const v = location.hash.slice(1) || 'inicio'; ui.view = v; render(); });

function nav(active) {
  const it = [['inicio', 'Inicio'], ['progreso', 'Progreso'], ['perfil', 'Perfil']];
  return `<nav class="nav ${isHome() ? 'home' : ''}">${it.map(([v, l]) => `<button data-act="go" data-v="${v}" ${v === active ? 'aria-current="page"' : ''}>${l}</button>`).join('')}</nav>`;
}
const head = (sub, title) => `<header class="hello"><img src="logo.svg" alt="" width="52" height="52"><div><div class="sub">${esc(sub)}</div><h1>${esc(title)}</h1></div></header>`;

// ---------- Login ----------
function viewLogin() {
  return `<section class="login"><div class="glow"></div>
    <img src="logo.svg" alt="Logo: garras desgarrando metal" class="biglogo" width="260" height="260">
    <div class="brand">Rutina <span>Gym</span></div>
    <p class="tag">Rompe tu marca. <b class="g">Anota.</b> <b class="b">Repite.</b></p>
    <div class="grow"></div>
    <button class="google" data-act="signin">${ICON.google} Entrar con Google</button>
    <button class="linkbtn" data-act="skiplogin">Usar sin cuenta en este teléfono</button>
    <p class="safe">${ICON.lock} Cada cuenta ve solo sus propios datos</p></section>`;
}

// ---------- Perfil ----------
function viewPerfil() {
  const p = ui.draft || (ui.draft = Object.assign({ name: '', age: '', height: '', weight: '', goal: 'Volumen', place: '', equipment: [], daysPerWeek: 5 }, P()));
  const gym = p.place !== 'casa';
  const goals = gym ? ['Volumen', 'Fuerza', 'Bajar grasa', 'Condición'] : ['Bajar grasa', 'Condición', 'Tonificar', 'Salud'];
  const equip = gym ? ['Máquinas', 'Barra', 'Mancuernas', 'Poleas', 'Banco'] : ['Banco o step', 'Mancuernas ligeras', 'Calle para caminar', 'Caminadora', 'Ligas'];
  const u = store.currentUser();
  const isNew = !D().profile;
  return `<section class="screen">
    <div class="top"><div><div class="sub ok">${ICON.lock} Solo tú ves estos datos</div><h1>${isNew ? 'Arma tu perfil' : 'Tu perfil'}</h1></div></div>
    <div class="pad col">
      ${D().v1 && isNew ? `<div class="note blue">Encontré ${Object.keys(D().sessions).length} entrenamientos de la versión anterior en este teléfono. Ya están en tu historial.</div>` : ''}
      <label class="fld">Nombre<input data-f="name" value="${esc(p.name)}" autocomplete="given-name"></label>
      <div class="grid3">
        <label class="fld">Edad<input data-f="age" value="${esc(p.age)}" inputmode="numeric"></label>
        <label class="fld">Talla (m)<input data-f="height" value="${esc(p.height)}" inputmode="decimal"></label>
        <label class="fld">Peso (kg)<input data-f="weight" value="${esc(p.weight)}" inputmode="decimal"></label>
      </div>
      <div><div class="lbl">¿Dónde entrenas?</div><div class="grid2">
        <button class="place ${p.place === 'gym' ? 'on' : ''}" data-act="place" data-v="gym" aria-pressed="${p.place === 'gym'}">Gimnasio<small>Método Heavy Duty</small></button>
        <button class="place ${!gym ? 'on green' : ''}" data-act="place" data-v="casa" aria-pressed="${!gym}">Casa<small>Aeróbicos y tono</small></button></div><p class="hint">Puedes cambiarlo cuando quieras desde Inicio.</p></div>
      <div><div class="lbl">Objetivo</div><div class="pills">${goals.map(g => `<button class="pill ${p.goal === g ? 'on' : ''}" data-act="goal" data-v="${esc(g)}" aria-pressed="${p.goal === g}">${esc(g)}</button>`).join('')}</div></div>
      <div><div class="lbl">Equipo que tienes</div><div class="pills">${equip.map(e => { const on = (p.equipment || []).includes(e); return `<button class="pill ${on ? 'on' : ''}" data-act="equip" data-v="${esc(e)}" aria-pressed="${on}">${esc(e)}</button>`; }).join('')}</div>
        ${!gym ? '<p class="hint">Si algo no funciona (por ejemplo la caminadora), no lo marques: la rutina usa caminata afuera.</p>' : ''}</div>
      <div><div class="lbl">¿Cuántos días por semana vas a entrenar?</div><div class="grid5">${[2, 3, 4, 5, 6].map(n => `<button class="pill sq ${+p.daysPerWeek === n ? 'on' : ''}" data-act="perweek" data-v="${n}" aria-pressed="${+p.daysPerWeek === n}">${n}</button>`).join('')}</div>
        <p class="hint">${restHint(p)}</p></div>
      ${u ? `<div class="acct"><div>Cuenta: <b>${esc(u.email || '')}</b></div><button class="linkbtn" data-act="signout">Cerrar sesión</button></div>`
          : store.cloudEnabled ? `<div class="acct"><div>Sin cuenta: tus datos están solo en este teléfono.</div><button class="linkbtn" data-act="signin">Entrar con Google</button></div>` : ''}
    </div>
    <div class="foot"><button class="cta ${gym ? '' : 'green'}" data-act="saveprofile">${isNew ? 'Armar mi rutina' : 'Guardar'}</button></div>
    ${isNew ? '' : nav('perfil')}</section>`;
}
function restHint(p) {
  const d = +p.daysPerWeek || 5, rest = 7 - d;
  const extra = p.place === 'casa' ? (d >= 4 ? ' Se alternan aeróbicos y caminata.' : ' Todos de aeróbicos.') : '';
  return `${d} días de entrenamiento y ${rest} de descanso por semana. Sin días fijos: entrena cuando puedas y la app ajusta la semana.${extra}`;
}

// ---------- Calendario ----------
// La asistencia suma gimnasio y casa: entrenar en cualquiera de los dos no es falta.
function calendar() {
  const t = today();
  const [y, m] = ui.cal || [parseYmd(t).getFullYear(), parseYmd(t).getMonth()];
  const cells = monthGrid(D().sessions, null, P(), y, m, t);
  const sel = ui.sel || t;
  const byDate = {}, cyc = cycleInfo(D().sessions);
  sessionList(D().sessions).filter(counted).forEach(s => { (byDate[s.date] = byDate[s.date] || []).push(s); });
  const detail = (() => {
    const ss = byDate[sel];
    if (ss) return shortDate(sel) + ' · ' + ss.map(s => s.plan === 'gym' ? GYM_DAYS[s.dayIdx].name + ' · ' + series(doneSets(s)) + (cyc.bySession[s.id] ? ' · ciclo ' + cyc.bySession[s.id] : '') : HOME_SESSIONS[s.key].name).join(' + ');
    const c = cells.find(c => c && c.date === sel);
    if (!c) return '';
    return shortDate(sel) + ' · ' + ({ miss: 'Faltaste.', rest: 'Descanso.', today: 'Hoy.', future: 'Sin día fijo: entrena cuando puedas.', none: 'Sin entrenamiento planeado.' }[c.st] || '');
  })();
  // Gimnasio: anotar o corregir la rutina de cualquier fecha pasada.
  const gymSel = (byDate[sel] || []).filter(s => s.plan === 'gym');
  const edit = isHome() || sel >= t ? '' : gymSel.length
    ? gymSel.map(s => `<button class="linkbtn" data-act="startgym" data-v="${s.dayIdx}" data-date="${sel}">Ver o corregir Día ${s.dayIdx + 1}</button>`).join(' ')
    : `<div class="lbl">${byDate[sel] ? '¿También fuiste al gimnasio?' : '¿Sí entrenaste?'} Elige la rutina que hiciste:</div><div class="cycle">${GYM_DAYS.map(d => `<button data-act="startgym" data-v="${d.idx}" data-date="${sel}"><b>Día ${d.idx + 1}</b><small>${esc(d.short)}</small></button>`).join('')}</div>`;
  const tag = date => { const l = (byDate[date] || []).filter(routineDone); return l.length ? `<small>D${l.map(s => s.dayIdx + 1).join('+')}</small>` : ''; };
  return `<div class="card cal">
    <div class="calhead"><button class="ic" data-act="calmove" data-v="-1" aria-label="Mes anterior">‹</button><h2>${MONTHS[m][0].toUpperCase() + MONTHS[m].slice(1)} ${y}</h2><button class="ic" data-act="calmove" data-v="1" aria-label="Mes siguiente">›</button></div>
    <div class="wk">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div>
    <div class="days">${cells.map(c => c ? `<button class="d ${c.st}${c.date === sel ? ' sel' : ''}" data-act="calsel" data-v="${c.date}" aria-label="${c.d}: ${c.st}">${c.d}${tag(c.date)}</button>` : '<span></span>').join('')}</div>
    <div class="legend"><span><i class="done"></i>Entrenaste</span><span><i class="miss"></i>Faltaste</span><span><i class="rest"></i>Descanso</span></div>
    <div class="detail">${esc(detail)}</div>${edit}</div>`;
}

// ---------- Ciclo ----------
// next = rutina que toca (botones para empezar); sin next, solo muestra el avance del ciclo.
function cycleCard(next) {
  const c = cycleInfo(D().sessions), prev = c.completed[c.completed.length - 1];
  const total = GYM_DAYS.length, left = total - c.done.size;
  const txt = c.done.size ? `${left === 1 ? 'Falta 1 rutina' : `Faltan ${left} rutinas`} para completar el ciclo ${c.n}.`
    : prev ? `Completaste el ciclo ${prev.n} el ${shortDate(prev.date)}. Sigue el ciclo ${c.n}.` : 'El ciclo se completa al hacer las 5 rutinas.';
  return `<div class="card"><div class="calhead"><h2>Ciclo ${c.n}</h2><b class="g">${c.done.size} de ${total} rutinas</b></div>
    <div class="cycle">${GYM_DAYS.map(d => {
      const done = c.done.has(d.idx), cls = done ? 'last' : d.idx === next ? 'next' : '';
      return `<button class="${cls}" data-act="startgym" data-v="${d.idx}" aria-label="${esc(d.name)}${done ? ', hecha en este ciclo' : ''}"><b>${done ? '✓ ' : ''}Día ${d.idx + 1}</b><small>${esc(d.short)}</small></button>`;
    }).join('')}</div>
    <p class="hint">${txt} Cuenta la rutina que hagas, en cualquier fecha y orden.</p></div>`;
}

// ---------- Inicio ----------
const placeSwitch = () => `<div class="grid2 where" role="group" aria-label="¿Dónde entrenas hoy?">${[['gym', 'Gimnasio'], ['casa', 'Casa']].map(([v, l]) => { const on = (v === 'casa') === isHome(); return `<button class="place ${on ? 'on' : ''} ${v === 'casa' ? 'green' : ''}" data-act="where" data-v="${v}" aria-pressed="${on}">${l}</button>`; }).join('')}</div>`;

function viewInicio() {
  const t = today(), p = P(), name = p.name || 'campeón';
  if (isHome()) return viewInicioCasa(t, name);
  const idx = nextGymDay(D().sessions, t), day = GYM_DAYS[idx];
  const cur = sessionList(D().sessions, 'gym').find(s => s.date === t && s.dayIdx === idx);
  const ab = absence(D().sessions, 'gym', t);
  // En la descarga del mes no aplica el aviso de "mismo peso".
  const a = ab.level === 'normal' && sessionAdj(D().sessions, p, idx, t).level === 'deload' ? null : absenceText(ab, 'gym');
  return `<section class="screen"><div class="scroll pad col">
    ${head(longDate(t), 'Hola, ' + name)}
    ${placeSwitch()}
    ${a ? `<div class="note ${a.tone}"><b>${esc(a.head)}</b>${esc(a.body)}</div>` : ''}
    ${monthNote(t)}
    <button class="hero" data-act="startgym" data-v="${idx}"><span>${cur && doneSets(cur) ? 'Seguir con mi entrenamiento' : 'Voy a entrenar hoy'}</span><small>${esc(day.name)} · ${day.ex.length} ejercicios + caminata</small></button>
    <div class="stats"><div><b class="r">${weekCount(D().sessions, null, t)} de ${weekGoal(D().sessions, p, t)}</b><small>esta semana</small></div><div><b class="g">${sessionList(D().sessions, 'gym').filter(counted).length}</b><small>sesiones en total</small></div></div>
    ${cycleCard(idx)}
    ${calendar()}
  </div>${nav('inicio')}</section>`;
}

function homeWeek(p, t) {
  const per = +p.daysPerWeek || 5, cyc = HOME_CYCLE[per] || HOME_CYCLE[5];
  const done = {}; sessionList(D().sessions).filter(counted).forEach(s => { done[s.date] = s; });
  let { pos } = nextHomeKey(D().sessions, t, per);
  return weekPlan(D().sessions, null, p, t).map((x, i) => {
    const d = WEEKDAYS[i];
    if (done[x.date]) return { d, what: done[x.date].plan === 'gym' ? 'Gimnasio · ' + GYM_DAYS[done[x.date].dayIdx].name : HOME_SESSIONS[done[x.date].key].name, tag: 'Hecho', k: 'done' };
    if (x.st === 'none') return { d, what: 'Antes de empezar', tag: '', k: 'rest' };
    if (x.date < t) return x.st === 'miss' ? { d, what: 'Sin ejercicio', tag: 'Faltó', k: 'miss' } : { d, what: 'Descanso', tag: '', k: 'rest' };
    if (!x.train) return { d, what: 'Descanso sugerido', tag: '', k: 'rest' };
    const hs = HOME_SESSIONS[cyc[pos++ % cyc.length]];
    return { d, what: hs.name + ' · ' + hs.min + ' min', tag: x.date === t ? 'Hoy' : '', k: x.date === t ? 'today' : 'plan' };
  });
}

function viewInicioCasa(t, name) {
  const p = P(), per = +p.daysPerWeek || 5;
  const { key } = nextHomeKey(D().sessions, t, per), hs = HOME_SESSIONS[key];
  const a = absenceText(absence(D().sessions, 'casa', t), 'casa');
  const feel = sessionList(D().sessions, 'casa').filter(s => s.finished && !HOME_SESSIONS[s.key].walk).slice(-2).map(s => s.feel);
  const tooEasy = feel.length === 2 && feel.every(f => f === 'facil');
  const mins = sessionList(D().sessions, 'casa').filter(s => s.finished && s.date >= addDays(t, -weekdayIdx(t))).reduce((n, s) => n + (HOME_SESSIONS[s.key].min || 0), 0);
  return `<section class="screen"><div class="scroll pad col">
    ${head(longDate(t) + ' · en casa', 'Hola, ' + name)}
    ${placeSwitch()}
    ${a ? `<div class="note ${a.tone}"><b>${esc(a.head)}</b>${esc(a.body)}</div>` : ''}
    ${monthNote(t)}
    <button class="hero green" data-act="starthome" data-v="${key}"><span>Voy a entrenar hoy</span><small>${esc(hs.name)} · ${hs.min} min${hs.walk ? ' · afuera' : ' · banco y mancuernas'}</small></button>
    <div class="stats"><div><b class="g">${weekCount(D().sessions, null, t)} de ${weekGoal(D().sessions, p, t)}</b><small>esta semana</small></div><div><b class="b">${mins}</b><small>minutos esta semana</small></div></div>
    ${tooEasy ? '<div class="note blue"><b>Ya se te hace fácil</b>Es momento de subir: mancuernas de 2 a 3 lb, o repite el bloque de cardio una vez más.</div>' : ''}
    <div class="card"><h2>Tu semana</h2><p class="hint">Si hoy no puedes, no pasa nada: la app recorre lo que falta a los días que quedan.</p>
      <div class="weekrows">${homeWeek(p, t).map(r => `<div class="wr ${r.k}"><b>${r.d}</b><span>${esc(r.what)}</span>${r.tag ? `<em>${r.tag}</em>` : ''}</div>`).join('')}</div></div>
    ${calendar()}
    <div class="note warn"><b>Mancuernas ligeras</b>Sirven para el ritmo, no para fuerza. Cuando 20 reps se sientan fáciles, marca "Fácil" al terminar y la app te dirá cuándo subir.</div>
  </div>${nav('inicio')}</section>`;
}

// ---------- Sesión de gimnasio ----------
function ensureGymSession(dayIdx, t = today()) {
  let s = sessionList(D().sessions, 'gym').find(x => x.date === t && x.dayIdx === dayIdx);
  if (!s) {
    s = { id: t + '-g' + dayIdx + '-' + Date.now().toString(36), plan: 'gym', date: t, dayIdx, sets: {}, cardio: false, startedAt: Date.now(), adj: sessionAdj(D().sessions, P(), dayIdx, t) };
    store.saveSession(s);
  }
  ui.sid = s.id;
}
const curSession = () => D().sessions[ui.sid];

// ---------- Fondo por rutina ----------
// Cada usuario tiene los suyos, aunque compartan teléfono.
function fondoKey() {
  if (!D().profile || !['inicio', 'sesion'].includes(ui.view)) return null;
  const s = ui.view === 'sesion' ? curSession() : null;
  const routine = s ? (s.plan === 'gym' ? 'g' + s.dayIdx : 'c' + s.key)
    : isHome() ? 'c' + nextHomeKey(D().sessions, today(), +P().daysPerWeek || 5).key : 'g' + nextGymDay(D().sessions, today());
  return ((store.currentUser() || {}).uid || 'local') + ':' + routine;
}
const fondoArt = key => (key && FONDOS[key.split(':')[1]]) || '';
const fondoBtn = () => `<button class="fbtn" data-act="fondo" aria-expanded="${!!ui.fondoOpen}">Fondo</button>`;
const fondoPanel = () => ui.fondoOpen ? `<div class="fpanel"><button data-act="fondopick">Cambiar imagen</button><button data-act="fondodel">Quitar</button></div>` : '';

function viewSesion() {
  const s = curSession();
  if (!s) { ui.view = 'inicio'; return viewInicio(); }
  if (s.plan === 'casa') return viewSesionCasa(s);
  const day = GYM_DAYS[s.dayIdx], pr = D().prefs;
  const total = day.ex.reduce((n, e) => n + e.sets, 0) + 1;
  const abs = s.adj || { factor: 1 };
  const slow = monthPlan(D().sessions, P(), monthOf(s.date)).slow;
  const banner = abs.level === 'deload' ? '<div class="note blue"><b>Vuelta de descarga: pesos al 90 %</b>Es el ajuste del mes. Hoy sin serie al fallo; la próxima vez regresas a tu peso normal.</div>'
    : abs.level === 'reduce' || abs.level === 'reentry'
    ? `<div class="note warn"><b>${abs.level === 'reduce' ? 'Pesos al 90 %' : 'Semana de regreso: pesos al 80 %'}</b>Llevabas días sin entrenar. Hoy sin serie al fallo.</div>` : '';
  return `<section class="screen sess"><div class="bar">
      <button class="ic" data-act="go" data-v="inicio" aria-label="Volver">${ICON.back}</button>
      <div><div class="sub">${esc(shortDate(s.date))} · ${doneSets(s)} de ${total} series</div><h1>${esc(day.name)}</h1></div>${fondoBtn()}</div>${fondoPanel()}
    <div class="ctl"><div class="seg">${[['ej', 'Por ejercicio'], ['ron', 'Por rondas']].map(([v, l]) => `<button data-act="mode" data-v="${v}" aria-pressed="${pr.mode === v}">${l}</button>`).join('')}</div>
      <div class="seg sm">${[90, 120].map(v => `<button data-act="rest" data-v="${v}" aria-pressed="${+pr.rest === v}">${fmt(v)}</button>`).join('')}</div></div>
    <div class="scroll pad col">${banner}
      ${day.ex.map((e, i) => exCard(s, e, i, abs, slow.includes(e.id))).join('')}
      ${cardioCard(s)}
      <button class="cta" data-act="finish">Terminar entrenamiento</button>
      <p class="hint center">Todo se guarda al momento, aunque cierres la app.</p>
    </div></section>`;
}

function exCard(s, e, i, abs, slow) {
  const rec = lastRecord(D().sessions, e.id, D().seeds, s.date);
  const sug = suggestion(rec, e, abs);
  const arr = s.sets[e.id] || [];
  const lastTxt = rec ? (rec.back && !rec.seed ? `Último peso normal (${shortDate(rec.date)}): ${rec.w} lb` : rec.seed ? `Último peso anotado: ${rec.w} lb` : `Última vez (${shortDate(rec.date)}): ${rec.all.map(x => x.w + '×' + (x.r || '?')).join(' · ')}`) : 'Sin registros todavía';
  const rows = Array.from({ length: e.sets }, (_, j) => {
    const v = arr[j] || {}, last = j === e.sets - 1;
    const label = last ? (abs.noFailure || !e.fail ? 'Última' : 'Fallo') : String(j + 1);
    const w = v.w !== undefined && v.w !== '' ? v.w : sug.w;
    return `<div class="setrow ${v.done ? 'done' : ''}"><span class="sl">${label}</span>
      <input data-in="w" data-ex="${e.id}" data-j="${j}" value="${esc(w)}" inputmode="decimal" aria-label="${esc(e.n)} serie ${j + 1}, peso en libras">
      <input data-in="r" data-ex="${e.id}" data-j="${j}" value="${esc(v.r ?? '')}" placeholder="8–10" inputmode="numeric" aria-label="${esc(e.n)} serie ${j + 1}, repeticiones">
      <button class="ck" data-act="set" data-ex="${e.id}" data-j="${j}" aria-pressed="${!!v.done}" aria-label="Marcar serie ${j + 1}">${ICON.check}</button></div>`;
  }).join('');
  return `<article class="ex" id="ex-${i}">
    <div class="exh"><span class="num">${i + 1}</span><div><h2>${esc(e.n)}</h2><div class="chips">${e.eq.map(q => `<span class="chip c-${q}">${EQUIP_LABEL[q]}</span>`).join('')}</div></div></div>
    <div class="lastx">${esc(lastTxt)}</div>
    <div class="sug ${sug.kind}">${esc(sug.text)}</div>
    ${slow ? `<p class="hint">Se estancó el mes pasado: descansa ${MONTH.extraRest} s más entre series. El temporizador ya los suma.</p>` : ''}
    <div class="sethead"><span>Serie</span><span>Peso (lb)</span><span>Reps</span><span></span></div>${rows}
    <p class="hint">${abs.noFailure || !e.fail ? 'Última serie: termina cuando aún podrías hacer 1 o 2 reps más.' : 'Última serie: al fallo, hasta que no salga otra rep con buena técnica.'}</p>
    <details class="ficha"><summary>Ficha y fotos</summary>${pics(e.img, e.n)}${e.alt ? `<p class="alt">${esc(e.alt.cap)}</p>${pics(e.alt.img, e.n)}` : ''}
      <h4>Ajuste</h4><p>${esc(e.aj)}</p><h4>Técnica</h4><ul>${e.tec.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <div class="err"><h4>Error más común</h4><p>${esc(e.er)}</p></div>${e.care ? `<p class="care">${esc(e.care)}</p>` : ''}${e.photo ? `<p class="hint">${esc(e.photo)}</p>` : ''}</details>
  </article>`;
}
const pics = (id, n) => {
  const art = ART.has(id), dir = art ? 'img/arte/' : 'img/', size = art ? 'width="720" height="600"' : 'width="480" height="320"';
  return `<div class="pics">${[0, 1].map(k => `<img src="${dir}${id}_${k}.jpg" alt="${esc(n)}, posición ${k + 1}" loading="lazy" ${size}>`).join('')}</div>`;
};
// Caminata: campo → [nombre, mínimo, máximo, decimales]. Lo habitual (min, inclinación, velocidad) se recuerda de la última vez.
const WALK = { min: ['los minutos', 1, 180, 0], incline: ['la inclinación', 0, 30, 1], speed: ['la velocidad', 0.5, 20, 1], kcal: ['las calorías', 1, 2000, 0], pulse: ['el pulso', 40, 220, 0] };
const usualWalk = () => ({ min: D().prefs.walkMin || 10, unit: 'mph', ...D().prefs.walk });
function cardioCard(s) {
  const u = usualWalk(), w = s.walk || {}, val = k => esc(s.walk ? w[k] ?? '' : u[k] ?? '');
  const f = (k, l) => `<label class="fld">${l}<input data-in="walk" data-walk="${k}" value="${val(k)}" inputmode="${WALK[k][3] ? 'decimal' : 'numeric'}"></label>`;
  return `<article class="ex"><div class="exh"><span class="num">+</span><div><h2>Cardio: caminata</h2><div class="chips"><span class="chip c-maquina">Caminadora o pista</span></div></div></div>
    <p class="hint">Paso normal, sin trotar. Debes poder platicar sin ahogarte.</p>
    <div class="grid3 walkin">${f('min', 'Minutos')}${f('incline', 'Inclinación')}${f('speed', 'Velocidad')}</div>
    <div class="grid3 walkin">${f('kcal', 'Calorías')}${f('pulse', 'Pulso prom.')}<div class="fld">Unidad<button class="unit" data-act="walkunit" aria-label="Unidad de velocidad: ${w.unit || u.unit}. Cambiar">${w.unit || u.unit}</button></div></div>
    <p class="hint">Calorías y pulso del reloj son opcionales. El enfriamiento automático no se anota aparte.</p>
    <div class="setrow walk"><button class="btn" data-act="walk">Iniciar temporizador</button>
    <button class="ck" data-act="cardio" aria-pressed="${!!s.cardio}" aria-label="Caminata hecha">${ICON.check}</button></div></article>`;
}
// Datos de la caminata, tal como están en pantalla. null = hay un dato fuera de rango.
function readWalk() {
  const out = { unit: $('.unit').textContent };
  for (const [k, [label, min, max, dec]] of Object.entries(WALK)) {
    const v = $(`[data-walk="${k}"]`).value.trim().replace(',', '.');
    if (!v) continue;
    if (!(+v >= min && +v <= max)) { toast(`Revisa ${label}: entre ${min} y ${max}`, 'bad'); return null; }
    out[k] = +(+v).toFixed(dec);
  }
  return out;
}
const rememberWalk = ({ min, incline, speed, unit }) => store.savePrefs({ walk: { min, incline, speed, unit } });

// Guardar un valor de serie (peso o reps) sin marcarla.
function setField(exId, j, f, val) {
  const s = curSession(); if (!s) return;
  const e = EX_BY_ID[exId];
  const arr = (s.sets[exId] || Array.from({ length: e.sets }, () => null)).slice();
  arr[j] = Object.assign({ w: '', r: '', done: false }, arr[j] || {}, { [f]: val });
  s.sets = Object.assign({}, s.sets, { [exId]: arr });
  store.saveSession(s);
}

function toggleSet(exId, j) {
  const s = curSession(); const e = EX_BY_ID[exId];
  const row = document.querySelector(`input[data-in="w"][data-ex="${exId}"][data-j="${j}"]`);
  const rrow = document.querySelector(`input[data-in="r"][data-ex="${exId}"][data-j="${j}"]`);
  const w = row ? row.value.trim().replace(',', '.') : '', r = rrow ? rrow.value.trim() : '';
  const arr = (s.sets[exId] || Array.from({ length: e.sets }, () => null)).slice();
  const on = !(arr[j] && arr[j].done);
  arr[j] = { w, r, done: on };
  s.sets = Object.assign({}, s.sets, { [exId]: arr });
  store.saveSession(s);
  render();
  if (!on) return;
  toast(`Guardado: ${e.n}, serie ${j + 1}${w ? ' · ' + w + ' lb' : ''}${r ? ' × ' + r : ''}`);
  afterMark(s, exId, j + 1);
}

// Temporizador entre series (por ejercicio o por rondas), igual que en la versión 1.
const tm = { end: 0, iv: 0 };
function timerShow(label, small, sec) {
  const el = $('#timer'); el.hidden = false; el.classList.remove('done');
  $('#tl').textContent = label; $('#ts').textContent = small;
  clearInterval(tm.iv);
  if (!sec) { $('#tt').textContent = ''; $('#tadd').hidden = true; $('#tstop').textContent = 'Ok'; return; }
  tm.end = Date.now() + sec * 1000; $('#tadd').hidden = false; $('#tstop').textContent = 'Saltar';
  const tick = () => {
    const r = Math.max(0, Math.round((tm.end - Date.now()) / 1000));
    $('#tt').textContent = fmt(r);
    if (r === 0) { clearInterval(tm.iv); el.classList.add('done'); $('#tt').textContent = ''; $('#tl').textContent = tm.dl || 'Listo'; $('#ts').textContent = tm.ds || ''; $('#tadd').hidden = true; $('#tstop').textContent = 'Ok'; try { navigator.vibrate && navigator.vibrate([300, 150, 300]); } catch {} }
  };
  tm.iv = setInterval(tick, 250); tick();
}
function timerHide() { clearInterval(tm.iv); $('#timer').hidden = true; }
const scrollToEx = i => { const el = document.getElementById('ex-' + i); el && el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

function afterMark(s, exId, n) {
  const day = GYM_DAYS[s.dayIdx], i = day.ex.findIndex(e => e.id === exId), e = day.ex[i], ron = D().prefs.mode === 'ron';
  // Ejercicios estancados el mes pasado: más descanso (por rondas, si la rutina trae alguno).
  const slow = monthPlan(D().sessions, P(), monthOf(s.date)).slow, isSlow = ron ? day.ex.some(x => slow.includes(x.id)) : slow.includes(exId);
  const REST = (+D().prefs.rest || 90) + (isSlow ? MONTH.extraRest : 0);
  if (!ron) {
    if (n < e.sets) { tm.dl = 'Descanso terminado'; tm.ds = 'Haz la serie ' + (n + 1) + ' de ' + e.n; return timerShow('Descanso', 'Después: serie ' + (n + 1) + ' de ' + e.sets + ' · ' + e.n, REST); }
    const nx = day.ex[i + 1]; scrollToEx(i + 1);
    return timerShow('Ejercicio terminado', nx ? 'Sigue con: ' + nx.n : 'Sigue con la caminata', 0);
  }
  const has = j => ((s.sets[day.ex[j].id] || [])[n - 1] || {}).done;
  for (let k = 1; k < day.ex.length; k++) { const j = (i + k) % day.ex.length; if (day.ex[j].sets >= n && !has(j)) { scrollToEx(j); return timerShow('Ronda ' + n + ': sigue con', day.ex[j].n, 0); } }
  const mx = Math.max(...day.ex.map(x => x.sets));
  if (n < mx) { const f = day.ex.findIndex(x => x.sets >= n + 1); tm.dl = 'Descanso terminado'; tm.ds = 'Empieza la ronda ' + (n + 1); return timerShow('Descanso', 'Después: ronda ' + (n + 1) + ', empieza con ' + day.ex[f].n, REST); }
  scrollToEx(day.ex.length); timerShow('Rondas completas', 'Sigue con la caminata', 0);
}

// ---------- Sesión en casa ----------
function ensureHomeSession(key) {
  const t = today(), per = +P().daysPerWeek || 5;
  let s = sessionList(D().sessions, 'casa').find(x => x.date === t && x.key === key && !x.finished);
  if (!s) {
    const n = nextHomeKey(D().sessions, t, per);
    s = { id: t + '-c' + key + '-' + Date.now().toString(36), plan: 'casa', date: t, key, pos: n.key === key ? n.pos : (HOME_CYCLE[per] || HOME_CYCLE[5]).indexOf(key), startedAt: Date.now(), finished: false };
    store.saveSession(s);
  }
  ui.sid = s.id; ui.homeIdx = 0; ui.homePaused = true;
}
const homeFlat = key => HOME_SESSIONS[key].blocks.flatMap((b, bi) => b.moves.map((m, mi) => ({ bi, mi, b, m })));

function viewSesionCasa(s) {
  const hs = HOME_SESSIONS[s.key], flat = homeFlat(s.key);
  if (s.finished) return `<section class="screen"><div class="pad col center">${head(longDate(s.date), '¡Hecho!')}<p>${esc(hs.name)} completado.</p><button class="cta green" data-act="go" data-v="inicio">Volver al inicio</button></div></section>`;
  const i = Math.min(ui.homeIdx, flat.length), end = i >= flat.length;
  const cur = flat[i];
  const top = end
    ? `<div class="now"><h2>¿Cómo se sintió?</h2><p>Con esto la app sabe cuándo subir la intensidad.</p><div class="grid3">${[['facil', 'Fácil'], ['bien', 'Bien'], ['duro', 'Duro']].map(([v, l]) => `<button class="btnw" data-act="feel" data-v="${v}">${l}</button>`).join('')}</div></div>`
    : `<div class="now"><div class="sub">${esc(cur.b.name)} · movimiento ${cur.mi + 1} de ${cur.b.moves.length}</div>
      <div class="nowrow"><h2>${esc(cur.m[0])}</h2><span id="htime">${cur.m[1] ? fmt(ui.homeLeft ?? cur.m[1]) : '20 reps'}</span></div><p>${esc(cur.m[2])}</p>
      <div class="grid3"><button class="btnw ghost" data-act="hprev">Anterior</button><button class="btnw" data-act="hplay">${cur.m[1] ? (ui.homePaused ? 'Empezar' : 'Pausa') : 'Hecho'}</button><button class="btnw ghost" data-act="hnext">Siguiente</button></div></div>`;
  return `<section class="screen sess"><div class="bar"><button class="ic" data-act="go" data-v="inicio" aria-label="Volver">${ICON.back}</button><div><div class="sub">${hs.min} min · ${hs.blocks.length} bloque${hs.blocks.length > 1 ? 's' : ''}</div><h1>${esc(hs.name)}</h1></div>${fondoBtn()}</div>${fondoPanel()}
    ${top}
    <div class="scroll pad col"><p class="hint">Intensidad: puedes hablar en frases cortas, no cantar. Si te falta el aire para hablar, baja a marcha.</p>
    ${hs.blocks.map((b, bi) => { const st = end || (cur && bi < cur.bi) ? 'past' : cur && bi === cur.bi ? 'cur' : ''; return `<div class="blk ${st}"><div class="bh"><h3>${st === 'past' ? 'Hecho · ' : ''}${esc(b.name)}</h3><span>${blockMin(b)}</span></div><p>${[...new Set(b.moves.map(m => m[0].replace(/ \(.*\)$/, '')))].map(esc).join(' · ')}</p></div>`; }).join('')}
    ${hs.walk ? '' : '<div class="note warn">Banco: que no se mueva y sobre piso que no resbale. Sube con todo el pie, nunca solo la punta.</div>'}
    </div></section>`;
}
const blockMin = b => { const s = b.moves.reduce((n, m) => n + (m[1] || 80) + (b.rest || 0), 0); return Math.round(s / 60) + ' min'; };

const ht = { iv: 0 };
function homeTick() {
  const s = curSession(); if (!s || s.plan !== 'casa') return clearInterval(ht.iv);
  const flat = homeFlat(s.key), cur = flat[ui.homeIdx];
  if (!cur || !cur.m[1] || ui.homePaused) return;
  ui.homeLeft = Math.max(0, (ui.homeEnd - Date.now()) / 1000 | 0);
  const el = $('#htime'); if (el) el.textContent = fmt(ui.homeLeft);
  if (ui.homeLeft <= 0) { try { navigator.vibrate && navigator.vibrate(200); } catch {} homeGoto(ui.homeIdx + 1, true); }
}
function homeGoto(i, autoplay) {
  const s = curSession(), flat = homeFlat(s.key);
  ui.homeIdx = Math.max(0, Math.min(flat.length, i));
  const cur = flat[ui.homeIdx];
  ui.homeLeft = cur ? cur.m[1] : 0;
  ui.homePaused = !(autoplay && cur && cur.m[1]);
  if (!ui.homePaused) ui.homeEnd = Date.now() + ui.homeLeft * 1000;
  clearInterval(ht.iv); ht.iv = setInterval(homeTick, 250);
  render();
}

// ---------- Progreso ----------
// El avance compara el mismo ejercicio entre dos sesiones: con un solo registro solo hay punto de partida.
function exChart(ex) {
  const all = exerciseHistory(D().sessions, ex), pts = all.slice(-12);
  const sug = suggestion(lastRecord(D().sessions, ex, D().seeds), EX_BY_ID[ex], { factor: 1 });
  const sugBox = `<div class="sug ${sug.kind}">${esc(sug.text)}</div>`;
  const days = 'Día ' + GYM_DAYS.filter(d => d.ex.some(e => e.id === ex)).map(d => d.idx + 1).join(' o ');
  const lift = p => p.w + ' lb' + (p.r ? ' × ' + p.r : '');
  if (all.length < 2) {
    const p = all[0], seed = D().seeds[ex];
    return `<div class="card"><small class="sub">${p ? 'Punto de partida · ' + shortDate(p.date) : 'Último peso anotado'}</small><h2>${p ? lift(p) : seed.w + ' lb'}</h2>
      <p class="hint">${p ? `Aún no hay avance que mostrar: falta otro registro. Aparecerá cuando repitas el ${days}.` : `Falta registrar este ejercicio con peso. El avance aparece desde el segundo registro del ${days}.`}</p></div>${sugBox}`;
  }
  const a = all[0], b = all[all.length - 1], dw = b.w - a.w, dr = a.r && b.r ? b.r - a.r : 0;
  const sign = n => (n > 0 ? '+' : '') + n;
  const delta = dw || !dr ? sign(dw) + ' lb' : sign(dr) + (Math.abs(dr) === 1 ? ' rep' : ' reps');
  const mn = Math.min(...pts.map(p => p.w)) - 10, mx = Math.max(...pts.map(p => p.w)) + 10;
  const xy = pts.map((p, i) => [10 + i * (310 / (pts.length - 1)), 130 - ((p.w - mn) / (mx - mn)) * 120]);
  const mark = p => shortDate(p.date) + (p.cycle ? ' · ciclo ' + p.cycle : '');
  return `<div class="card"><div class="kpi"><div><small>Última serie</small><b>${lift(b)}</b></div><div class="rt"><small>desde ${lift(a)}</small><b class="${dw < 0 || (!dw && dr < 0) ? '' : 'g'}">${delta}</b></div></div>
    <svg viewBox="0 0 330 150" class="chart" role="img" aria-label="Avance de ${esc(EX_BY_ID[ex].n)}"><line x1="0" y1="130" x2="330" y2="130"/><line x1="0" y1="70" x2="330" y2="70" stroke-dasharray="3 4"/><line x1="0" y1="10" x2="330" y2="10" stroke-dasharray="3 4"/>
    <polyline points="${xy.map(p => p.join(',')).join(' ')}"/>${xy.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5"/>`).join('')}</svg>
    <div class="axis"><span>${mark(pts[0])}</span><span>${mark(b)}</span></div></div>${sugBox}`;
}
// ---------- Cierre mensual ----------
const monthName = ym => MONTHS[+ym.slice(5) - 1];
const names = l => l.map(id => esc(EX_BY_ID[id].n)).join(', ');
const planText = (p, ym) => {
  const prev = monthName(shiftMonth(ym, -1));
  if (p.kept) return `Lo dejaste igual: ${p.perWeek} días por semana, sin cambios en pesos ni descansos.`;
  const goal = `Meta: ${p.perWeek} días por semana.`;
  return {
    days: `${goal} En ${prev} faltaron entrenamientos, no peso. Los pesos siguen igual; al cumplir esta meta, sube un día.`,
    deload: `${goal} La mitad o más de tus ejercicios se estancó aunque sí fuiste: lo más probable es cansancio acumulado. La primera vuelta de las 5 rutinas va al 90 % y sin fallo; después regresas a tu peso normal.`,
    rest: `${goal} Descansa ${MONTH.extraRest} s más entre series en: ${names(p.slow)}. El temporizador ya los suma.`,
    keep: `${goal} Tu plan está funcionando: no cambia nada más.`
  }[p.kind];
};
// Aviso en Inicio durante la primera semana del mes.
function monthNote(t) {
  const ym = monthOf(t), p = monthPlan(D().sessions, P(), ym);
  if (+t.slice(8) > 7 || p.kind === 'none') return '';
  return `<div class="note blue"><b>Cierre de ${monthName(shiftMonth(ym, -1))} listo</b>${planText(p, ym)}<br><button class="linkbtn" data-act="mesver" data-v="${shiftMonth(ym, -1)}">Ver el cierre</button></div>`;
}
function monthCard() {
  const t = today(), now = monthOf(t), S = D().sessions, first = monthOf(P().startDate || t);
  // La primera semana abre en el mes que acaba de cerrar; después, en el mes en curso.
  const auto = +t.slice(8) <= 7 && first < now ? shiftMonth(now, -1) : now;
  const ym = ui.mes && ui.mes >= first && ui.mes <= now ? ui.mes : auto, open = ym === now;
  const a = monthAttendance(S, P(), ym), l = monthLifts(S, ym), w = monthWalk(S, ym), pw = monthWalk(S, shiftMonth(ym, -1));
  const n = l.up.length + l.same.length + l.down.length, pct = a.goal ? Math.round(a.trained / a.goal * 100) : 0;
  const next = shiftMonth(ym, 1), plan = monthPlan(S, P(), open ? ym : next);
  const left = open ? Math.max(0, a.goal - a.trained) : 0, days = parseYmd(a.to).getDate() - +t.slice(8) + 1;
  const planYm = open ? ym : next, canEdit = planYm === now && (plan.kept || ['days', 'deload', 'rest'].includes(plan.kind));
  const sum = open ? (left ? `Te faltan ${left} para la meta y ${days === 1 ? 'queda 1 día' : `quedan ${days} días`}, contando hoy.` : 'Ya cumpliste la meta del mes.')
    : `Entrenaste ${a.trained} de ${a.goal}, ${a.ok ? 'suficiente para progresar' : 'poco para juzgar tus pesos'}.`;
  return `<div class="card check"><div class="calhead"><button class="ic" data-act="mes" data-v="${shiftMonth(ym, -1)}" ${ym <= first ? 'disabled' : ''} aria-label="Mes anterior">‹</button><h2>${open ? 'Tu mes: ' : 'Cierre de '}${monthName(ym)}</h2><button class="ic" data-act="mes" data-v="${next}" ${open ? 'disabled' : ''} aria-label="Mes siguiente">›</button></div>
    <div class="kpi"><div><small>Entrenamientos</small><b class="g">${a.trained} de ${a.goal}</b></div>${isHome() && l.gain === null ? '' : `<div class="rt"><small>Fuerza este mes</small><b class="${l.gain > 0 ? 'g' : ''}">${l.gain === null ? '—' : (l.gain > 0 ? '+' : '') + l.gain + ' %'}</b></div>`}</div>
    <div class="meter" role="img" aria-label="${pct} % de la meta del mes"><i style="width:${Math.min(100, pct)}%"></i></div>
    <p class="hint">${sum}</p>
    ${n ? `<p class="hint">Subieron ${l.up.length} de ${n} ejercicios.${a.ok && l.stalled.length ? ` Estancados: ${names(l.stalled.slice(0, 4))}${l.stalled.length > 4 ? ` y ${l.stalled.length - 4} más` : ''}.` : ''}</p>` : isHome() ? '' : '<p class="hint">La fuerza aparece cuando repitas un ejercicio con peso y reps.</p>'}
    ${w.min || w.kcal ? `<p class="hint">Caminata: ${[w.min && w.min + ' min', w.kcal && w.kcal + ' kcal', w.pulse && 'pulso ' + w.pulse + (pw.pulse ? ` (${monthName(shiftMonth(ym, -1))}: ${pw.pulse})` : '')].filter(Boolean).join(' · ')}.${w.pulse ? ' Con la misma inclinación y velocidad, un pulso más bajo es mejor condición.' : w.kcal ? ' Las calorías son un estimado de la máquina.' : ''}</p>` : ''}
    ${plan.kind !== 'none' ? `<div class="note blue"><b>${open ? 'Ajuste de este mes' : 'Ajuste para ' + monthName(next)}</b>${planText(plan, planYm)}${canEdit ? `<br><button class="linkbtn" data-act="meskeep" data-v="${planYm}">${plan.kept ? 'Aplicar el ajuste' : 'No aplicar este ajuste'}</button>` : ''}</div>`
      : open ? `<p class="hint">El mes cierra solo el 1 de ${monthName(next)} y ajusta tu plan.</p>` : '<p class="hint">Muy pocos días de registro para ajustar el plan.</p>'}</div>`;
}
// ¿Voy bien? Junta el avance de los ejercicios con las medidas del cuerpo.
function checkCard() {
  const t = today(), c = progressCheck(D().sessions, P().body, t), n = Object.keys(EX_BY_ID).length, { up, same, down, pending } = c.lifts;
  const cause = { fuerza: `menos de ${GOAL.lifts} ejercicios suben`, medidas: 'brazo y muslo casi no crecen', cintura: 'la cintura subió más de 1 cm' };
  const msg = {
    early: ['blue', c.week ? `Semana ${c.week}: aún es pronto` : 'Aún no empiezas', `El veredicto sale después de ${GOAL.weeks} semanas. Mientras tanto, busca que cada vez más ejercicios suban.`],
    missing: ['warn', 'Faltan medidas', `${up.length >= GOAL.lifts ? 'La fuerza va bien. ' : ''}Para el veredicto necesito cintura y brazo o muslo, medidos dos veces con al menos 4 semanas de diferencia.`],
    good: ['good', 'Vas bien', 'Suben tus pesos y tus medidas, con la cintura estable. No cambies nada.'],
    adjust: ['warn', 'Toca ajustar', 'Motivo: ' + c.why.map(x => cause[x]).join('; ') + '.']
  }[c.kind];
  const b = c.body, sign = x => (x > 0 ? '+' : '') + x;
  return `<div class="card check"><h2>¿Voy bien?</h2>
    <div class="note ${msg[0]}"><b>${msg[1]}</b>${msg[2]}</div>
    <div class="kpi"><div><small>Ejercicios que suben</small><b class="g">${up.length} de ${n}</b></div><div class="rt"><small>Meta</small><b>${GOAL.lifts}</b></div></div>
    <div class="meter" role="img" aria-label="${up.length} de ${n} ejercicios suben"><i style="width:${Math.round(up.length / n * 100)}%"></i></div>
    ${down.length ? `<p class="hint">Bajaron: ${names(down)}.</p>` : ''}${same.length ? `<p class="hint">Sin cambio: ${names(same)}.</p>` : ''}
    ${pending.length ? `<p class="hint">${pending.length === 1 ? '1 ejercicio necesita' : pending.length + ' ejercicios necesitan'} un segundo registro para comparar.</p>` : ''}
    <div class="body4">${BODY.map(([k, l, u]) => { const m = b.change[k]; return `<div><small>${l}</small><b>${m ? m.last + ' ' + u : '—'}</b><small>${m && m.days ? sign(m.diff) + ' ' + u : '&nbsp;'}</small></div>`; }).join('')}</div>
    <details class="ficha" ${b.due ? 'open' : ''}><summary>${b.due ? 'Anota tus medidas de hoy' : 'Corregir o agregar medidas'}</summary>
      <p class="hint">En ayunas y siempre en el mismo punto: brazo flexionado, muslo a la mitad, cintura en el ombligo.</p>
      <div class="grid2 bodyin">${BODY.map(([k, l, u]) => `<label class="fld">${l} (${u})<input data-body="${k}" value="${esc(((P().body || {})[t] || {})[k])}" inputmode="decimal"></label>`).join('')}</div>
      <button class="cta" data-act="savebody">Guardar medidas</button></details>
    ${b.last ? `<p class="hint">Última medición: ${shortDate(b.last)}. ${b.due ? 'Ya toca medir otra vez.' : 'Siguiente: ' + shortDate(b.next) + '.'}</p>` : ''}</div>`;
}
function saveBody() {
  const m = {};
  for (const [k, l, u, lo, hi] of BODY) {
    const v = document.querySelector(`[data-body="${k}"]`).value.trim().replace(',', '.');
    if (!v) continue;
    if (!(+v >= lo && +v <= hi)) return toast(`Revisa ${l.toLowerCase()}: debe estar entre ${lo} y ${hi} ${u}`, 'bad');
    m[k] = +v;
  }
  if (!Object.keys(m).length) return toast('Escribe al menos una medida', 'bad');
  store.saveProfile({ body: { ...P().body, [today()]: m } });
  toast('Medidas guardadas');
}

function viewProgreso() {
  if (isHome()) return viewProgresoCasa();
  const recs = Object.keys(EX_BY_ID).filter(id => lastRecord(D().sessions, id, D().seeds));
  const ex = ui.prog && recs.includes(ui.prog) ? ui.prog : recs[0];
  const cyc = cycleInfo(D().sessions);
  const hist = sessionList(D().sessions, 'gym').filter(counted).reverse();
  const chart = ex ? exChart(ex) : '<p class="hint">Cuando registres pesos verás aquí tu avance por ejercicio.</p>';
  return `<section class="screen"><div class="scroll pad col"><h1 class="title">Progreso</h1>
    ${monthCard()}
    ${recs.length ? `<div class="pills scrollx">${recs.map(id => `<button class="pill ${id === ex ? 'on' : ''}" data-act="prog" data-v="${id}">${esc(EX_BY_ID[id].n)}</button>`).join('')}</div>` : ''}
    ${chart}
    ${checkCard()}
    ${cycleCard()}
    <h2>Historial</h2><div class="hist">${hist.length ? hist.slice(0, 40).map(s => `<div><b>${shortDate(s.date)}</b><span>${esc(GYM_DAYS[s.dayIdx].name)}</span><em>${cyc.bySession[s.id] ? 'Ciclo ' + cyc.bySession[s.id] : 'Solo caminata'}</em></div>`).join('') : '<p class="hint">Aún no hay entrenamientos.</p>'}</div>
  </div>${nav('progreso')}</section>`;
}
function viewProgresoCasa() {
  const done = sessionList(D().sessions, 'casa').filter(s => s.finished).reverse();
  const t = today(), weeks = [];
  for (let w = 5; w >= 0; w--) { const mon = addDays(addDays(t, -weekdayIdx(t)), -7 * w), sun = addDays(mon, 6); weeks.push({ mon, min: done.filter(s => s.date >= mon && s.date <= sun).reduce((n, s) => n + HOME_SESSIONS[s.key].min, 0) }); }
  const mx = Math.max(60, ...weeks.map(w => w.min));
  return `<section class="screen"><div class="scroll pad col"><h1 class="title">Progreso</h1>
    ${monthCard()}
    <div class="card"><div class="kpi"><div><small>Minutos esta semana</small><b class="g">${weeks[5].min}</b></div><div class="rt"><small>Meta OMS</small><b>150</b></div></div>
    <div class="bars">${weeks.map(w => `<div><i style="height:${Math.round(w.min / mx * 100)}%"></i><small>${parseYmd(w.mon).getDate()}/${parseYmd(w.mon).getMonth() + 1}</small></div>`).join('')}</div></div>
    <h2>Historial</h2><div class="hist">${done.length ? done.slice(0, 40).map(s => `<div><b>${shortDate(s.date)}</b><span>${esc(HOME_SESSIONS[s.key].name)}</span><em>${({ facil: 'Fácil', bien: 'Bien', duro: 'Duro' })[s.feel] || ''}</em></div>`).join('') : '<p class="hint">Aún no hay sesiones.</p>'}</div>
  </div>${nav('progreso')}</section>`;
}

// ---------- Render y eventos ----------
let ready = false, drawnUid = null; // hasta saber si hay sesión guardada no se muestra el login
const uid = () => (store.currentUser() || {}).uid || null;
function render() {
  if (!ready) return;
  drawnUid = uid();
  const app = $('#app');
  const needLogin = store.cloudEnabled && !store.currentUser() && !ui.skipLogin;
  let html;
  if (needLogin) html = viewLogin();
  else if (!D().profile || ui.view === 'perfil') html = viewPerfil();
  else if (ui.view === 'sesion') html = viewSesion();
  else if (ui.view === 'progreso') html = viewProgreso();
  else html = viewInicio();
  app.innerHTML = html;
  document.body.classList.toggle('casa', isHome());
  const fk = needLogin ? null : fondoKey();
  showFondo(fk, fondoArt(fk));
}

document.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-act]'); if (!b) return;
  const v = b.dataset.v, act = b.dataset.act, d = ui.draft;
  if (d) document.querySelectorAll('[data-f]').forEach(i => { d[i.dataset.f] = i.value.trim(); }); // no perder lo escrito al cambiar opciones
  switch (act) {
    case 'go': timerHide(); ui.draft = null; ui.fondoOpen = false; return go(v);
    case 'signin': try { await store.signIn(); } catch (e) { toast('No se pudo entrar: ' + (e.code || e.message), 'bad'); } return;
    case 'skiplogin': ui.skipLogin = true; localStorage.setItem('v2:skip', '1'); return render();
    case 'signout': if (confirm('¿Cerrar sesión en este teléfono?')) { await store.signOutUser(); ui.skipLogin = false; localStorage.removeItem('v2:skip'); ui.draft = null; render(); } return;
    case 'place': ui.draft = switchPlace(d, v); return render();
    case 'where': if ((v === 'casa') !== isHome()) store.saveProfile(switchPlace(P(), v)); return;
    case 'goal': d.goal = v; return render();
    case 'equip': d.equipment = (d.equipment || []).includes(v) ? d.equipment.filter(x => x !== v) : [...(d.equipment || []), v]; return render();
    case 'perweek': d.daysPerWeek = +v; return render();
    case 'saveprofile': {
      document.querySelectorAll('[data-f]').forEach(i => { d[i.dataset.f] = i.value.trim(); });
      if (!d.place) return toast('Elige dónde entrenas: gimnasio o casa', 'bad');
      delete d.body; delete d.monthKeep; // se guardan desde Progreso; el borrador puede traer una copia vieja
      store.saveProfile(d); ui.draft = null; toast('Perfil guardado'); return go('inicio');
    }
    case 'calmove': { const t = parseYmd(today()); let [y, m] = ui.cal || [t.getFullYear(), t.getMonth()]; m += +v; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } ui.cal = [y, m]; return render(); }
    case 'calsel': ui.sel = v; return render();
    case 'startgym': ensureGymSession(+v, b.dataset.date); return go('sesion');
    case 'starthome': ensureHomeSession(v); return go('sesion');
    case 'mode': store.savePrefs({ mode: v }); return render();
    case 'rest': store.savePrefs({ rest: +v }); return render();
    case 'set': return toggleSet(b.dataset.ex, +b.dataset.j);
    case 'cardio': { const s = curSession(), w = readWalk(); if (!w) return; s.walk = w; s.cardio = !s.cardio; store.saveSession(s); if (s.cardio) rememberWalk(w); render(); if (s.cardio) { timerHide(); toast('Caminata guardada'); } return; }
    case 'walk': { const w = readWalk(); if (!w) return; tm.dl = 'Caminata terminada'; tm.ds = 'Anota calorías y pulso, y marca el ✓'; return timerShow('Caminata', 'Paso normal, sin correr', (w.min || usualWalk().min) * 60); }
    case 'walkunit': { const s = curSession(), w = readWalk(); if (!w) return; s.walk = { ...w, unit: w.unit === 'mph' ? 'km/h' : 'mph' }; store.saveSession(s); return render(); }
    case 'finish': { const s = curSession(), w = readWalk(); if (!w) return; s.walk = w; if (w.kcal || w.pulse) s.cardio = true; s.finishedAt = Date.now(); store.saveSession(s); timerHide(); toast(`Entrenamiento guardado: ${series(doneSets(s))}`); return go('inicio'); }
    case 'fondo': if (!hasOwnFondo()) return $('#ffile').click(); ui.fondoOpen = !ui.fondoOpen; return render();
    case 'fondopick': return $('#ffile').click();
    case 'fondodel': { const k = fondoKey(); await removeFondo(k); await showFondo(k, fondoArt(k), true); ui.fondoOpen = false; return render(); }
    case 'mes': ui.mes = v; return render();
    case 'mesver': ui.mes = v; return go('progreso');
    case 'meskeep': store.saveProfile({ monthKeep: { ...P().monthKeep, [v]: !(P().monthKeep || {})[v] } }); return;
    case 'savebody': return saveBody();
    case 'prog': ui.prog = v; return render();
    case 'hprev': return homeGoto(ui.homeIdx - 1, false);
    case 'hnext': return homeGoto(ui.homeIdx + 1, !ui.homePaused);
    case 'hplay': {
      const s = curSession(), cur = homeFlat(s.key)[ui.homeIdx];
      if (!cur.m[1]) return homeGoto(ui.homeIdx + 1, true);
      if (ui.homePaused) { ui.homePaused = false; ui.homeEnd = Date.now() + (ui.homeLeft ?? cur.m[1]) * 1000; clearInterval(ht.iv); ht.iv = setInterval(homeTick, 250); }
      else { ui.homePaused = true; }
      return render();
    }
    case 'feel': { const s = curSession(); s.feel = v; s.finished = true; s.finishedAt = Date.now(); store.saveSession(s); clearInterval(ht.iv); toast('Sesión guardada'); return go('inicio'); }
  }
});

$('#ffile').addEventListener('change', async ev => {
  const f = ev.target.files[0], k = fondoKey(); ev.target.value = '';
  if (!f || !k) return;
  try { await setFondo(k, f); await showFondo(k, fondoArt(k), true); ui.fondoOpen = false; render(); toast('Fondo guardado en este teléfono'); }
  catch (e) { console.warn(e); toast('No se pudo usar esa imagen', 'bad'); }
});

// Peso y reps se guardan mientras escribes (antes no hacían nada).
let saveT = 0, walkT = 0;
document.addEventListener('input', ev => {
  const i = ev.target.closest('[data-in]'); if (!i) return;
  if (i.dataset.in === 'walk') {
    const s = curSession(); clearTimeout(walkT);
    walkT = setTimeout(() => { const w = ui.view === 'sesion' && curSession() === s && readWalk(); if (w) { s.walk = w; store.saveSession(s); } }, 700);
    return;
  }
  clearTimeout(saveT);
  const { ex, j } = i.dataset, f = i.dataset.in, val = i.value.trim().replace(',', '.');
  saveT = setTimeout(() => { setField(ex, +j, f, val); const r = i.closest('.setrow'); r && r.classList.add('saved'); setTimeout(() => r && r.classList.remove('saved'), 900); }, 400);
});

$('#tstop').onclick = timerHide;
$('#tadd').onclick = () => { tm.end += 30000; };

// Pantalla encendida mientras entrenas.
let wl = null;
const keepOn = async () => { try { if (navigator.wakeLock && document.visibilityState === 'visible') wl = await navigator.wakeLock.request('screen'); } catch {} };
addEventListener('click', () => { if (!wl || wl.released) keepOn(); });
document.addEventListener('visibilitychange', () => { wl = null; if (document.visibilityState === 'visible') { keepOn(); if (ui.view !== 'sesion') render(); } });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

store.onChange(() => {
  const changed = uid() !== drawnUid;
  if (changed) ui.draft = null;
  if (!changed && (ui.view === 'sesion' || ui.draft)) return; // no interrumpir un entrenamiento ni lo que se está escribiendo
  render();
});
ui.view = location.hash.slice(1) || 'inicio';
if (ui.view === 'sesion') ui.view = 'inicio';
store.init().then(() => {
  ready = true;
  render();
  if (D().v1 && !localStorage.getItem('v2:v1-toast')) { localStorage.setItem('v2:v1-toast', '1'); toast('Tus entrenamientos anteriores ya están en tu historial'); }
}).catch(e => { console.error(e); $('#app').innerHTML = '<p class="pad">No se pudo iniciar. Revisa tu conexión y vuelve a abrir.</p>'; });

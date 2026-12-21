import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextGymDay, absence, suggestion, lastRecord, migrateV1, monthGrid, nextHomeKey, weekPlan, switchPlace, dayStatus, cycleInfo, exerciseHistory } from '../js/logic.js';
import { EX_BY_ID } from '../js/data.js';

const S = (id, date, dayIdx, sets = { Leg_Press: [{ w: 270, r: 10, done: true }] }) => ({ id, plan: 'gym', date, dayIdx, sets, startedAt: 1 });

test('el ciclo sigue en secuencia sin importar el día de la semana', () => {
  assert.equal(nextGymDay({}, '2026-12-11'), 0);
  assert.equal(nextGymDay({ a: S('a', '2026-12-07', 0) }, '2026-12-11'), 1);
  assert.equal(nextGymDay({ a: S('a', '2026-12-07', 4) }, '2026-12-11'), 0);
  // sesión vacía no cuenta
  assert.equal(nextGymDay({ a: S('a', '2026-12-07', 2, {}) }, '2026-12-11'), 0);
  // si ya empezaste hoy, se queda el mismo día
  assert.equal(nextGymDay({ a: S('a', '2026-12-07', 0), b: S('b', '2026-12-11', 1, {}) }, '2026-12-11'), 1);
});

test('ausencias: normal hasta 6 días de descanso, 90 % de 7 a 13, 80 % desde 14', () => {
  const ss = d => ({ a: S('a', d, 0) });
  assert.equal(absence(ss('2026-12-07'), 'gym', '2026-12-11').level, 'normal');
  assert.equal(absence(ss('2026-12-04'), 'gym', '2026-12-11').level, 'normal'); // 6 de descanso
  assert.equal(absence(ss('2026-12-03'), 'gym', '2026-12-11').level, 'reduce'); // 7
  assert.equal(absence(ss('2026-11-26'), 'gym', '2026-12-11').level, 'reentry'); // 14
  assert.equal(absence({}, 'gym', '2026-12-11').level, 'first');
});

test('progresión: sube con 10 reps, mantiene con 6–9, baja con menos de 6', () => {
  const ex = EX_BY_ID.Leg_Press;
  assert.equal(suggestion({ w: 270, r: 10 }, ex, { factor: 1 }).w, 280);
  assert.equal(suggestion({ w: 270, r: 8 }, ex, { factor: 1 }).w, 270);
  assert.equal(suggestion({ w: 270, r: 5 }, ex, { factor: 1 }).w, 245);
  assert.equal(suggestion({ w: 270, r: 10 }, ex, { factor: 0.9 }).w, 245);
  assert.equal(suggestion({ w: 10, r: 10 }, EX_BY_ID.Side_Lateral_Raise, { factor: 1 }).w, 12.5);
  assert.equal(suggestion(null, ex, { factor: 1 }).kind, 'new');
});

test('último registro usa la última serie marcada con peso, o la semilla migrada', () => {
  const ss = { a: S('a', '2026-12-01', 1, { Leg_Press: [{ w: 260, r: 10, done: true }, { w: 270, r: 9, done: true }, null] }) };
  assert.deepEqual([lastRecord(ss, 'Leg_Press').w, lastRecord(ss, 'Leg_Press').r], [270, 9]);
  assert.equal(lastRecord({}, 'Leg_Press', { Leg_Press: { w: 250 } }).w, 250);
  assert.equal(lastRecord({}, 'Leg_Press', {}), null);
});

test('migración v1: series por fecha y último peso', () => {
  const { sessions, seeds } = migrateV1([
    ['sets-lunes-2026-12-7', JSON.stringify({ lunes0: [1, 2, 3], lunes1: [], lunesw: [1] })],
    ['sets-martes-2026-12-1', JSON.stringify({ martes0: [] })],
    ['w-lunes0', '150'], ['w-martes0', 'abc'], ['rest', '90']
  ]);
  const s = Object.values(sessions);
  assert.equal(s.length, 1);
  assert.equal(s[0].date, '2026-12-07');
  assert.equal(s[0].dayIdx, 0);
  assert.equal(s[0].cardio, true);
  assert.equal(s[0].sets.Machine_Bench_Press.filter(Boolean).length, 3);
  assert.deepEqual(seeds, { Machine_Bench_Press: { w: 150 } });
});

test('calendario sin días fijos: descansos de la semana primero, luego faltas', () => {
  const ss = { a: S('a', '2026-12-07', 0) };
  const g = monthGrid(ss, 'gym', { daysPerWeek: 5, startDate: '2026-12-01' }, 2026, 11, '2026-12-11');
  const at = d => g.find(c => c && c.d === d).st;
  // semana 7–13: entrenó lunes; martes y miércoles son sus 2 descansos; jueves falta
  assert.equal(at(7), 'done'); assert.equal(at(8), 'rest'); assert.equal(at(9), 'rest'); assert.equal(at(10), 'miss');
  assert.equal(at(11), 'today'); assert.equal(at(14), 'future');
  // semana 1–6 sin entrenar: 2 descansos y luego faltas
  assert.equal(at(1), 'rest'); assert.equal(at(2), 'rest'); assert.equal(at(3), 'miss');
  assert.equal(g[0], null); // 1 de dic 2026 es martes
});

test('plan de la semana reparte lo que falta con descansos intercalados', () => {
  const ss = { a: S('a', '2026-12-07', 0) };
  const w = weekPlan(ss, 'gym', { daysPerWeek: 5, startDate: '2026-12-01' }, '2026-12-11');
  // faltan 4 sesiones y quedan 3 días (vie, sáb, dom): entrenar los 3
  assert.deepEqual(w.filter(d => d.train).map(d => d.date), ['2026-12-11', '2026-12-12', '2026-12-13']);
  const w2 = weekPlan({}, 'gym', { daysPerWeek: 3, startDate: '2026-12-01' }, '2026-12-07');
  assert.deepEqual(w2.filter(d => d.train).map(d => d.date), ['2026-12-07', '2026-12-09', '2026-12-11']);
});

test('casa: ciclo de 5 días alterna aeróbicos y caminata', () => {
  assert.deepEqual(nextHomeKey({}, '2026-12-11', 5), { key: 'A', pos: 0 });
  const ss = { a: { id: 'a', plan: 'casa', date: '2026-12-10', key: 'A', pos: 0, finished: true } };
  assert.deepEqual(nextHomeKey(ss, '2026-12-11', 5), { key: 'W', pos: 1 });
});

test('cambiar entre gimnasio y casa conserva objetivo y equipo de cada lugar', () => {
  const gym = { name: 'A', place: 'gym', goal: 'Fuerza', equipment: ['Barra'], daysPerWeek: 4 };
  const casa = switchPlace(gym, 'casa');
  assert.equal(casa.place, 'casa'); assert.equal(casa.goal, 'Bajar grasa'); assert.deepEqual(casa.equipment, []);
  const back = switchPlace({ ...casa, equipment: ['Ligas'] }, 'gym');
  assert.equal(back.goal, 'Fuerza'); assert.deepEqual(back.equipment, ['Barra']); assert.equal(back.daysPerWeek, 4);
  assert.deepEqual(switchPlace(back, 'casa').equipment, ['Ligas']);
});

test('la asistencia suma gimnasio y casa', () => {
  const sessions = {
    a: { id: 'a', plan: 'gym', date: '2026-12-14', dayIdx: 0, sets: { x: [{ done: true }] } },
    b: { id: 'b', plan: 'casa', date: '2026-12-15', key: 'A', finished: true }
  };
  const st = dayStatus(sessions, null, { daysPerWeek: 7, startDate: '2026-12-14' }, '2026-12-17');
  assert.deepEqual(['2026-12-14', '2026-12-15', '2026-12-16'].map(st), ['done', 'done', 'miss']);
});

const hist = (...idx) => Object.fromEntries(idx.map((d, i) => { const id = 's' + i; return [id, S(id, '2026-12-' + String(i + 1).padStart(2, '0'), d)]; }));

test('ciclo: se completa con las 5 rutinas, en cualquier orden y fecha', () => {
  assert.equal(cycleInfo({}).n, 1);
  const four = cycleInfo(hist(0, 1, 3, 4));
  assert.deepEqual([four.n, four.done.size, four.completed.length], [1, 4, 0]);
  const five = cycleInfo(hist(0, 1, 3, 4, 2));
  assert.deepEqual([five.n, five.done.size], [2, 0]);
  assert.deepEqual(five.completed, [{ n: 1, date: '2026-12-05' }]);
  assert.equal(cycleInfo(hist(0, 1, 2, 3, 4, 0)).bySession.s5, 2);
});

test('ciclo: repetir una rutina no lo adelanta y la caminata sola no es rutina', () => {
  const rep = cycleInfo(hist(0, 0, 0, 0, 0));
  assert.deepEqual([rep.n, rep.done.size], [1, 1]);
  const walk = { a: S('a', '2026-12-01', 0), b: { ...S('b', '2026-12-02', 1, {}), cardio: true } };
  assert.equal(cycleInfo(walk).done.size, 1);
  assert.equal(nextGymDay(walk, '2026-12-03'), 1);
});

test('la rutina que toca recupera la que falta en el ciclo', () => {
  assert.equal(nextGymDay(hist(0, 1, 3), '2026-12-11'), 4);
  assert.equal(nextGymDay(hist(0, 1, 3, 4), '2026-12-11'), 2);
  assert.equal(nextGymDay(hist(0, 1, 3, 4, 2), '2026-12-11'), 3);
});

test('historial por ejercicio trae el ciclo de cada registro', () => {
  const h = exerciseHistory(hist(1, 0, 2, 3, 4, 1), 'Leg_Press').filter((_, i, a) => i === 0 || i === a.length - 1);
  assert.deepEqual(h.map(x => [x.w, x.r, x.cycle]), [[270, 10, 1], [270, 10, 2]]);
});

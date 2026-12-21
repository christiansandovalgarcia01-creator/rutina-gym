// Almacenamiento: siempre local primero (funciona sin señal) y, con cuenta, sincroniza a Firestore.
// Estructura en la nube: users/{uid}/meta/profile  y  users/{uid}/sessions/{id}
import { FIREBASE_CONFIG } from './config.js';
import { migrateV1, ymd } from './logic.js';

const LS = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};
const keyFor = uid => 'v2:' + (uid || 'local');
const empty = () => ({ profile: null, sessions: {}, seeds: {}, prefs: { rest: 90, mode: 'ej', walkMin: 10 } });

let fb = null, auth = null, db = null, user = null, data = empty(), listeners = new Set();
export const cloudEnabled = !!FIREBASE_CONFIG;
export const currentUser = () => user;
export const get = () => data;
export const onChange = fn => (listeners.add(fn), () => listeners.delete(fn));
const emit = () => listeners.forEach(fn => fn(data));

function loadLocal(uid) {
  try { return Object.assign(empty(), JSON.parse(LS.get(keyFor(uid)) || 'null') || {}); } catch { return empty(); }
}
function saveLocal() { LS.set(keyFor(user && user.uid), JSON.stringify(data)); }

// Lee lo que la versión 1 dejó en este teléfono. No borra nada de v1.
function v1Entries() {
  const out = [];
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^(sets-|w-)/.test(k)) out.push([k, localStorage.getItem(k)]); } } catch {}
  return out;
}
function v1Prefs() { return { rest: +LS.get('rest') || 90, mode: LS.get('mode') || 'ej', walkMin: +LS.get('walk-min') || 10 }; }

// Importa v1 a los datos actuales una sola vez por teléfono (marca v2:v1-imported).
function importV1Once() {
  if (LS.get('v2:v1-imported')) return false;
  const { sessions, seeds } = migrateV1(v1Entries());
  LS.set('v2:v1-imported', '1');
  if (!Object.keys(sessions).length && !Object.keys(seeds).length) return false;
  data.sessions = Object.assign({}, sessions, data.sessions);
  data.seeds = Object.assign({}, seeds, data.seeds);
  data.prefs = Object.assign(v1Prefs(), data.prefs);
  data.v1 = true;
  return true;
}

export async function init() {
  data = loadLocal(null);
  importV1Once();
  saveLocal();
  if (!cloudEnabled) { emit(); return { mode: 'local' }; }
  fb = await import('../vendor/firebase.js');
  const app = fb.initializeApp(FIREBASE_CONFIG);
  auth = fb.getAuth(app);
  db = fb.initializeFirestore(app, { localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) });
  return new Promise(resolve => {
    let first = true;
    fb.onAuthStateChanged(auth, async u => {
      // Google solo se pide una vez: Firebase guarda la sesión en el teléfono y aquí llega ya abierta.
      user = u || null;
      data = loadLocal(user && user.uid);
      if (user) {
        keepStorage();
        const sync = attach(user);
        // Con perfil en este teléfono se abre de inmediato y la nube se pone al día por detrás.
        if (data.profile) sync.then(emit); else await sync;
        if ((user && user.uid) !== u.uid) return; // cambió la cuenta mientras se leía la nube
      }
      emit();
      if (first) { first = false; resolve({ mode: 'cloud', user }); }
    });
  });
}

// Pide al navegador que no borre los datos (ni la sesión) cuando falte espacio.
function keepStorage() {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch {}
}

async function attach(u) {
  const phone = loadLocal(null), edits = profileEdits;
  const same = () => user && user.uid === u.uid;
  try {
    const [p, ss] = await Promise.all([
      fb.getDoc(fb.doc(db, 'users', u.uid, 'meta', 'profile')),
      fb.getDocs(fb.collection(db, 'users', u.uid, 'sessions'))
    ]);
    if (!same()) return;
    if (p.exists() && edits === profileEdits) { const v = p.data(); data.profile = v.profile || data.profile; data.seeds = Object.assign({}, data.seeds, v.seeds); data.prefs = Object.assign({}, data.prefs, v.prefs); }
    ss.forEach(d => { const s = d.data(); const mine = data.sessions[s.id]; if (!mine || (s.updatedAt || 0) >= (mine.updatedAt || 0)) data.sessions[s.id] = s; });
  } catch (e) { console.warn('sin conexión: usando copia local', e); }
  if (!same()) return;
  // Primer inicio de sesión en este teléfono: lo que se usó sin cuenta pasa a la cuenta.
  const claimKey = 'v2:claimed';
  if (!LS.get(claimKey) && (Object.keys(phone.sessions).length || phone.profile)) {
    data.sessions = Object.assign({}, phone.sessions, data.sessions);
    data.seeds = Object.assign({}, phone.seeds, data.seeds);
    if (!data.profile && phone.profile) data.profile = phone.profile;
    data.prefs = Object.assign({}, phone.prefs, data.prefs);
    LS.set(claimKey, u.uid);
    await pushAll();
    if (!same()) return;
  }
  if (data.profile && !data.profile.name && u.displayName) data.profile.name = u.displayName.split(' ')[0];
  saveLocal();
}

async function pushAll() {
  if (!db || !user) return;
  try {
    const b = fb.writeBatch(db);
    b.set(fb.doc(db, 'users', user.uid, 'meta', 'profile'), { profile: data.profile, seeds: data.seeds, prefs: data.prefs });
    Object.values(data.sessions).slice(0, 450).forEach(s => b.set(fb.doc(db, 'users', user.uid, 'sessions', s.id), s));
    await b.commit();
  } catch (e) { console.warn(e); }
}

// ---- Escrituras ----
const clean = o => JSON.parse(JSON.stringify(o)); // Firestore no acepta undefined
let profileEdits = 0; // si el perfil cambia mientras se lee la nube, gana lo que se acaba de elegir
function pushProfile() {
  profileEdits++;
  if (db && user) fb.setDoc(fb.doc(db, 'users', user.uid, 'meta', 'profile'), clean({ profile: data.profile, seeds: data.seeds, prefs: data.prefs })).catch(e => console.warn(e));
}
export function saveProfile(profile) {
  data.profile = Object.assign({}, data.profile, profile);
  if (!data.profile.startDate) {
    // Con historial previo, el calendario cuenta faltas desde el primer entrenamiento.
    const first = Object.values(data.sessions).map(x => x.date).sort()[0];
    data.profile.startDate = first || ymd(new Date());
  }
  saveLocal(); pushProfile(); emit();
}
export function savePrefs(p) { data.prefs = Object.assign({}, data.prefs, p); saveLocal(); pushProfile(); }
export function saveSession(s) {
  s.updatedAt = Date.now();
  data.sessions[s.id] = s;
  saveLocal();
  if (db && user) fb.setDoc(fb.doc(db, 'users', user.uid, 'sessions', s.id), clean(s)).catch(e => console.warn(e));
  emit();
  return s;
}

// ---- Cuenta ----
export async function signIn() {
  const p = new fb.GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  try { await fb.signInWithPopup(auth, p); }
  catch (e) {
    // Sin signInWithRedirect: con la app en github.io y el login en firebaseapp.com, los navegadores
    // actuales pierden la sesión al volver y pedirían la cuenta una y otra vez.
    if (/popup-blocked|operation-not-supported/.test(e.code || '')) throw new Error('permite ventanas emergentes o abre la app en Chrome');
    if (!/popup-closed|cancelled-popup/.test(e.code || '')) throw e;
  }
}
export async function signOutUser() { if (auth) await fb.signOut(auth); }

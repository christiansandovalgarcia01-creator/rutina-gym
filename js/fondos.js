// Fondo por rutina: una imagen que el usuario elige de su galería.
// Vive solo en IndexedDB de este teléfono: no se sube a Firebase ni al repositorio.
const DB = 'rutina-fondos', ST = 'fondos', MAX = 1600;
let opening = null;
const open = () => opening ||= new Promise((ok, no) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(ST);
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { opening = null; no(r.error); };
});
async function run(mode, fn) {
  const db = await open();
  return new Promise((ok, no) => {
    const t = db.transaction(ST, mode), q = fn(t.objectStore(ST));
    t.oncomplete = () => ok(q.result);
    t.onerror = t.onabort = () => no(t.error);
  });
}

// Reduce la foto antes de guardarla: una de cámara pesa varios MB.
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('imagen no válida')), 'image/jpeg', 0.85));
}

export async function setFondo(key, file) { const b = await shrink(file); await run('readwrite', s => s.put(b, key)); }
export const removeFondo = key => run('readwrite', s => s.delete(key));

// Pinta el fondo de `key` (null = ninguno): el del usuario o, si no hay, `fallback` (arte de la app).
let shown = null, url = '', turn = 0;
export const hasOwnFondo = () => !!url;
export async function showFondo(key, fallback = '', force = false) {
  if (key === shown && !force) return;
  shown = key;
  const mine = ++turn;
  let blob = null;
  try { blob = key ? await run('readonly', s => s.get(key)) : null; } catch (e) { console.warn('sin fondos', e); }
  if (mine !== turn) return; // ya se pidió otro fondo mientras cargaba
  if (url) URL.revokeObjectURL(url);
  url = blob ? URL.createObjectURL(blob) : '';
  const src = url || (key ? fallback : '');
  document.getElementById('fondo').style.backgroundImage = src ? `url("${src}")` : '';
  document.body.classList.toggle('confondo', !!src);
}

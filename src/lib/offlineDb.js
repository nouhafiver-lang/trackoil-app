// IndexedDB — stockage local réel pour le mode hors connexion.
const DB_NAME = "trackoil_offline";
const DB_VERSION = 1;

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("queue")) db.createObjectStore("queue", { keyPath: "op_id" });
      if (!db.objectStoreNames.contains("cache")) db.createObjectStore("cache", { keyPath: "key" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(store, mode, fn) {
  return openDb().then(db => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const req = fn(s);
    t.oncomplete = () => resolve(req?.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

export function enqueue(op) {
  return tx("queue", "readwrite", s => s.put(op));
}
export function getQueue() {
  return tx("queue", "readonly", s => s.getAll()).then(r => r || []);
}
export function updateQueue(op) {
  return tx("queue", "readwrite", s => s.put(op));
}
export function removeQueue(opId) {
  return tx("queue", "readwrite", s => s.delete(opId));
}
export function clearQueue() {
  return tx("queue", "readwrite", s => s.clear());
}
export function cacheSet(key, value) {
  return tx("cache", "readwrite", s => s.put({ key, value, cached_at: new Date().toISOString() }));
}
export function cacheGet(key) {
  return tx("cache", "readonly", s => s.get(key)).then(row => (row ? row.value : null));
}
export function cacheMeta(key) {
  return tx("cache", "readonly", s => s.get(key)).then(row => (row ? { cached_at: row.cached_at } : null));
}
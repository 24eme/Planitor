const DB_NAME = 'planitor'
const DB_VERSION = 1
const STORE_PLANIMAGE = 'planImages'

let dbPromise = null

function openDB() {
  if (dbPromise) {
    return dbPromise;
  }
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_PLANIMAGE)) {
        db.createObjectStore(STORE_PLANIMAGE);
      }
    }
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
    req.onblocked = () => {
      dbPromise = null;
      reject(new Error('IndexedDB bloquée'));
    };
  })
  return dbPromise;
}

function wrapRequest(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  })
}

export async function putPlanImage(planId, blob) {
  const db = await openDB();
  const tx = db.transaction(STORE_PLANIMAGE, 'readwrite');
  tx.objectStore(STORE_PLANIMAGE).put(blob, planId);
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  })
}

export async function getPlanImage(planId) {
  const db = await openDB();
  return wrapRequest(db.transaction(STORE_PLANIMAGE, 'readonly').objectStore(STORE_PLANIMAGE).get(planId));
}

export async function deletePlanImages(planId) {
  if (! planId) {
    throw new Error("deletePlanImages : planId null");
  }
  const db = await openDB();
  const tx = db.transaction(STORE_PLANIMAGE, 'readwrite');
  const store = tx.objectStore(STORE_PLANIMAGE);
  const prefix = `${planId}::`;

  const req = store.openCursor();
  req.onsuccess = (e) => {
    const cursor = e.target.result;
    if (!cursor) {
      return;
    }
    if (String(cursor.key).startsWith(prefix)) {
      cursor.delete();
    }
    cursor.continue();
  };

  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function dataURLtoBlob(dataUrl) {
  const [meta, b64] = dataUrl.split(',');
  const mimeMatch = meta.match(/data:([^;]+)/);
  if (!mimeMatch || !b64) {
    throw new Error('dataURL invalide');
  }
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeMatch[1] });
}

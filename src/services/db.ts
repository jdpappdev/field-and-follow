const DB_NAME = 'MinistryAppDB';
const DB_VERSION = 1;

export const STORES = {
  PEOPLE: 'people',
  VISITS: 'visits',
  TERRITORIES: 'territories',
  PHOTOS: 'photos',
} as const;

let dbPromise: Promise<IDBDatabase> | null = null;

export function closeDatabase(): void {
  if (dbPromise) {
    dbPromise.then((db) => db.close()).catch(() => {});
    dbPromise = null;
  }
}

export function getDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is not supported in this environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      const people = db.createObjectStore(STORES.PEOPLE, { keyPath: 'id' });
      people.createIndex('territoryId', 'territoryId');
      people.createIndex('name', 'name');

      const visits = db.createObjectStore(STORES.VISITS, { keyPath: 'id' });
      visits.createIndex('personId', 'personId');
      visits.createIndex('visitedAt', 'visitedAt');

      const territories = db.createObjectStore(STORES.TERRITORIES, { keyPath: 'id' });
      territories.createIndex('name', 'name');

      db.createObjectStore(STORES.PHOTOS, { keyPath: 'id' });

    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      db.onclose = () => {
        dbPromise = null;
      };
      db.onerror = () => {
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error || new Error('Failed to open IndexedDB.'));
    };

    request.onblocked = (event) => {
      console.warn('Database upgrade was blocked. Please close other open tabs/windows of this app.', event);
    };
  });

  return dbPromise;
}

async function withDbRetry<T>(operation: (db: IDBDatabase) => Promise<T>): Promise<T> {
  try {
    const db = await getDatabase();
    if ((db as any).closed) {
      dbPromise = null;
      const freshDb = await getDatabase();
      return await operation(freshDb);
    }
    return await operation(db);
  } catch (err: any) {
    if (err && (err.name === 'InvalidStateError' || err.message?.includes('closing') || err.message?.includes('closed'))) {
      dbPromise = null;
      const freshDb = await getDatabase();
      return await operation(freshDb);
    }
    throw err;
  }
}

export async function getFromStore<T>(storeName: string, id: string): Promise<T | null> {
  return withDbRetry((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(id);

    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  }));
}

export async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  return withDbRetry((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();

    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  }));
}

export async function putInStore<T>(storeName: string, value: T): Promise<void> {
  return withDbRetry((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.put(value);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('Could not save the record.'));
  }));
}

export async function deleteFromStore(storeName: string, id: string): Promise<void> {
  return withDbRetry((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error('Could not delete the record.'));
  }));
}

export async function getByIndex<T>(storeName: string, indexName: string, value: IDBValidKey): Promise<T[]> {
  return withDbRetry((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const index = store.index(indexName);
    const req = index.getAll(value);

    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  }));
}

export async function clearAllStores(): Promise<void> {
  return withDbRetry((db) => {
    const tx = db.transaction([STORES.PEOPLE, STORES.VISITS, STORES.TERRITORIES, STORES.PHOTOS], 'readwrite');
    tx.objectStore(STORES.PEOPLE).clear();
    tx.objectStore(STORES.VISITS).clear();
    tx.objectStore(STORES.TERRITORIES).clear();
    tx.objectStore(STORES.PHOTOS).clear();

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  });
}

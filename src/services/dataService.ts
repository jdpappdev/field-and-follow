import { isVisitDuration } from '../utils/visitHours';
import { isDateKey } from '../utils/dates';
import { compressImage } from './imageCompression';
import {
  Person,
  Visit,
  StandaloneHoursEntry,
  StandaloneHoursInput,
  Territory,
  PhotoAsset,
  BackupData,
  PersonInput,
  VisitInput,
  TerritoryInput,
} from '../types';
import {
  getDatabase,
  getFromStore,
  getAllFromStore,
  putInStore,
  deleteFromStore,
  getByIndex,
  clearAllStores,
  STORES,
} from './db';

// Helper to generate IDs
export function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 9);
}

// Helper to convert any valid stored contact URL into a fully-qualified navigable external URL
export function getExternalUrl(urlStr: string | null | undefined): string {
  if (!urlStr || !urlStr.trim()) return '';
  let trimmed = urlStr.trim();
  const scheme = /^http:\/\//i.test(trimmed) ? 'http' : 'https';

  // Strip duplicate or malformed prefixes like "https://https:", "https:m.me", "http:/m.me", etc.
  while (/^(https?:\/?\/?)+/i.test(trimmed)) {
    trimmed = trimmed.replace(/^(https?:\/?\/?)+/i, '');
  }
  // Strip any leftover leading colons or slashes
  trimmed = trimmed.replace(/^[:/]+/, '');

  if (!trimmed) return '';

  try {
    const parsed = new URL(`${scheme}://${trimmed}`);
    return parsed.href;
  } catch {
    return '';
  }
}

// URL validation helper for Messenger/Contact URL
export function isValidUrl(urlStr: string): boolean {
  if (!urlStr || !urlStr.trim()) return false;
  const trimmed = urlStr.trim();

  // Whitespace is not allowed in URLs
  if (/\s/.test(trimmed)) return false;

  const external = getExternalUrl(trimmed);
  if (!external) return false;

  try {
    const parsed = new URL(external);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.hostname.length > 0 &&
      parsed.hostname.includes('.') &&
      !parsed.hostname.startsWith('.') &&
      !parsed.hostname.endsWith('.')
    );
  } catch {
    return false;
  }
}

// Helper to convert Blob to base64 dataUrl purely for JSON backup export serialization
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.onabort = () => reject(new Error('Reading the photo was interrupted.'));
    reader.readAsDataURL(blob);
  });
}

// Helper to convert base64 dataUrl back into native Blob during JSON backup import
export function dataUrlToBlob(dataUrl: string): Blob {
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.includes(',')) {
    throw new Error('Invalid photo asset: missing base64 data separator.');
  }
  const separator = dataUrl.indexOf(',');
  const mime = /^data:(image\/[\w.+-]+);base64$/i.exec(dataUrl.slice(0, separator))?.[1];
  if (!mime) throw new Error('Invalid photo asset: expected a base64 image.');
  const base64 = dataUrl.slice(separator + 1);
  try {
    const binary = atob(base64.trim());
    const len = binary.length;
    if (len === 0) {
      throw new Error('Photo payload contains zero bytes.');
    }
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to decode photo image payload: ${msg}`);
  }
}

/**
 * Validates the entire backup structure and required record fields before modifying existing data.
 * Throws a descriptive Error if any structure or field is invalid.
 */
export function validateBackupData(data: unknown): BackupData {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Invalid backup file: root must be a JSON object.');
  }

  const raw = data as Record<string, unknown>;

  if (raw.version !== 1 && raw.version !== 2) {
    throw new Error(`Unsupported backup version: ${String(raw.version)}. Expected version 1 or 2.`);
  }
  if (raw.mode !== undefined && raw.mode !== 'personal' && raw.mode !== 'demo') {
    throw new Error('Invalid backup mode.');
  }

  if (typeof raw.exportedAt !== 'string' || !raw.exportedAt.trim()) {
    throw new Error('Invalid backup format: missing or invalid "exportedAt" timestamp.');
  }

  if (!Array.isArray(raw.people)) {
    throw new Error('Invalid backup format: "people" must be an array.');
  }

  if (!Array.isArray(raw.visits)) {
    throw new Error('Invalid backup format: "visits" must be an array.');
  }

  if (raw.version === 2 && !Array.isArray(raw.standaloneHours)) {
    throw new Error('Invalid backup format: "standaloneHours" must be an array.');
  }

  if ((raw.mode !== undefined || raw.territories !== undefined) && !Array.isArray(raw.territories)) {
    throw new Error('Invalid backup format: "territories" must be an array.');
  }

  if ((raw.mode !== undefined || raw.photos !== undefined) && !Array.isArray(raw.photos)) {
    throw new Error('Invalid backup format: "photos" must be an array.');
  }

  const now = new Date().toISOString();
  const exportedAt = String(raw.exportedAt);

  // Validate and normalize people
  const validatedPeople: Person[] = [];
  for (let i = 0; i < raw.people.length; i++) {
    const p = raw.people[i] as Record<string, unknown>;
    if (!p || typeof p !== 'object') {
      throw new Error(`Invalid contact record at index ${i}: not an object.`);
    }
    if (typeof p.id !== 'string' || !p.id.trim()) {
      throw new Error(`Contact at index ${i} is missing a valid "id".`);
    }
    if (typeof p.name !== 'string' || !p.name.trim()) {
      throw new Error(`Contact "${String(p.id)}" is missing a valid "name".`);
    }
    if (p.latitude !== null && p.latitude !== undefined && (typeof p.latitude !== 'number' || isNaN(p.latitude))) {
      throw new Error(`Contact "${String(p.id)}" has invalid "latitude".`);
    }
    if (p.longitude !== null && p.longitude !== undefined && (typeof p.longitude !== 'number' || isNaN(p.longitude))) {
      throw new Error(`Contact "${String(p.id)}" has invalid "longitude".`);
    }
    validatedPeople.push({
      id: String(p.id).trim(),
      name: String(p.name).trim(),
      photoRef: typeof p.photoRef === 'string' && p.photoRef.trim() ? p.photoRef.trim() : null,
      photoDataUrl: typeof p.photoDataUrl === 'string' ? p.photoDataUrl : null,
      latitude: typeof p.latitude === 'number' && !isNaN(p.latitude) ? p.latitude : null,
      longitude: typeof p.longitude === 'number' && !isNaN(p.longitude) ? p.longitude : null,
      territoryId: typeof p.territoryId === 'string' && p.territoryId.trim() ? p.territoryId.trim() : null,
      messengerUrl: typeof p.messengerUrl === 'string' && p.messengerUrl.trim() ? p.messengerUrl.trim() : null,
      createdAt: typeof p.createdAt === 'string' && p.createdAt.trim() ? p.createdAt : exportedAt,
      updatedAt: typeof p.updatedAt === 'string' && p.updatedAt.trim() ? p.updatedAt : now,
    });
  }

  // Validate and normalize visits
  const validatedVisits: Visit[] = [];
  for (let i = 0; i < raw.visits.length; i++) {
    const v = raw.visits[i] as Record<string, unknown>;
    if (!v || typeof v !== 'object') {
      throw new Error(`Invalid visit record at index ${i}: not an object.`);
    }
    if (typeof v.id !== 'string' || !v.id.trim()) {
      throw new Error(`Visit at index ${i} is missing a valid "id".`);
    }
    if (typeof v.personId !== 'string' || !v.personId.trim()) {
      throw new Error(`Visit "${String(v.id)}" is missing a valid "personId".`);
    }
    const visitedAt = typeof v.visitedAt === 'string' ? v.visitedAt.trim() : '';
    if (!isDateKey(visitedAt.split('T')[0]) || !Number.isFinite(Date.parse(visitedAt))) {
      throw new Error(`Visit "${String(v.id)}" is missing a valid "visitedAt" timestamp.`);
    }
    if (v.nextFollowUpDate != null && !isDateKey(v.nextFollowUpDate)) {
      throw new Error(`Visit "${v.id}" has an invalid follow-up date.`);
    }
    if (v.durationMinutes !== undefined && !isVisitDuration(v.durationMinutes)) {
      throw new Error(`Visit "${v.id}" has an invalid duration.`);
    }
    validatedVisits.push({
      id: String(v.id).trim(),
      personId: String(v.personId).trim(),
      visitedAt,
      durationMinutes: isVisitDuration(v.durationMinutes) ? v.durationMinutes : undefined,
      nextFollowUpDate: typeof v.nextFollowUpDate === 'string' ? v.nextFollowUpDate : null,
      remarks: typeof v.remarks === 'string' ? v.remarks : '',
      createdAt: typeof v.createdAt === 'string' && v.createdAt.trim() ? v.createdAt : exportedAt,
      updatedAt: typeof v.updatedAt === 'string' && v.updatedAt.trim() ? v.updatedAt : now,
    });
  }

  // Validate and normalize territories
  const rawTerritories = (raw.territories || []) as unknown[];
  const validatedTerritories: Territory[] = [];
  for (let i = 0; i < rawTerritories.length; i++) {
    const t = rawTerritories[i] as Record<string, unknown>;
    if (!t || typeof t !== 'object') {
      throw new Error(`Invalid territory record at index ${i}: not an object.`);
    }
    if (typeof t.id !== 'string' || !t.id.trim()) {
      throw new Error(`Territory at index ${i} is missing a valid "id".`);
    }
    if (typeof t.name !== 'string' || !t.name.trim()) {
      throw new Error(`Territory "${String(t.id)}" is missing a valid "name".`);
    }
    validatedTerritories.push({
      id: String(t.id).trim(),
      name: String(t.name).trim(),
      createdAt: typeof t.createdAt === 'string' && t.createdAt.trim() ? t.createdAt : exportedAt,
      updatedAt: typeof t.updatedAt === 'string' && t.updatedAt.trim() ? t.updatedAt : now,
    });
  }

  // Validate and normalize photos
  const rawPhotos = (raw.photos || []) as unknown[];
  const validatedPhotos: PhotoAsset[] = [];
  for (let i = 0; i < rawPhotos.length; i++) {
    const ph = rawPhotos[i] as Record<string, unknown>;
    if (!ph || typeof ph !== 'object') {
      throw new Error(`Invalid photo asset at index ${i}: not an object.`);
    }
    if (typeof ph.id !== 'string' || !ph.id.trim()) {
      throw new Error(`Photo at index ${i} is missing a valid "id".`);
    }
    if (typeof ph.mimeType !== 'string' || !ph.mimeType.startsWith('image/')) {
      throw new Error(`Photo "${String(ph.id)}" has an invalid or missing image "mimeType".`);
    }
    if (!ph.blob && (!ph.dataUrl || typeof ph.dataUrl !== 'string')) {
      throw new Error(`Photo "${String(ph.id)}" does not contain valid image binary or dataUrl.`);
    }
    validatedPhotos.push({
      id: String(ph.id).trim(),
      blob: ph.blob instanceof Blob ? ph.blob : undefined,
      dataUrl: typeof ph.dataUrl === 'string' ? ph.dataUrl : undefined,
      mimeType: String(ph.mimeType).trim(),
      createdAt: typeof ph.createdAt === 'string' && ph.createdAt.trim() ? ph.createdAt : exportedAt,
    });
  }

  const standaloneHours: StandaloneHoursEntry[] = [];
  if (raw.version === 2 && Array.isArray(raw.standaloneHours)) {
    for (const [index, entry] of raw.standaloneHours.entries()) {
      if (
        !entry || typeof entry !== 'object' ||
        typeof entry.id !== 'string' || !entry.id.trim() ||
        !isDateKey(entry.date) || !isVisitDuration(entry.durationMinutes) ||
        typeof entry.note !== 'string'
      ) {
        throw new Error(`Invalid standalone hours entry at position ${index + 1}.`);
      }
      standaloneHours.push({
        id: entry.id.trim(),
        date: entry.date,
        durationMinutes: entry.durationMinutes,
        note: entry.note.trim(),
      });
    }
  }

  for (const records of [validatedPeople, validatedVisits, validatedTerritories, validatedPhotos, standaloneHours]) {
    if (new Set(records.map(({ id }) => id)).size !== records.length) {
      throw new Error('This backup contains duplicate record IDs.');
    }
  }
  const personIds = new Set(validatedPeople.map(({ id }) => id));
  if (validatedVisits.some(({ personId }) => !personIds.has(personId))) {
    throw new Error('This backup has visits without their contacts.');
  }

  return {
    version: 2,
    exportedAt,
    mode: raw.mode,
    people: validatedPeople,
    visits: validatedVisits,
    standaloneHours,
    territories: validatedTerritories,
    photos: validatedPhotos,
  };
}

// Photo Asset Service - stores original intact Blob in IndexedDB without canvas transformation
export const photoService = {
  async savePhoto(blobOrFile: Blob | File, mimeType?: string): Promise<string> {
    const id = generateId();
    const type = mimeType || blobOrFile.type || 'image/jpeg';
    let blob = blobOrFile instanceof Blob ? blobOrFile : new Blob([blobOrFile], { type });

    try {
      blob = await compressImage(blob, 512, 0.7);
    } catch (e) {
      console.warn('Compression failed, using original', e);
    }

    const asset: PhotoAsset = {
      id,
      blob,
      mimeType: blob.type || 'image/webp',
      createdAt: new Date().toISOString(),
    };
    await putInStore(STORES.PHOTOS, asset);
    return id;
  },

  async getPhoto(id: string): Promise<PhotoAsset | null> {
    return getFromStore<PhotoAsset>(STORES.PHOTOS, id);
  },

  async deletePhoto(id: string): Promise<void> {
    await deleteFromStore(STORES.PHOTOS, id);
  },

  async savePhotoDataUrlExplicit(id: string, dataUrl: string): Promise<void> {
    try {
      const blob = dataUrlToBlob(dataUrl);
      const asset: PhotoAsset = {
        id,
        blob,
        mimeType: blob.type || 'image/webp',
        createdAt: new Date().toISOString(),
      };
      await putInStore(STORES.PHOTOS, asset);
    } catch (e) {
      console.warn('Failed to save explicit photo data url blob', e);
    }
  },
};

// Person Service
export const personService = {
  async getAll(): Promise<Person[]> {
    const people = await getAllFromStore<Person>(STORES.PEOPLE);
    // Sort alphabetically by name
    return people.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  },

  async getById(id: string): Promise<Person | null> {
    return getFromStore<Person>(STORES.PEOPLE, id);
  },

  async save(data: PersonInput): Promise<Person> {
    const now = new Date().toISOString();
    const existing = data.id ? await getFromStore<Person>(STORES.PEOPLE, data.id) : null;

    if (!data.name || !data.name.trim()) {
      throw new Error('Contact name is required.');
    }

    if (data.messengerUrl && !isValidUrl(data.messengerUrl)) {
      throw new Error('Please enter a valid Messenger URL.');
    }

    const person: Person = {
      id: data.id || generateId(),
      name: data.name.trim(),
      photoRef: data.photoRef || null,
      photoDataUrl: data.photoDataUrl || null,
      latitude: typeof data.latitude === 'number' && !isNaN(data.latitude) ? data.latitude : null,
      longitude: typeof data.longitude === 'number' && !isNaN(data.longitude) ? data.longitude : null,
      territoryId: data.territoryId || null,
      messengerUrl: data.messengerUrl ? data.messengerUrl.trim() : null,
      createdAt: data.createdAt || (existing ? existing.createdAt : now),
      updatedAt: data.updatedAt || now,
    };

    await putInStore(STORES.PEOPLE, person);
    return person;
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    const person = await getFromStore<Person>(STORES.PEOPLE, id);
    if (!person) return;

    // Use a multi-store transaction to guarantee atomic deletion of person, visits, and photo
    const tx = db.transaction([STORES.PEOPLE, STORES.VISITS, STORES.PHOTOS], 'readwrite');
    const peopleStore = tx.objectStore(STORES.PEOPLE);
    const visitsStore = tx.objectStore(STORES.VISITS);
    const photosStore = tx.objectStore(STORES.PHOTOS);

    // Delete person
    peopleStore.delete(id);

    // Delete associated photo if any
    if (person.photoRef) {
      photosStore.delete(person.photoRef);
    }

    // Delete all visits associated with this person
    const visitIndex = visitsStore.index('personId');
    const visitRequest = visitIndex.openCursor(IDBKeyRange.only(id));

    visitRequest.onsuccess = (e) => {
      const cursor = (e.target as IDBRequest<IDBCursorWithValue>).result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

  },
};

// Visit Service
export const visitService = {
  async getByPersonId(personId: string): Promise<Visit[]> {
    const visits = await getByIndex<Visit>(STORES.VISITS, 'personId', personId);
    // Sort descending by visitedAt (chronological newest first)
    return visits.sort((a, b) => new Date(b.visitedAt).getTime() - new Date(a.visitedAt).getTime());
  },

  async getAll(): Promise<Visit[]> {
    return getAllFromStore<Visit>(STORES.VISITS);
  },

  async getLatestForPerson(personId: string): Promise<Visit | null> {
    const visits = await this.getByPersonId(personId);
    return visits.length > 0 ? visits[0] : null;
  },

  async save(data: VisitInput): Promise<Visit> {
    const now = new Date().toISOString();
    const existing = data.id ? await getFromStore<Visit>(STORES.VISITS, data.id) : null;

    if (!data.personId) {
      throw new Error('A visit must be associated with a valid contact.');
    }
    if (!data.visitedAt) {
      throw new Error('Visit date is required.');
    }

    const nextFollowUpDate = data.nextFollowUpDate === undefined ? existing?.nextFollowUpDate ?? null : data.nextFollowUpDate;
    if (nextFollowUpDate !== null && !isDateKey(nextFollowUpDate)) {
      throw new Error('Enter a valid follow-up date.');
    }

    const durationMinutes = data.durationMinutes === null ? undefined : data.durationMinutes ?? existing?.durationMinutes;
    if (durationMinutes !== undefined && !isVisitDuration(durationMinutes)) {
      throw new Error('Enter a visit duration greater than zero.');
    }

    const visit: Visit = {
      id: data.id || generateId(),
      personId: data.personId,
      visitedAt: data.visitedAt,
      durationMinutes,
      nextFollowUpDate,
      remarks: (data.remarks || '').trim(),
      createdAt: data.createdAt || (existing ? existing.createdAt : now),
      updatedAt: data.updatedAt || now,
    };

    await putInStore(STORES.VISITS, visit);
    return visit;
  },

  async delete(id: string): Promise<void> {
    await deleteFromStore(STORES.VISITS, id);
  },
};

export const standaloneHoursService = {
  async getAll(): Promise<StandaloneHoursEntry[]> {
    return getAllFromStore(STORES.STANDALONE_HOURS);
  },

  async save(input: StandaloneHoursInput): Promise<StandaloneHoursEntry> {
    if (!isDateKey(input.date)) throw new Error('Enter a valid date.');
    if (!isVisitDuration(input.durationMinutes)) throw new Error('Enter a duration greater than zero.');
    const entry = {
      id: input.id ?? generateId(),
      date: input.date,
      durationMinutes: input.durationMinutes,
      note: input.note.trim(),
    };
    await putInStore(STORES.STANDALONE_HOURS, entry);
    return entry;
  },

  async delete(id: string): Promise<void> {
    await deleteFromStore(STORES.STANDALONE_HOURS, id);
  },
};

// Territory Service
export const territoryService = {
  async getAll(): Promise<Territory[]> {
    const territories = await getAllFromStore<Territory>(STORES.TERRITORIES);
    return territories.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  },

  async getById(id: string): Promise<Territory | null> {
    return getFromStore<Territory>(STORES.TERRITORIES, id);
  },

  async save(data: TerritoryInput): Promise<Territory> {
    const now = new Date().toISOString();
    const existing = data.id ? await getFromStore<Territory>(STORES.TERRITORIES, data.id) : null;

    if (!data.name || !data.name.trim()) {
      throw new Error('Territory name is required.');
    }

    const territory: Territory = {
      id: data.id || generateId(),
      name: data.name.trim(),
      createdAt: data.createdAt || (existing ? existing.createdAt : now),
      updatedAt: data.updatedAt || now,
    };

    await putInStore(STORES.TERRITORIES, territory);
    return territory;
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    // In a single transaction: remove territory and clear territoryId from contacts in this territory
    const tx = db.transaction([STORES.TERRITORIES, STORES.PEOPLE], 'readwrite');
    const terrStore = tx.objectStore(STORES.TERRITORIES);
    const peopleStore = tx.objectStore(STORES.PEOPLE);

    terrStore.delete(id);

    const terrIndex = peopleStore.index('territoryId');
    const request = terrIndex.openCursor(IDBKeyRange.only(id));

    request.onsuccess = (e) => {
      const cursor = (e.target as IDBRequest<IDBCursorWithValue>).result;
      if (cursor) {
        const contact = cursor.value as Person;
        contact.territoryId = null;
        contact.updatedAt = new Date().toISOString();
        cursor.update(contact);
        cursor.continue();
      }
    };

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

  },
};

// Backup and Restore Service
export const backupService = {
  // Keeps track of the last in-memory pre-restore safety snapshot
  _lastPreRestoreSnapshot: null as BackupData | null,

  getLastSafetySnapshot(): BackupData | null {
    return this._lastPreRestoreSnapshot;
  },

  async exportData(): Promise<BackupData> {
    const db = await getDatabase();
    const { people, visits, standaloneHours, territories, rawPhotos } = await new Promise<{
      people: Person[];
      visits: Visit[];
      standaloneHours: StandaloneHoursEntry[];
      territories: Territory[];
      rawPhotos: PhotoAsset[];
    }>((resolve, reject) => {
      const tx = db.transaction(Object.values(STORES), 'readonly');
      const people = tx.objectStore(STORES.PEOPLE).getAll();
      const visits = tx.objectStore(STORES.VISITS).getAll();
      const standaloneHours = tx.objectStore(STORES.STANDALONE_HOURS).getAll();
      const territories = tx.objectStore(STORES.TERRITORIES).getAll();
      const photos = tx.objectStore(STORES.PHOTOS).getAll();
      tx.onabort = () => reject(tx.error ?? new Error('Could not read the records for backup.'));
      tx.oncomplete = () => resolve({
        people: people.result,
        visits: visits.result,
        standaloneHours: standaloneHours.result,
        territories: territories.result,
        rawPhotos: photos.result,
      });
    });

    const photos = await Promise.all(rawPhotos.map(async ({ blob, ...photo }) => ({
      ...photo,
      dataUrl: blob
        ? await blobToDataUrl(blob.type ? blob : new Blob([blob], { type: photo.mimeType }))
        : photo.dataUrl,
    })));
    const backup: BackupData = {
      version: 2,
      exportedAt: new Date().toISOString(),
      mode: 'personal',
      people,
      visits,
      standaloneHours,
      territories,
      photos,
    };

    // A file is only offered for download after it passes the same checks as a restore.
    this.prepareData(backup);
    return backup;
  },

  prepareData(data: unknown): BackupData {
    const backup = validateBackupData(data);
    if (backup.mode === 'demo') {
      throw new Error('A sample-records backup can’t be restored into Field and Follow.');
    }
    const photos = backup.photos.map(({ dataUrl, blob, ...photo }) => {
      const image = blob ?? (dataUrl ? dataUrlToBlob(dataUrl) : undefined);
      if (!image?.size || !image.type.startsWith('image/')) throw new Error('The backup contains a photo without valid image data.');
      return { ...photo, blob: image, mimeType: image.type };
    });
    return { ...backup, photos };
  },

  async importData(data: unknown, mode: 'merge' | 'replace' = 'replace'): Promise<{ importedCount: number }> {
    const validData = this.prepareData(data);

    // 3. Take an automatic in-memory safety snapshot before replacing existing data
    if (mode === 'replace') {
      try {
        this._lastPreRestoreSnapshot = await this.exportData();
      } catch (snapErr) {
        console.warn('Could not take pre-restore safety snapshot:', snapErr);
      }
    }

    // 4. Perform clear (if replace mode) AND puts within a single atomic IndexedDB transaction
    // If any error occurs or the transaction is aborted, the entire operation rolls back atomically.
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(Object.values(STORES), 'readwrite');
      let failure: unknown;
      tx.oncomplete = () => resolve({ importedCount: validData.people.length });
      tx.onabort = () => reject(failure ?? tx.error ?? new Error('Restore was interrupted. Existing records were preserved.'));
      try {
        for (const storeName of Object.values(STORES)) {
          const store = tx.objectStore(storeName);
          if (mode === 'replace') store.clear();
          for (const record of validData[storeName]) store.put(record);
        }
      } catch (error) {
        failure = error;
        tx.abort();
      }
    });
  },

  async clearAllData(): Promise<void> {
    await clearAllStores();
  },
};

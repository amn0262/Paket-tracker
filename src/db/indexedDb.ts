import { DEFAULT_SETTINGS, type AppSettings, type ParcelCompany, type WorkDayRecord } from '../types/tracker';

const DB_NAME = 'PaketTrackerDB';
const DB_VERSION = 2;
const STORE_WORK_DAYS = 'workDays';
const STORE_SETTINGS = 'settings';
const SETTINGS_KEY = 'app_settings';

let dbPromise: Promise<IDBDatabase> | null = null;

function normalizeCompany(val: unknown): ParcelCompany {
  if (typeof val === 'string' && val.trim().length > 0) {
    return val.trim();
  }
  return 'Temu';
}

function normalizeSettings(raw?: Partial<AppSettings>): AppSettings {
  if (!raw) return { ...DEFAULT_SETTINGS, companies: DEFAULT_SETTINGS.companies.map((c) => ({ ...c })) };
  const fallbackRate =
    typeof raw.defaultRate === 'number' && Number.isFinite(raw.defaultRate) && raw.defaultRate >= 0
      ? raw.defaultRate
      : DEFAULT_SETTINGS.defaultRate;
  const companies =
    Array.isArray(raw.companies) && raw.companies.length > 0
      ? raw.companies
          .filter(
            (c): c is { name: string; defaultRate: number } =>
              !!c &&
              typeof c.name === 'string' &&
              c.name.trim().length > 0 &&
              typeof c.defaultRate === 'number' &&
              Number.isFinite(c.defaultRate) &&
              c.defaultRate >= 0
          )
          .map((c) => ({ name: c.name.trim(), defaultRate: c.defaultRate }))
      : DEFAULT_SETTINGS.companies.map((c) => ({ name: c.name, defaultRate: fallbackRate }));

  const safeCompanies =
    companies.length > 0
      ? companies
      : [{ name: 'Temu', defaultRate: fallbackRate }];

  const defaultCompany =
    typeof raw.defaultCompany === 'string' && safeCompanies.some((c) => c.name === raw.defaultCompany)
      ? raw.defaultCompany
      : safeCompanies[0].name;

  const lastSavedRatesByCompany: Record<string, number> = {};
  if (raw.lastSavedRatesByCompany && typeof raw.lastSavedRatesByCompany === 'object') {
    for (const [k, v] of Object.entries(raw.lastSavedRatesByCompany)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        lastSavedRatesByCompany[k] = v;
      }
    }
  }

  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    driverName: typeof raw.driverName === 'string' ? raw.driverName : '',
    companies: safeCompanies,
    defaultCompany,
    defaultRate: safeCompanies.find((c) => c.name === defaultCompany)?.defaultRate ?? fallbackRate,
    lastSavedRatesByCompany,
    lastSavedCompany:
      typeof raw.lastSavedCompany === 'string' &&
      safeCompanies.some((c) => c.name === raw.lastSavedCompany)
        ? raw.lastSavedCompany
        : null,
  };
}

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      const tx = request.transaction;

      let workStore: IDBObjectStore;
      if (!db.objectStoreNames.contains(STORE_WORK_DAYS)) {
        workStore = db.createObjectStore(STORE_WORK_DAYS, { keyPath: 'id' });
      } else {
        workStore = tx!.objectStore(STORE_WORK_DAYS);
      }

      // Replace legacy unique by_date index with non-unique by_date + unique [date, company]
      if (workStore.indexNames.contains('by_date')) {
        workStore.deleteIndex('by_date');
      }
      workStore.createIndex('by_date', 'date', { unique: false });

      if (!workStore.indexNames.contains('by_date_company')) {
        workStore.createIndex('by_date_company', ['date', 'company'], { unique: true });
      }

      // Migrate v1 records lacking company field
      workStore.openCursor().onsuccess = (ev) => {
        const cursor = (ev.target as IDBRequest<IDBCursorWithValue | null>).result;
        if (!cursor) return;
        const val = cursor.value as Partial<WorkDayRecord>;
        if (!val.company) {
          cursor.update({ ...val, company: 'Temu' });
        }
        cursor.continue();
      };

      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Failed to open IndexedDB.'));
    };
  });

  return dbPromise;
}

function requestToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted.'));
  });
}

export async function getAllWorkDays(): Promise<WorkDayRecord[]> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_WORK_DAYS, 'readonly');
  const store = tx.objectStore(STORE_WORK_DAYS);
  const all = await requestToPromise(store.getAll());
  await txDone(tx);
  return (all as WorkDayRecord[])
    .map((r) => ({ ...r, company: normalizeCompany(r.company) }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.company.localeCompare(b.company));
}

export async function saveWorkDay(record: WorkDayRecord): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_WORK_DAYS, 'readwrite');
  const store = tx.objectStore(STORE_WORK_DAYS);
  const idx = store.index('by_date_company');
  const normalized: WorkDayRecord = {
    ...record,
    company: normalizeCompany(record.company),
  };

  const existingSameDateCompany = (await requestToPromise(
    idx.get([normalized.date, normalized.company])
  )) as WorkDayRecord | undefined;

  if (existingSameDateCompany && existingSameDateCompany.id !== normalized.id) {
    tx.abort();
    throw new Error('DUPLICATE_DATE_COMPANY');
  }

  store.put(normalized);
  await txDone(tx);
}

export async function deleteWorkDay(id: string): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_WORK_DAYS, 'readwrite');
  tx.objectStore(STORE_WORK_DAYS).delete(id);
  await txDone(tx);
}

export async function getSettings(): Promise<AppSettings> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_SETTINGS, 'readonly');
  const raw = (await requestToPromise(tx.objectStore(STORE_SETTINGS).get(SETTINGS_KEY))) as
    | { key: string; value: AppSettings }
    | undefined;
  await txDone(tx);
  return normalizeSettings(raw?.value);
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction(STORE_SETTINGS, 'readwrite');
  tx.objectStore(STORE_SETTINGS).put({ key: SETTINGS_KEY, value: settings });
  await txDone(tx);
}

export async function replaceAllData(records: WorkDayRecord[], settings: AppSettings): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORE_WORK_DAYS, STORE_SETTINGS], 'readwrite');
  const workStore = tx.objectStore(STORE_WORK_DAYS);
  const settingsStore = tx.objectStore(STORE_SETTINGS);

  workStore.clear();
  for (const r of records) {
    workStore.put({ ...r, company: normalizeCompany(r.company) });
  }
  settingsStore.put({ key: SETTINGS_KEY, value: settings });
  await txDone(tx);
}

export async function clearAllDatabase(): Promise<void> {
  const db = await openDatabase();
  const tx = db.transaction([STORE_WORK_DAYS, STORE_SETTINGS], 'readwrite');
  tx.objectStore(STORE_WORK_DAYS).clear();
  tx.objectStore(STORE_SETTINGS).clear();
  await txDone(tx);
}

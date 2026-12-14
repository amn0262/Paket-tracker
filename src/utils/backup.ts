import { DEFAULT_SETTINGS, type AppSettings, type ParcelCompany, type WorkDayRecord } from '../types/tracker';
import { isValidIsoDate, roundCurrency } from './calculations';

export interface BackupPayload {
  app: 'PaketTracker';
  schemaVersion: 1 | 2;
  exportedAt: string;
  settings: AppSettings;
  records: WorkDayRecord[];
}

export type BackupParseErrorCode =
  | 'INVALID_JSON'
  | 'INVALID_STRUCTURE'
  | 'INVALID_RECORD'
  | 'DUPLICATE_DATE';

export type BackupParseResult =
  | {
      ok: true;
      data: BackupPayload;
    }
  | {
      ok: false;
      errorCode: BackupParseErrorCode;
      detail?: string;
    };

export function createBackupPayload(records: WorkDayRecord[], settings: AppSettings): BackupPayload {
  return {
    app: 'PaketTracker',
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    settings,
    records: records.slice().sort((a, b) => b.date.localeCompare(a.date)),
  };
}

export function validateAndParseBackup(rawText: string): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, errorCode: 'INVALID_JSON' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errorCode: 'INVALID_STRUCTURE' };
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.records)) {
    return { ok: false, errorCode: 'INVALID_STRUCTURE' };
  }

  const seenKeys = new Set<string>();
  const validatedRecords: WorkDayRecord[] = [];

  for (let i = 0; i < obj.records.length; i++) {
    const item = obj.records[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { ok: false, errorCode: 'INVALID_RECORD', detail: `index:${i}` };
    }
    const r = item as Record<string, unknown>;
    if (typeof r.date !== 'string' || !isValidIsoDate(r.date)) {
      return { ok: false, errorCode: 'INVALID_RECORD', detail: `date:${String(r.date)}` };
    }

    let company: ParcelCompany = 'Temu';
    if (r.company !== undefined) {
      if (r.company !== 'Temu' && r.company !== 'Hermes') {
        return { ok: false, errorCode: 'INVALID_RECORD', detail: `company:${String(r.company)}` };
      }
      company = r.company;
    }

    const uniqKey = `${r.date}__${company}`;
    if (seenKeys.has(uniqKey)) {
      return { ok: false, errorCode: 'DUPLICATE_DATE', detail: uniqKey };
    }
    seenKeys.add(uniqKey);

    if (typeof r.delivered !== 'number' || !Number.isInteger(r.delivered) || r.delivered < 0) {
      return { ok: false, errorCode: 'INVALID_RECORD', detail: `delivered:${r.date}` };
    }
    if (typeof r.returned !== 'number' || !Number.isInteger(r.returned) || r.returned < 0) {
      return { ok: false, errorCode: 'INVALID_RECORD', detail: `returned:${r.date}` };
    }
    if (typeof r.ratePerParcel !== 'number' || !Number.isFinite(r.ratePerParcel) || r.ratePerParcel < 0) {
      return { ok: false, errorCode: 'INVALID_RECORD', detail: `rate:${r.date}` };
    }

    const nowIso = new Date().toISOString();
    validatedRecords.push({
      id: typeof r.id === 'string' && r.id.trim().length > 0 ? r.id : `rec_${r.date}_${company}`,
      date: r.date,
      company,
      delivered: r.delivered,
      returned: r.returned,
      ratePerParcel: roundCurrency(r.ratePerParcel),
      notes: typeof r.notes === 'string' ? r.notes : '',
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : nowIso,
      updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : nowIso,
    });
  }

  const rawSettings = (obj.settings && typeof obj.settings === 'object' && !Array.isArray(obj.settings))
    ? (obj.settings as Record<string, unknown>)
    : {};

  const validLang = rawSettings.language === 'ar' || rawSettings.language === 'de'
    ? rawSettings.language
    : DEFAULT_SETTINGS.language;
  const validCurrency =
    rawSettings.currency === 'EUR' ||
    rawSettings.currency === 'USD' ||
    rawSettings.currency === 'CHF' ||
    rawSettings.currency === 'GBP'
      ? rawSettings.currency
      : DEFAULT_SETTINGS.currency;
  const validDateFormat =
    rawSettings.dateFormat === 'DD.MM.YYYY' ||
    rawSettings.dateFormat === 'YYYY-MM-DD' ||
    rawSettings.dateFormat === 'DD/MM/YYYY'
      ? rawSettings.dateFormat
      : DEFAULT_SETTINGS.dateFormat;

  const defaultRate =
    typeof rawSettings.defaultRate === 'number' &&
    Number.isFinite(rawSettings.defaultRate) &&
    rawSettings.defaultRate >= 0
      ? roundCurrency(rawSettings.defaultRate)
      : DEFAULT_SETTINGS.defaultRate;

  const lastSavedRate =
    typeof rawSettings.lastSavedRate === 'number' &&
    Number.isFinite(rawSettings.lastSavedRate) &&
    rawSettings.lastSavedRate >= 0
      ? roundCurrency(rawSettings.lastSavedRate)
      : null;

  const defaultCompany: ParcelCompany =
    rawSettings.defaultCompany === 'Hermes' ? 'Hermes' : 'Temu';
  const lastSavedCompany: ParcelCompany | null =
    rawSettings.lastSavedCompany === 'Temu' || rawSettings.lastSavedCompany === 'Hermes'
      ? rawSettings.lastSavedCompany
      : null;

  const backupReminderDays =
    typeof rawSettings.backupReminderDays === 'number' &&
    Number.isInteger(rawSettings.backupReminderDays) &&
    rawSettings.backupReminderDays >= 1
      ? rawSettings.backupReminderDays
      : DEFAULT_SETTINGS.backupReminderDays;

  const settings: AppSettings = {
    language: validLang,
    currency: validCurrency,
    dateFormat: validDateFormat,
    defaultRate,
    lastSavedRate,
    defaultCompany,
    lastSavedCompany,
    backupReminderDays,
    lastBackupAt: typeof rawSettings.lastBackupAt === 'string' ? rawSettings.lastBackupAt : null,
  };

  return {
    ok: true,
    data: {
      app: 'PaketTracker',
      schemaVersion: 2,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      settings,
      records: validatedRecords,
    },
  };
}

import {
  DEFAULT_COMPANIES,
  DEFAULT_SETTINGS,
  type AppSettings,
  type CompanyConfig,
  type ParcelCompany,
  type WorkDayRecord,
} from '../types/tracker';
import { isValidIsoDate, roundCurrency } from './calculations';

export interface BackupPayload {
  app: 'PaketTracker';
  schemaVersion: 1 | 2 | 3;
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
    schemaVersion: 3,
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
      if (typeof r.company !== 'string' || r.company.trim().length === 0 || r.company.trim().length > 60) {
        return { ok: false, errorCode: 'INVALID_RECORD', detail: `company:${String(r.company)}` };
      }
      company = r.company.trim();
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

  let companies: CompanyConfig[] = [];
  if (Array.isArray(rawSettings.companies) && rawSettings.companies.length > 0) {
    const seenNames = new Set<string>();
    for (const c of rawSettings.companies) {
      if (!c || typeof c !== 'object' || Array.isArray(c)) continue;
      const cc = c as Record<string, unknown>;
      if (
        typeof cc.name === 'string' &&
        cc.name.trim().length > 0 &&
        typeof cc.defaultRate === 'number' &&
        Number.isFinite(cc.defaultRate) &&
        cc.defaultRate >= 0
      ) {
        const trimmed = cc.name.trim();
        if (!seenNames.has(trimmed)) {
          seenNames.add(trimmed);
          companies.push({ name: trimmed, defaultRate: roundCurrency(cc.defaultRate) });
        }
      }
    }
  }
  if (companies.length === 0) {
    companies = DEFAULT_COMPANIES.map((c) => ({ name: c.name, defaultRate }));
  }

  const defaultCompany: ParcelCompany =
    typeof rawSettings.defaultCompany === 'string' &&
    companies.some((c) => c.name === rawSettings.defaultCompany)
      ? rawSettings.defaultCompany
      : companies[0].name;

  const lastSavedCompany: ParcelCompany | null =
    typeof rawSettings.lastSavedCompany === 'string' &&
    companies.some((c) => c.name === rawSettings.lastSavedCompany)
      ? rawSettings.lastSavedCompany
      : null;

  const lastSavedRatesByCompany: Record<string, number> = {};
  if (
    rawSettings.lastSavedRatesByCompany &&
    typeof rawSettings.lastSavedRatesByCompany === 'object' &&
    !Array.isArray(rawSettings.lastSavedRatesByCompany)
  ) {
    for (const [k, v] of Object.entries(rawSettings.lastSavedRatesByCompany as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        lastSavedRatesByCompany[k] = roundCurrency(v);
      }
    }
  }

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
    driverName: typeof rawSettings.driverName === 'string' ? rawSettings.driverName.trim() : '',
    companies,
    defaultRate: companies.find((c) => c.name === defaultCompany)?.defaultRate ?? defaultRate,
    lastSavedRate,
    lastSavedRatesByCompany,
    defaultCompany,
    lastSavedCompany,
    backupReminderDays,
    lastBackupAt: typeof rawSettings.lastBackupAt === 'string' ? rawSettings.lastBackupAt : null,
  };

  return {
    ok: true,
    data: {
      app: 'PaketTracker',
      schemaVersion: 3,
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      settings,
      records: validatedRecords,
    },
  };
}

import {
  AlertTriangle,
  Check,
  Download,
  Plus,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type {
  AppSettings,
  CompanyConfig,
  CurrencyCode,
  DateFormatStyle,
  Language,
  ParcelCompany,
  WorkDayRecord,
} from '../types/tracker';
import { createBackupPayload, validateAndParseBackup } from '../utils/backup';
import { formatDateDisplay, roundCurrency } from '../utils/calculations';

interface SettingsViewProps {
  settings: AppSettings;
  records: WorkDayRecord[];
  t: Translations;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallPwa: () => Promise<boolean>;
  onUpdateSettings: (next: AppSettings) => Promise<void>;
  onRestoreBackup: (
    records: WorkDayRecord[],
    backupSettings: AppSettings,
    mode: 'replace' | 'merge'
  ) => Promise<void>;
  onWipeAllData: () => Promise<void>;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

interface CompanyDraft {
  name: string;
  rateStr: string;
}

export function SettingsView({
  settings,
  records,
  t,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallPwa,
  onUpdateSettings,
  onRestoreBackup,
  onWipeAllData,
  onNotify,
}: SettingsViewProps) {
  const [driverName, setDriverName] = useState(settings.driverName ?? '');
  const [companyDrafts, setCompanyDrafts] = useState<CompanyDraft[]>(() =>
    settings.companies.map((c) => ({ name: c.name, rateStr: String(c.defaultRate) }))
  );
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyRateStr, setNewCompanyRateStr] = useState(String(settings.defaultRate));

  const [defaultCompany, setDefaultCompany] = useState<ParcelCompany>(
    settings.defaultCompany ?? settings.companies[0]?.name ?? 'Temu'
  );
  const [currency, setCurrency] = useState<CurrencyCode>(settings.currency);
  const [language, setLanguage] = useState<Language>(settings.language);
  const [dateFormat, setDateFormat] = useState<DateFormatStyle>(settings.dateFormat);
  const [reminderDaysStr, setReminderDaysStr] = useState(String(settings.backupReminderDays));
  const [restoreMode, setRestoreMode] = useState<'replace' | 'merge'>('replace');

  const [showIosGuide, setShowIosGuide] = useState(false);
  const [showWipeModal, setShowWipeModal] = useState(false);
  const [wipeStep, setWipeStep] = useState<1 | 2>(1);
  const [wipeConfirmInput, setWipeConfirmInput] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDriverName(settings.driverName ?? '');
    setCompanyDrafts(
      settings.companies.map((c) => ({ name: c.name, rateStr: String(c.defaultRate) }))
    );
    setDefaultCompany(settings.defaultCompany ?? settings.companies[0]?.name ?? 'Temu');
    setCurrency(settings.currency);
    setLanguage(settings.language);
    setDateFormat(settings.dateFormat);
    setReminderDaysStr(String(settings.backupReminderDays));
  }, [settings]);

  const parseDraftCompanies = (): CompanyConfig[] | null => {
    const parsedList: CompanyConfig[] = [];
    for (const draft of companyDrafts) {
      const val = Number(draft.rateStr.replace(',', '.'));
      if (!Number.isFinite(val) || val < 0) {
        onNotify('error', t.logForm.errNegativeNumber);
        return null;
      }
      parsedList.push({ name: draft.name, defaultRate: roundCurrency(val) });
    }
    return parsedList;
  };

  const buildUpdatedLastSavedRates = (nextCompanies: CompanyConfig[]): Record<string, number> => {
    const nextRates: Record<string, number> = { ...(settings.lastSavedRatesByCompany ?? {}) };
    const oldByName = new Map(settings.companies.map((c) => [c.name, c.defaultRate]));
    const activeNames = new Set(nextCompanies.map((c) => c.name));

    for (const key of Object.keys(nextRates)) {
      if (!activeNames.has(key)) {
        delete nextRates[key];
      }
    }

    for (const comp of nextCompanies) {
      const oldRate = oldByName.get(comp.name);
      if (oldRate === undefined || roundCurrency(oldRate) !== roundCurrency(comp.defaultRate)) {
        // Explicit settings change clears last-saved override for future entries of this company only
        delete nextRates[comp.name];
      }
    }
    return nextRates;
  };

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCompanies = parseDraftCompanies();
    if (!parsedCompanies) return;

    const parsedReminder = Number.parseInt(reminderDaysStr || '7', 10);
    const activeDefaultCompany = parsedCompanies.some((c) => c.name === defaultCompany)
      ? defaultCompany
      : parsedCompanies[0].name;
    const activeDefaultRate =
      parsedCompanies.find((c) => c.name === activeDefaultCompany)?.defaultRate ??
      parsedCompanies[0].defaultRate;

    const nextLastSavedRates = buildUpdatedLastSavedRates(parsedCompanies);
    const companyChanged = activeDefaultCompany !== settings.defaultCompany;

    const next: AppSettings = {
      ...settings,
      driverName: driverName.trim(),
      companies: parsedCompanies,
      defaultCompany: activeDefaultCompany,
      defaultRate: activeDefaultRate,
      lastSavedRatesByCompany: nextLastSavedRates,
      lastSavedRate: nextLastSavedRates[activeDefaultCompany] ?? null,
      lastSavedCompany: companyChanged ? null : settings.lastSavedCompany,
      currency,
      language,
      dateFormat,
      backupReminderDays: Number.isInteger(parsedReminder) && parsedReminder >= 1 ? parsedReminder : 7,
    };

    await onUpdateSettings(next);
    onNotify('success', t.settings.settingsSaved);
  };

  const handleDeleteCompany = async (companyName: string) => {
    if (companyDrafts.length <= 1) {
      onNotify('error', t.settings.lastCompanyHint);
      return;
    }

    const parsedCurrent = parseDraftCompanies();
    if (!parsedCurrent) return;

    const remaining = parsedCurrent.filter((c) => c.name !== companyName);
    const nextDefaultCompany = remaining.some((c) => c.name === defaultCompany)
      ? defaultCompany
      : remaining[0].name;
    const nextDefaultRate =
      remaining.find((c) => c.name === nextDefaultCompany)?.defaultRate ?? remaining[0].defaultRate;

    const nextLastSavedRates = buildUpdatedLastSavedRates(remaining);

    const next: AppSettings = {
      ...settings,
      driverName: driverName.trim(),
      companies: remaining,
      defaultCompany: nextDefaultCompany,
      defaultRate: nextDefaultRate,
      lastSavedRatesByCompany: nextLastSavedRates,
      lastSavedRate: nextLastSavedRates[nextDefaultCompany] ?? null,
      lastSavedCompany:
        settings.lastSavedCompany === companyName ? null : settings.lastSavedCompany,
      currency,
      language,
      dateFormat,
    };

    setCompanyDrafts(remaining.map((c) => ({ name: c.name, rateStr: String(c.defaultRate) })));
    setDefaultCompany(nextDefaultCompany);
    await onUpdateSettings(next);
    onNotify('success', t.settings.companyDeletedSuccess);
  };

  const handleAddCompany = async () => {
    const trimmed = newCompanyName.trim();
    if (!trimmed) {
      onNotify('error', t.settings.errCompanyEmpty);
      return;
    }
    if (companyDrafts.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      onNotify('error', t.settings.errCompanyExists);
      return;
    }

    const parsedNewRate = Number((newCompanyRateStr || '0').replace(',', '.'));
    if (!Number.isFinite(parsedNewRate) || parsedNewRate < 0) {
      onNotify('error', t.logForm.errNegativeNumber);
      return;
    }

    const parsedCurrent = parseDraftCompanies();
    if (!parsedCurrent) return;

    const updatedCompanies: CompanyConfig[] = [
      ...parsedCurrent,
      { name: trimmed, defaultRate: roundCurrency(parsedNewRate) },
    ];
    const nextLastSavedRates = buildUpdatedLastSavedRates(updatedCompanies);
    const activeDefaultCompany = updatedCompanies.some((c) => c.name === defaultCompany)
      ? defaultCompany
      : updatedCompanies[0].name;

    const next: AppSettings = {
      ...settings,
      driverName: driverName.trim(),
      companies: updatedCompanies,
      defaultCompany: activeDefaultCompany,
      defaultRate:
        updatedCompanies.find((c) => c.name === activeDefaultCompany)?.defaultRate ??
        updatedCompanies[0].defaultRate,
      lastSavedRatesByCompany: nextLastSavedRates,
      currency,
      language,
      dateFormat,
    };

    setCompanyDrafts(
      updatedCompanies.map((c) => ({ name: c.name, rateStr: String(c.defaultRate) }))
    );
    setNewCompanyName('');
    await onUpdateSettings(next);
    onNotify('success', t.settings.companyAddedSuccess);
  };

  const handleLanguageImmediate = async (lang: Language) => {
    setLanguage(lang);
    await onUpdateSettings({ ...settings, language: lang });
  };

  const handleDownloadBackup = async () => {
    const payload = createBackupPayload(records, settings);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `pakettracker-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    await onUpdateSettings({
      ...settings,
      lastBackupAt: new Date().toISOString(),
    });
    onNotify('success', t.settings.backupDownloaded);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = validateAndParseBackup(text);
      if (!parsed.ok) {
        if (parsed.errorCode === 'INVALID_JSON') onNotify('error', t.settings.restoreInvalidJson);
        else if (parsed.errorCode === 'INVALID_STRUCTURE') onNotify('error', t.settings.restoreInvalidStructure);
        else if (parsed.errorCode === 'DUPLICATE_DATE') onNotify('error', t.settings.restoreDuplicateDate);
        else onNotify('error', t.settings.restoreInvalidRecord);
        return;
      }

      await onRestoreBackup(parsed.data.records, parsed.data.settings, restoreMode);
      setDriverName(parsed.data.settings.driverName ?? '');
      setCompanyDrafts(
        parsed.data.settings.companies.map((c) => ({ name: c.name, rateStr: String(c.defaultRate) }))
      );
      setDefaultCompany(parsed.data.settings.defaultCompany);
      setCurrency(parsed.data.settings.currency);
      setLanguage(parsed.data.settings.language);
      setDateFormat(parsed.data.settings.dateFormat);
      onNotify('success', t.settings.restoreSuccess);
    } catch {
      onNotify('error', t.settings.restoreInvalidJson);
    }
  };

  const backupOverdue = (() => {
    if (records.length === 0) return false;
    if (!settings.lastBackupAt) return true;
    const diffDays = (Date.now() - new Date(settings.lastBackupAt).getTime()) / (1000 * 60 * 60 * 24);
    return diffDays >= settings.backupReminderDays;
  })();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* General Preferences & Company Management */}
      <form
        onSubmit={handleSaveGeneral}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-6"
      >
        <div className="border-b border-slate-200 pb-4">
          <h1 className="text-xl font-bold text-slate-900">{t.settings.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.settings.subtitle}</p>
        </div>

        <div className="space-y-4">
          <h2 className="text-base font-bold text-slate-900">{t.settings.generalSection}</h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="setting-driver-name" className="block text-sm font-semibold text-slate-800">
                {t.settings.driverNameLabel}
              </label>
              <input
                id="setting-driver-name"
                type="text"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder={t.settings.driverNamePlaceholder}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none"
              />
              <p className="mt-1 text-xs text-slate-500">{t.settings.driverNameHint}</p>
            </div>

            <div>
              <label htmlFor="setting-language" className="block text-sm font-semibold text-slate-800">
                {t.settings.languageLabel}
              </label>
              <select
                id="setting-language"
                value={language}
                onChange={(e) => handleLanguageImmediate(e.target.value as Language)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
              >
                <option value="ar">العربية (RTL)</option>
                <option value="de">Deutsch (LTR)</option>
              </select>
            </div>

            <div>
              <label htmlFor="setting-currency" className="block text-sm font-semibold text-slate-800">
                {t.settings.currencyLabel}
              </label>
              <select
                id="setting-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
              >
                <option value="EUR">EUR (€)</option>
                <option value="USD">USD ($)</option>
                <option value="CHF">CHF</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>

            <div>
              <label htmlFor="setting-date-format" className="block text-sm font-semibold text-slate-800">
                {t.settings.dateFormatLabel}
              </label>
              <select
                id="setting-date-format"
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value as DateFormatStyle)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-data text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
              >
                <option value="DD.MM.YYYY">DD.MM.YYYY (13.12.2026)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-13)</option>
                <option value="DD/MM/YYYY">DD/MM/YYYY (13/12/2026)</option>
              </select>
            </div>

            <div>
              <label htmlFor="setting-default-company" className="block text-sm font-semibold text-slate-800">
                {t.settings.defaultCompanyLabel}
              </label>
              <select
                id="setting-default-company"
                value={defaultCompany}
                onChange={(e) => setDefaultCompany(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-[#0F2942] focus:border-[#0F2942] focus:outline-none"
              >
                {companyDrafts.map((company) => (
                  <option key={company.name} value={company.name}>
                    {company.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Companies & Separate Parcel Rates */}
        <div className="border-t border-slate-200 pt-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">{t.settings.companiesSection}</h2>
            <p className="mt-1 text-xs text-slate-600">{t.settings.companiesDesc}</p>
          </div>

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/50">
            {companyDrafts.map((comp, idx) => (
              <div
                key={comp.name}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5"
              >
                <div className="min-w-[120px] flex-1">
                  <p className="text-sm font-bold text-[#0F2942]">{comp.name}</p>
                  {comp.name === defaultCompany && (
                    <p className="text-[11px] text-slate-500">{t.settings.defaultCompanyLabel}</p>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <label
                    htmlFor={`company-rate-${idx}`}
                    className="text-xs font-medium text-slate-600 whitespace-nowrap"
                  >
                    {t.settings.companyRateCol} ({currency})
                  </label>
                  <input
                    id={`company-rate-${idx}`}
                    data-testid={`company-rate-${comp.name.toLowerCase()}`}
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    value={comp.rateStr}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCompanyDrafts((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, rateStr: val } : item))
                      );
                    }}
                    className="min-h-[42px] w-28 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-data text-sm font-bold text-[#0F2942] focus:border-[#0F2942] focus:outline-none tabular-nums"
                  />

                  <button
                    type="button"
                    data-testid={`delete-company-${comp.name.toLowerCase()}`}
                    aria-label={`${t.settings.deleteCompanyBtn} ${comp.name}`}
                    disabled={companyDrafts.length <= 1}
                    onClick={() => handleDeleteCompany(comp.name)}
                    title={companyDrafts.length <= 1 ? t.settings.lastCompanyHint : t.settings.deleteCompanyBtn}
                    className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-red-200 bg-white text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:text-slate-300 disabled:hover:bg-white"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-500">{t.settings.defaultRateHint}</p>

          {/* Add New Company Row */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center pt-1">
            <input
              id="new-company-name"
              type="text"
              aria-label={t.settings.addCompanyPlaceholder}
              placeholder={t.settings.addCompanyPlaceholder}
              value={newCompanyName}
              onChange={(e) => setNewCompanyName(e.target.value)}
              className="min-h-[44px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none"
            />
            <input
              id="new-company-rate"
              type="number"
              inputMode="decimal"
              aria-label={`${t.settings.companyRateCol} (${currency})`}
              min={0}
              step="0.01"
              value={newCompanyRateStr}
              onChange={(e) => setNewCompanyRateStr(e.target.value)}
              className="min-h-[44px] w-full sm:w-28 rounded-xl border border-slate-300 bg-white px-3 py-2 font-data text-sm font-bold text-[#0F2942] focus:border-[#0F2942] focus:outline-none tabular-nums"
            />
            <button
              id="add-company-btn"
              type="button"
              onClick={handleAddCompany}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#0F2942] bg-white px-4 py-2 text-sm font-semibold text-[#0F2942] hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t.settings.addCompanyBtn}</span>
            </button>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4">
          <button
            type="submit"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F2942] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173B5E]"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>{t.settings.saveSettingsBtn}</span>
          </button>
        </div>
      </form>

      {/* Backup & Restore */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">{t.settings.backupSection}</h2>
        <p className="text-sm text-slate-600">{t.settings.autoSaveInfo}</p>

        {backupOverdue && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs font-medium text-amber-900">
            {t.settings.backupReminderAlert}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
            <p className="text-xs text-slate-500">{t.settings.lastBackupLabel}</p>
            <p className="mt-1 font-data text-sm font-semibold text-slate-900 tabular-nums">
              {settings.lastBackupAt
                ? formatDateDisplay(settings.lastBackupAt.slice(0, 10), dateFormat)
                : t.settings.neverBackedUp}
            </p>
          </div>

          <div>
            <label htmlFor="setting-reminder-days" className="block text-xs font-semibold text-slate-700">
              {t.settings.reminderDaysLabel}
            </label>
            <input
              id="setting-reminder-days"
              type="number"
              min={1}
              max={365}
              value={reminderDaysStr}
              onChange={(e) => setReminderDaysStr(e.target.value)}
              onBlur={async () => {
                const n = Number.parseInt(reminderDaysStr || '7', 10);
                if (Number.isInteger(n) && n >= 1) {
                  await onUpdateSettings({ ...settings, backupReminderDays: n });
                }
              }}
              className="mt-1 min-h-[40px] w-32 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-data text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F2942] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173B5E]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t.actions.downloadBackup}</span>
          </button>
        </div>

        <div className="border-t border-slate-200 pt-4 space-y-3">
          <p className="text-xs text-slate-600">{t.settings.restoreHint}</p>
          <div className="flex flex-col gap-2 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="restoreMode"
                checked={restoreMode === 'replace'}
                onChange={() => setRestoreMode('replace')}
              />
              <span>{t.settings.restoreModeReplace}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="restoreMode"
                checked={restoreMode === 'merge'}
                onChange={() => setRestoreMode('merge')}
              />
              <span>{t.settings.restoreModeMerge}</span>
            </label>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{t.actions.restoreBackup}</span>
          </button>
        </div>
      </section>

      {/* PWA Install Section */}
      {!isInstalled && (isInstallable || isIOS) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900">{t.settings.appSection}</h2>
          <p className="text-sm text-slate-600">{t.settings.appDesc}</p>
          {isInstallable ? (
            <button
              type="button"
              onClick={onInstallPwa}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <Smartphone className="h-4 w-4" aria-hidden="true" />
              <span>{t.actions.installApp}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowIosGuide(true)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Smartphone className="h-4 w-4" aria-hidden="true" />
              <span>{t.actions.installIos}</span>
            </button>
          )}
        </section>
      )}

      {/* Danger Zone: Wipe All Data with Double Confirmation */}
      <section className="rounded-2xl border border-red-200 bg-white p-5 sm:p-6 space-y-3">
        <h2 className="text-base font-bold text-red-700">{t.settings.dangerSection}</h2>
        <p className="text-sm text-slate-600">{t.settings.dangerDesc}</p>
        <button
          type="button"
          onClick={() => {
            setWipeStep(1);
            setWipeConfirmInput('');
            setShowWipeModal(true);
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>{t.settings.wipeBtn}</span>
        </button>
      </section>

      {/* Double-Confirmation Wipe Modal */}
      {showWipeModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wipe-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden="true" />
              <h2 id="wipe-modal-title" className="text-lg font-bold">
                {t.settings.wipeStep1Title}
              </h2>
            </div>

            {wipeStep === 1 ? (
              <>
                <p className="mt-3 text-sm text-slate-600">{t.settings.wipeStep1Body}</p>
                <div className="mt-5 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowWipeModal(false)}
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {t.actions.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWipeStep(2)}
                    className="min-h-[44px] rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                  >
                    {t.actions.confirmDelete}
                  </button>
                </div>
              </>
            ) : (
              <>
                <label htmlFor="wipe-confirm-input" className="mt-3 block text-sm font-semibold text-slate-800">
                  {t.settings.wipeStep2Prompt}
                </label>
                <input
                  id="wipe-confirm-input"
                  type="text"
                  value={wipeConfirmInput}
                  onChange={(e) => setWipeConfirmInput(e.target.value)}
                  placeholder={t.settings.wipeConfirmWord}
                  className="mt-2 min-h-[44px] w-full rounded-xl border border-red-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-red-600 focus:outline-none"
                />
                <div className="mt-5 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowWipeModal(false)}
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {t.actions.cancel}
                  </button>
                  <button
                    type="button"
                    disabled={wipeConfirmInput.trim().toUpperCase() !== t.settings.wipeConfirmWord.toUpperCase()}
                    onClick={async () => {
                      await onWipeAllData();
                      setShowWipeModal(false);
                      onNotify('success', t.settings.wipeSuccess);
                    }}
                    className="min-h-[44px] rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-40"
                  >
                    {t.settings.wipeFinalBtn}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* iOS Safari Install Guide Modal */}
      {showIosGuide && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">{t.offline.iosGuideTitle}</h3>
            <p className="mt-3 text-sm text-slate-700">{t.offline.iosGuideStep1}</p>
            <p className="mt-2 text-sm text-slate-700">{t.offline.iosGuideStep2}</p>
            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-[#0F2942] py-2 text-sm font-semibold text-white"
            >
              {t.actions.close}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import {
  AlertTriangle,
  Check,
  Download,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useRef, useState } from 'react';
import type { Translations } from '../i18n/translations';
import {
  type AppSettings,
  type CurrencyCode,
  type DateFormatStyle,
  type Language,
  PARCEL_COMPANIES,
  type ParcelCompany,
  type WorkDayRecord,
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
  const [defaultRateStr, setDefaultRateStr] = useState(String(settings.defaultRate));
  const [defaultCompany, setDefaultCompany] = useState<ParcelCompany>(
    settings.defaultCompany ?? 'Temu'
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

  const handleSaveGeneral = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedRate = Number(defaultRateStr.replace(',', '.'));
    const parsedReminder = Number.parseInt(reminderDaysStr || '7', 10);

    if (!Number.isFinite(parsedRate) || parsedRate < 0) {
      onNotify('error', t.logForm.errNegativeNumber);
      return;
    }

    const rateChanged = roundCurrency(parsedRate) !== roundCurrency(settings.defaultRate);
    const companyChanged = defaultCompany !== (settings.defaultCompany ?? 'Temu');

    const next: AppSettings = {
      ...settings,
      defaultRate: roundCurrency(parsedRate),
      // If user explicitly changed default rate in Settings, clear lastSavedRate override for future new days,
      // while NEVER touching any previously saved WorkDayRecord!
      lastSavedRate: rateChanged ? null : settings.lastSavedRate,
      defaultCompany,
      lastSavedCompany: companyChanged ? null : settings.lastSavedCompany,
      currency,
      language,
      dateFormat,
      backupReminderDays: Number.isInteger(parsedReminder) && parsedReminder >= 1 ? parsedReminder : 7,
    };

    await onUpdateSettings(next);
    onNotify('success', t.settings.settingsSaved);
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
      setDefaultRateStr(String(parsed.data.settings.defaultRate));
      setDefaultCompany(parsed.data.settings.defaultCompany ?? 'Temu');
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
      {/* General Preferences */}
      <form
        onSubmit={handleSaveGeneral}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="border-b border-slate-200 pb-4">
          <h1 className="text-xl font-bold text-slate-900">{t.settings.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{t.settings.subtitle}</p>
        </div>

        <h2 className="text-base font-bold text-slate-900">{t.settings.generalSection}</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            <label htmlFor="setting-default-rate" className="block text-sm font-semibold text-slate-800">
              {t.settings.defaultRateLabel} ({currency})
            </label>
            <input
              id="setting-default-rate"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={defaultRateStr}
              onChange={(e) => setDefaultRateStr(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-data text-sm font-bold text-[#0F2942] focus:border-[#0F2942] focus:outline-none tabular-nums"
            />
            <p className="mt-1 text-xs text-slate-500">{t.settings.defaultRateHint}</p>
          </div>

          <div>
            <label htmlFor="setting-default-company" className="block text-sm font-semibold text-slate-800">
              {t.settings.defaultCompanyLabel}
            </label>
            <select
              id="setting-default-company"
              value={defaultCompany}
              onChange={(e) => setDefaultCompany(e.target.value as ParcelCompany)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-[#0F2942] focus:border-[#0F2942] focus:outline-none"
            >
              {PARCEL_COMPANIES.map((company) => (
                <option key={company} value={company}>
                  {company}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-1">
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

import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Plus,
  PlusCircle,
  Settings as SettingsIcon,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnalyticsAndReportsView } from './components/AnalyticsAndReportsView';
import { DashboardView } from './components/DashboardView';
import { DayDetailsModal } from './components/DayDetailsModal';
import { HistoryView } from './components/HistoryView';
import { LogDayView } from './components/LogDayView';
import { SettingsView } from './components/SettingsView';
import {
  clearAllDatabase,
  deleteWorkDay,
  getAllWorkDays,
  getSettings,
  replaceAllData,
  saveSettings,
  saveWorkDay,
} from './db/indexedDb';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { TRANSLATIONS } from './i18n/translations';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type CompanyFilter,
  type NavTab,
  type WorkDayRecord,
} from './types/tracker';
import { computeDashboardStats, getTodayIsoDate } from './utils/calculations';

interface ToastState {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [records, setRecords] = useState<WorkDayRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [editingRecord, setEditingRecord] = useState<WorkDayRecord | null>(null);
  const [detailsRecord, setDetailsRecord] = useState<WorkDayRecord | null>(null);
  const [companyFilter, setCompanyFilter] = useState<CompanyFilter>('all');
  const [toast, setToast] = useState<ToastState | null>(null);

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const t = TRANSLATIONS[settings.language];

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ id: Date.now(), type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Sync HTML dir & lang attributes immediately on language change
  useEffect(() => {
    document.documentElement.lang = settings.language;
    document.documentElement.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
  }, [settings.language]);

  // Initial load from IndexedDB
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [loadedRecords, loadedSettings] = await Promise.all([
          getAllWorkDays(),
          getSettings(),
        ]);
        if (!active) return;
        setRecords(loadedRecords);
        setSettings(loadedSettings);
      } catch (err) {
        console.error('Failed to load IndexedDB:', err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const todayStr = getTodayIsoDate();
  const configuredCompanyNames = useMemo(
    () => settings.companies.map((c) => c.name),
    [settings.companies]
  );

  const stats = useMemo(
    () => computeDashboardStats(records, todayStr, companyFilter, configuredCompanyNames),
    [records, todayStr, companyFilter, configuredCompanyNames]
  );

  const handleOpenNewLog = () => {
    setEditingRecord(null);
    setActiveTab('log');
  };

  const handleSaveRecord = async (record: WorkDayRecord, isEdit: boolean) => {
    await saveWorkDay(record);
    const updatedSettings: AppSettings = {
      ...settings,
      lastSavedRate: record.ratePerParcel,
      lastSavedRatesByCompany: {
        ...(settings.lastSavedRatesByCompany ?? {}),
        [record.company]: record.ratePerParcel,
      },
      lastSavedCompany: record.company,
    };
    await saveSettings(updatedSettings);
    const reloaded = await getAllWorkDays();
    setRecords(reloaded);
    setSettings(updatedSettings);
    setEditingRecord(null);
    setActiveTab('dashboard');
    notify('success', isEdit ? t.logForm.updatedSuccess : t.logForm.savedSuccess);
  };

  const handleDeleteRecord = async (id: string) => {
    await deleteWorkDay(id);
    const reloaded = await getAllWorkDays();
    setRecords(reloaded);
    notify('success', t.history.deletedSuccess);
  };

  const handleUpdateSettings = async (next: AppSettings) => {
    if (next.language !== settings.language) {
      setToast(null);
    }
    await saveSettings(next);
    setSettings(next);
  };

  const handleRestoreBackup = async (
    backupRecords: WorkDayRecord[],
    backupSettings: AppSettings,
    mode: 'replace' | 'merge'
  ) => {
    if (mode === 'replace') {
      await replaceAllData(backupRecords, backupSettings);
      const reloaded = await getAllWorkDays();
      setRecords(reloaded);
      setSettings(backupSettings);
    } else {
      const existingByKey = new Set(records.map((r) => `${r.date}__${r.company ?? 'Temu'}`));
      const merged = [...records];
      for (const rec of backupRecords) {
        const k = `${rec.date}__${rec.company ?? 'Temu'}`;
        if (!existingByKey.has(k)) {
          merged.push(rec);
          existingByKey.add(k);
        }
      }
      await replaceAllData(merged, settings);
      const reloaded = await getAllWorkDays();
      setRecords(reloaded);
    }
  };

  const handleWipeAllData = async () => {
    await clearAllDatabase();
    const resetSettings: AppSettings = {
      ...DEFAULT_SETTINGS,
      language: settings.language,
    };
    await saveSettings(resetSettings);
    setRecords([]);
    setSettings(resetSettings);
    setEditingRecord(null);
    setDetailsRecord(null);
  };

  const navItems: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'log', label: t.nav.log, icon: PlusCircle },
    { id: 'history', label: t.nav.history, icon: ClipboardList },
    { id: 'analytics', label: t.nav.analytics, icon: BarChart3 },
    { id: 'settings', label: t.nav.settings, icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 lg:pb-10">
      {/* Desktop Top Bar (3-zone contract) */}
      <header className="no-print sticky top-0 z-30 hidden lg:block border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="text-lg font-extrabold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0"
          >
            {t.brandName}
          </button>

          <nav aria-label="Primary" className="flex items-center gap-6">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'log') setEditingRecord(null);
                    setActiveTab(item.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#0F2942]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[13px] h-0.5 bg-[#0F2942]" />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleOpenNewLog}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#173B5E] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{t.actions.newDayCta.replace(/^\+\s*/, '')}</span>
          </button>
        </div>
      </header>

      {/* Mobile Compact Top App Bar (52px height) */}
      <header className="no-print sticky top-0 z-30 flex h-[52px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className="text-base font-extrabold text-[#0F2942] truncate"
        >
          {t.brandName}
        </button>
        <button
          type="button"
          onClick={handleOpenNewLog}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[#0F2942] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.nav.log}</span>
        </button>
      </header>

      {/* Offline Indicator */}
      {!isOnline && (
        <div className="no-print bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs font-medium text-amber-900 flex items-center justify-center gap-2">
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t.offline.offlineBanner}</span>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 end-4 z-50 max-w-sm lg:bottom-6 lg:end-6"
        >
          <div
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-white text-emerald-800'
                : 'border-red-200 bg-white text-red-700'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label={t.actions.close}
              className="text-slate-400 hover:text-slate-700 px-1 text-xs font-bold"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6">
        {loading ? (
          <div className="space-y-4">
            <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-24 rounded-xl bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          </div>
        ) : activeTab === 'dashboard' ? (
          <DashboardView
            stats={stats}
            recentRecords={records}
            settings={settings}
            companyFilter={companyFilter}
            onCompanyFilterChange={setCompanyFilter}
            t={t}
            onLogNew={handleOpenNewLog}
            onViewHistory={() => setActiveTab('history')}
            onOpenRecordDetails={(rec) => setDetailsRecord(rec)}
          />
        ) : activeTab === 'log' ? (
          <LogDayView
            records={records}
            settings={settings}
            editingRecord={editingRecord}
            t={t}
            onSaveRecord={handleSaveRecord}
            onSwitchToEdit={(existing) => setEditingRecord(existing)}
            onCancel={() => {
              setEditingRecord(null);
              setActiveTab('dashboard');
            }}
          />
        ) : activeTab === 'history' ? (
          <HistoryView
            records={records}
            settings={settings}
            t={t}
            onEditRecord={(rec) => {
              setEditingRecord(rec);
              setActiveTab('log');
            }}
            onDeleteRecord={handleDeleteRecord}
            onOpenDetails={(rec) => setDetailsRecord(rec)}
            onLogNew={handleOpenNewLog}
          />
        ) : activeTab === 'analytics' ? (
          <AnalyticsAndReportsView records={records} settings={settings} t={t} />
        ) : (
          <SettingsView
            settings={settings}
            records={records}
            t={t}
            isInstallable={isInstallable}
            isInstalled={isInstalled}
            isIOS={isIOS}
            onInstallPwa={install}
            onUpdateSettings={handleUpdateSettings}
            onRestoreBackup={handleRestoreBackup}
            onWipeAllData={handleWipeAllData}
            onNotify={notify}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (5 Tabs, 64px height) */}
      <nav
        aria-label="Mobile Navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'log') setEditingRecord(null);
                  setActiveTab(item.id);
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex h-full min-w-[44px] flex-col items-center justify-center gap-1 px-1 transition-colors ${
                  active ? 'text-[#0F2942] font-bold' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="text-[10px] leading-none truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Day Details Modal */}
      <DayDetailsModal
        record={detailsRecord}
        settings={settings}
        t={t}
        onClose={() => setDetailsRecord(null)}
        onEdit={(rec) => {
          setEditingRecord(rec);
          setActiveTab('log');
        }}
        onDelete={handleDeleteRecord}
      />
    </div>
  );
}

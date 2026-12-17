import { ArrowUpDown, Calendar, Eye, Pencil, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type {
  AppSettings,
  CompanyFilter,
  WorkDayRecord,
} from '../types/tracker';
import {
  computeDayEarnings,
  formatCurrency,
  formatDateDisplay,
  formatNumber,
  getOrderedCompanies,
} from '../utils/calculations';

interface HistoryViewProps {
  records: WorkDayRecord[];
  settings: AppSettings;
  t: Translations;
  onEditRecord: (record: WorkDayRecord) => void;
  onDeleteRecord: (id: string) => Promise<void>;
  onOpenDetails: (record: WorkDayRecord) => void;
  onLogNew: () => void;
}

export function HistoryView({
  records,
  settings,
  t,
  onEditRecord,
  onDeleteRecord,
  onOpenDetails,
  onLogNew,
}: HistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [companyFilter, setCompanyFilter] = useState<CompanyFilter>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<WorkDayRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const r of records) {
      years.add(r.date.slice(0, 4));
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [records]);

  const availableCompanies = useMemo(
    () =>
      getOrderedCompanies(
        settings.companies.map((c) => c.name),
        records
      ),
    [settings.companies, records]
  );

  const monthNames = useMemo(() => {
    const locale = settings.language === 'ar' ? 'ar-EG' : 'de-DE';
    return Array.from({ length: 12 }, (_, idx) => {
      const m = String(idx + 1).padStart(2, '0');
      const label = new Intl.DateTimeFormat(locale, { month: 'long' }).format(
        new Date(Date.UTC(2026, idx, 15))
      );
      return { value: m, label };
    });
  }, [settings.language]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records
      .filter((r) => {
        const recCompany = r.company ?? 'Temu';
        if (companyFilter !== 'all' && recCompany !== companyFilter) return false;
        if (yearFilter !== 'all' && r.date.slice(0, 4) !== yearFilter) return false;
        if (monthFilter !== 'all' && r.date.slice(5, 7) !== monthFilter) return false;
        if (q) {
          const formatted = formatDateDisplay(r.date, settings.dateFormat).toLowerCase();
          const germanDate = formatDateDisplay(r.date, 'DD.MM.YYYY').toLowerCase();
          const matchesDate =
            r.date.includes(q) || formatted.includes(q) || germanDate.includes(q);
          const matchesNotes = r.notes.toLowerCase().includes(q);
          const matchesCompany = recCompany.toLowerCase().includes(q);
          if (!matchesDate && !matchesNotes && !matchesCompany) return false;
        }
        return true;
      })
      .slice()
      .sort((a, b) => {
        const cmp =
          sortOrder === 'newest' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date);
        if (cmp !== 0) return cmp;
        return (a.company ?? 'Temu').localeCompare(b.company ?? 'Temu');
      });
  }, [records, companyFilter, yearFilter, monthFilter, searchQuery, sortOrder, settings.dateFormat]);

  const handleConfirmDelete = async () => {
    if (!confirmDeleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteRecord(confirmDeleteTarget.id);
      setConfirmDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{t.history.title}</h1>
            <p className="mt-1 text-sm text-slate-600">{t.history.subtitle}</p>
          </div>
          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {t.history.showingCount}: {formatNumber(filteredRecords.length)}
          </span>
        </div>

        {/* Search, Filter & Sort Controls */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative sm:col-span-2 lg:col-span-4">
            <Search
              className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label={t.history.searchPlaceholder}
              placeholder={t.history.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white ps-10 pe-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label={t.history.colCompany}
              data-testid="history-company-filter"
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value as CompanyFilter)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-[#0F2942] focus:outline-none"
            >
              <option value="all">{t.history.companyAll}</option>
              {availableCompanies.map((company) => (
                <option key={company} value={company}>
                  {company}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label={t.analytics.selectMonth}
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
            >
              <option value="all">{t.history.monthAll}</option>
              {monthNames.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label={t.analytics.selectYear}
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
            >
              <option value="all">{t.history.yearAll}</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
            >
              <ArrowUpDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{sortOrder === 'newest' ? t.history.sortNewest : t.history.sortOldest}</span>
            </button>
          </div>
        </div>

        {/* Empty or Filtered Empty State */}
        {records.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center">
            <Calendar className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
            <p className="mt-3 text-base font-bold text-slate-900">{t.history.emptyTitle}</p>
            <button
              type="button"
              onClick={onLogNew}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-[#0F2942] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173B5E]"
            >
              {t.actions.newDayCta}
            </button>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center">
            <p className="text-sm font-medium text-slate-600">{t.history.emptyFiltered}</p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="mt-5 hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 pe-3 text-start">{t.history.colDate}</th>
                    <th className="py-3 px-3 text-start">{t.history.colCompany}</th>
                    <th className="py-3 px-3 text-end">{t.history.colDelivered}</th>
                    <th className="py-3 px-3 text-end">{t.history.colReturned}</th>
                    <th className="py-3 px-3 text-end">{t.history.colRate}</th>
                    <th className="py-3 px-3 text-end">{t.history.colEarnings}</th>
                    <th className="py-3 px-3 text-start">{t.history.colNotes}</th>
                    <th className="py-3 ps-3 text-end">{t.history.colActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((rec) => {
                    const earnings = computeDayEarnings(rec);
                    const dateLabel = formatDateDisplay(rec.date, settings.dateFormat);
                    const companyName = rec.company ?? 'Temu';
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/80">
                        <td className="py-3 pe-3 font-data font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {dateLabel}
                        </td>
                        <td className="py-3 px-3 font-semibold text-[#0F2942] whitespace-nowrap">
                          {companyName}
                        </td>
                        <td className="py-3 px-3 text-end font-data font-semibold text-emerald-700 tabular-nums">
                          <span dir="ltr" className="inline-block">{formatNumber(rec.delivered)}</span>
                        </td>
                        <td className="py-3 px-3 text-end font-data font-semibold text-red-600 tabular-nums">
                          <span dir="ltr" className="inline-block">{formatNumber(rec.returned)}</span>
                        </td>
                        <td className="py-3 px-3 text-end font-data text-slate-700 tabular-nums whitespace-nowrap">
                          <span dir="ltr" className="inline-block">{formatCurrency(rec.ratePerParcel, settings.currency)}</span>
                        </td>
                        <td className="py-3 px-3 text-end font-data font-bold text-emerald-700 tabular-nums whitespace-nowrap">
                          <span dir="ltr" className="inline-block">{formatCurrency(earnings, settings.currency)}</span>
                        </td>
                        <td className="py-3 px-3 max-w-[220px] truncate text-slate-600" title={rec.notes}>
                          {rec.notes || '—'}
                        </td>
                        <td className="py-3 ps-3 text-end">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`${t.actions.details} ${dateLabel}`}
                              onClick={() => onOpenDetails(rec)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                            >
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`${t.actions.edit} ${dateLabel}`}
                              onClick={() => onEditRecord(rec)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#0F2942] hover:bg-slate-200/70"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              aria-label={`${t.actions.delete} ${dateLabel}`}
                              onClick={() => setConfirmDeleteTarget(rec)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="mt-4 divide-y divide-slate-200 md:hidden">
              {filteredRecords.map((rec) => {
                const earnings = computeDayEarnings(rec);
                const dateLabel = formatDateDisplay(rec.date, settings.dateFormat);
                return (
                  <div key={rec.id} className="py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenDetails(rec)}
                        className="text-start flex-1"
                      >
                        <p className="font-data text-sm font-bold text-slate-900 tabular-nums">
                          <span>{dateLabel}</span>
                          <span className="mx-1.5 text-slate-300">·</span>
                          <span className="font-sans font-semibold text-[#0F2942]">
                            {rec.company ?? 'Temu'}
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-slate-600 tabular-nums">
                          <span className="font-semibold text-emerald-700">
                            {rec.delivered} {t.history.colDelivered}
                          </span>
                          {' · '}
                          <span className="font-semibold text-red-600">
                            {rec.returned} {t.history.colReturned}
                          </span>
                          {' · '}
                          <span dir="ltr">{formatCurrency(rec.ratePerParcel, settings.currency)}</span>
                        </p>
                        {rec.notes && (
                          <p className="mt-1 text-xs text-slate-500 line-clamp-1">{rec.notes}</p>
                        )}
                      </button>
                      <div className="text-end shrink-0">
                        <p className="font-data text-base font-extrabold text-emerald-700 tabular-nums" dir="ltr">
                          {formatCurrency(earnings, settings.currency)}
                        </p>
                        <div className="mt-1.5 flex items-center justify-end gap-1">
                          <button
                            type="button"
                            aria-label={`${t.actions.edit} ${dateLabel}`}
                            onClick={() => onEditRecord(rec)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-[#0F2942] hover:bg-slate-100"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`${t.actions.delete} ${dateLabel}`}
                            onClick={() => setConfirmDeleteTarget(rec)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Accessible Delete Confirmation Modal */}
      {confirmDeleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 id="delete-modal-title" className="text-lg font-bold text-slate-900">
              {t.history.deleteTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {t.history.deleteMessage}{' '}
              <span className="font-data font-bold text-slate-900 tabular-nums">
                {formatDateDisplay(confirmDeleteTarget.date, settings.dateFormat)}
              </span>{' '}
              <span className="font-semibold text-[#0F2942]">
                ({confirmDeleteTarget.company ?? 'Temu'})
              </span>
              ?
            </p>
            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDeleteTarget(null)}
                disabled={deleting}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t.actions.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="min-h-[44px] rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {t.actions.confirmDelete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

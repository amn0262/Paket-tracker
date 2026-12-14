import { Pencil, Trash2, X } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type { AppSettings, WorkDayRecord } from '../types/tracker';
import {
  computeDayEarnings,
  computeDayProcessed,
  computeDayReturnRate,
  formatCurrency,
  formatDateDisplay,
  formatNumber,
} from '../utils/calculations';

interface DayDetailsModalProps {
  record: WorkDayRecord | null;
  settings: AppSettings;
  t: Translations;
  onClose: () => void;
  onEdit: (record: WorkDayRecord) => void;
  onDelete: (id: string) => Promise<void>;
}

export function DayDetailsModal({
  record,
  settings,
  t,
  onClose,
  onEdit,
  onDelete,
}: DayDetailsModalProps) {
  if (!record) return null;

  const earnings = computeDayEarnings(record);
  const processed = computeDayProcessed(record);
  const returnRate = computeDayReturnRate(record);
  const dateLabel = formatDateDisplay(record.date, settings.dateFormat);

  const weekdayName = new Intl.DateTimeFormat(settings.language === 'ar' ? 'ar-EG' : 'de-DE', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${record.date}T12:00:00Z`));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-details-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 backdrop-blur-xs"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 id="day-details-title" className="text-lg font-bold text-slate-900">
              {t.history.detailsTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600 tabular-nums">
              {weekdayName} · <span className="font-data font-semibold">{dateLabel}</span> ·{' '}
              <span className="font-bold text-[#0F2942]">{record.company ?? 'Temu'}</span>
            </p>
          </div>
          <button
            type="button"
            aria-label={t.actions.close}
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
            <p className="text-xs text-slate-500">{t.history.colEarnings}</p>
            <p className="mt-1 text-start font-data text-2xl font-extrabold text-emerald-700 tabular-nums">
              <span dir="ltr" className="inline-block">{formatCurrency(earnings, settings.currency)}</span>
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
            <p className="text-xs text-slate-500">{t.history.colRate}</p>
            <p className="mt-1 text-start font-data text-2xl font-bold text-[#0F2942] tabular-nums">
              <span dir="ltr" className="inline-block">{formatCurrency(record.ratePerParcel, settings.currency)}</span>
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
            <p className="text-xs text-slate-500">{t.history.colDelivered}</p>
            <p className="mt-1 text-start font-data text-xl font-bold text-emerald-700 tabular-nums">
              <span dir="ltr" className="inline-block">{formatNumber(record.delivered)}</span>
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
            <p className="text-xs text-slate-500">{t.history.colReturned}</p>
            <p className="mt-1 text-start font-data text-xl font-bold text-red-600 tabular-nums">
              <span dir="ltr" className="inline-block">{formatNumber(record.returned)}</span>
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
            <p className="text-xs text-slate-500">{t.history.processedItems}</p>
            <p className="mt-1 text-start font-data text-lg font-bold text-slate-900 tabular-nums">
              <span dir="ltr" className="inline-block">{formatNumber(processed)}</span>
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
            <p className="text-xs text-slate-500">{t.history.returnShare}</p>
            <p className="mt-1 text-start font-data text-lg font-bold text-slate-900 tabular-nums">
              <span dir="ltr" className="inline-block">{formatNumber(returnRate, 1)}%</span>
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 p-3.5">
          <p className="text-xs font-semibold text-slate-500">{t.history.colNotes}</p>
          <p className="mt-1 text-sm text-slate-800">{record.notes || t.history.noNotes}</p>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={async () => {
              await onDelete(record.id);
              onClose();
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>{t.actions.delete}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(record);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F2942] px-5 py-2 text-sm font-semibold text-white hover:bg-[#173B5E]"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            <span>{t.actions.edit}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

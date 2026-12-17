import { AlertTriangle, Check, Minus, Plus } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import type { Translations } from '../i18n/translations';
import type {
  AppSettings,
  ParcelCompany,
  WorkDayRecord,
} from '../types/tracker';
import {
  computeDayEarnings,
  computeDayProcessed,
  computeDayReturnRate,
  formatCurrency,
  formatDateDisplay,
  formatNumber,
  getRateForCompany,
  getTodayIsoDate,
  isValidIsoDate,
  roundCurrency,
} from '../utils/calculations';

interface LogDayViewProps {
  records: WorkDayRecord[];
  settings: AppSettings;
  editingRecord: WorkDayRecord | null;
  t: Translations;
  onSaveRecord: (record: WorkDayRecord, isEdit: boolean) => Promise<void>;
  onSwitchToEdit: (existing: WorkDayRecord) => void;
  onCancel: () => void;
}

export function LogDayView({
  records,
  settings,
  editingRecord,
  t,
  onSaveRecord,
  onSwitchToEdit,
  onCancel,
}: LogDayViewProps) {
  const isEdit = !!editingRecord;
  const availableCompanies = useMemo(() => {
    const names = settings.companies.map((c) => c.name);
    if (editingRecord?.company && !names.includes(editingRecord.company)) {
      return [...names, editingRecord.company];
    }
    return names.length > 0 ? names : ['Temu'];
  }, [settings.companies, editingRecord]);

  const initialCompany: ParcelCompany = editingRecord
    ? (editingRecord.company ?? availableCompanies[0])
    : (settings.lastSavedCompany && availableCompanies.includes(settings.lastSavedCompany)
        ? settings.lastSavedCompany
        : availableCompanies.includes(settings.defaultCompany)
        ? settings.defaultCompany
        : availableCompanies[0]);

  const initialRate = editingRecord
    ? editingRecord.ratePerParcel
    : getRateForCompany(settings, initialCompany).rate;

  const [date, setDate] = useState<string>(editingRecord?.date ?? getTodayIsoDate());
  const [company, setCompany] = useState<ParcelCompany>(initialCompany);
  const [deliveredStr, setDeliveredStr] = useState<string>(
    editingRecord ? String(editingRecord.delivered) : ''
  );
  const [returnedStr, setReturnedStr] = useState<string>(
    editingRecord ? String(editingRecord.returned) : '0'
  );
  const [rateStr, setRateStr] = useState<string>(String(initialRate));
  const [notes, setNotes] = useState<string>(editingRecord?.notes ?? '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingRecord) {
      setDate(editingRecord.date);
      setCompany(editingRecord.company ?? availableCompanies[0]);
      setDeliveredStr(String(editingRecord.delivered));
      setReturnedStr(String(editingRecord.returned));
      setRateStr(String(editingRecord.ratePerParcel));
      setNotes(editingRecord.notes);
    } else {
      const nextComp =
        settings.lastSavedCompany && availableCompanies.includes(settings.lastSavedCompany)
          ? settings.lastSavedCompany
          : availableCompanies.includes(settings.defaultCompany)
          ? settings.defaultCompany
          : availableCompanies[0];
      setDate(getTodayIsoDate());
      setCompany(nextComp);
      setDeliveredStr('');
      setReturnedStr('0');
      setRateStr(String(getRateForCompany(settings, nextComp).rate));
      setNotes('');
    }
    setErrorMsg(null);
  }, [editingRecord, settings, availableCompanies]);

  const rateLookup = useMemo(() => getRateForCompany(settings, company), [settings, company]);

  const duplicateExisting = useMemo(() => {
    return (
      records.find(
        (r) =>
          r.date === date &&
          (r.company ?? 'Temu') === company &&
          r.id !== editingRecord?.id
      ) ?? null
    );
  }, [records, date, company, editingRecord?.id]);

  const deliveredNum = Math.max(0, Number.parseInt(deliveredStr || '0', 10) || 0);
  const returnedNum = Math.max(0, Number.parseInt(returnedStr || '0', 10) || 0);
  const rateNum = Math.max(0, Number.parseFloat(rateStr.replace(',', '.') || '0') || 0);

  const liveEarnings = computeDayEarnings({ delivered: deliveredNum, ratePerParcel: rateNum });
  const liveProcessed = computeDayProcessed({ delivered: deliveredNum, returned: returnedNum });
  const liveReturnRate = computeDayReturnRate({ delivered: deliveredNum, returned: returnedNum });

  const stepCount = (
    setter: React.Dispatch<React.SetStateAction<string>>,
    currentStr: string,
    delta: number
  ) => {
    const val = Math.max(0, (Number.parseInt(currentStr || '0', 10) || 0) + delta);
    setter(String(val));
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!isValidIsoDate(date)) {
      setErrorMsg(t.logForm.errInvalidDate);
      return;
    }

    if (duplicateExisting) {
      setErrorMsg(t.logForm.duplicateWarningBody);
      return;
    }

    const parsedDelivered = Number(deliveredStr === '' ? 0 : deliveredStr);
    const parsedReturned = Number(returnedStr === '' ? 0 : returnedStr);
    const parsedRate = Number(rateStr.replace(',', '.'));

    if (
      !Number.isInteger(parsedDelivered) ||
      parsedDelivered < 0 ||
      !Number.isInteger(parsedReturned) ||
      parsedReturned < 0 ||
      !Number.isFinite(parsedRate) ||
      parsedRate < 0
    ) {
      setErrorMsg(t.logForm.errNegativeNumber);
      return;
    }

    if (parsedDelivered === 0 && parsedReturned === 0) {
      setErrorMsg(t.logForm.errZeroParcels);
      return;
    }

    setSubmitting(true);
    try {
      const nowIso = new Date().toISOString();
      const record: WorkDayRecord = {
        id: editingRecord?.id ?? `day_${date}_${company}_${Date.now()}`,
        date,
        company,
        delivered: parsedDelivered,
        returned: parsedReturned,
        ratePerParcel: roundCurrency(parsedRate),
        notes: notes.trim(),
        createdAt: editingRecord?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };
      await onSaveRecord(record, isEdit);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="border-b border-slate-200 pb-4">
          <h1 className="text-xl font-bold text-slate-900">
            {isEdit ? t.logForm.editTitle : t.logForm.createTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{t.logForm.subtitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5" noValidate>
          {/* Date & Company Selector */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="work-date" className="block text-sm font-semibold text-slate-800">
                {t.logForm.dateLabel}
              </label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <input
                  id="work-date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setErrorMsg(null);
                  }}
                  className="min-h-[44px] w-full sm:w-48 rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-data text-sm text-slate-900 focus:border-[#0F2942] focus:outline-none"
                  required
                />
                {isValidIsoDate(date) && (
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {formatDateDisplay(date, settings.dateFormat)}
                  </span>
                )}
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-800">
                {t.logForm.companyLabel}
              </span>
              <div
                role="group"
                aria-label={t.logForm.companyLabel}
                className="mt-1.5 flex flex-wrap gap-2"
              >
                {availableCompanies.map((comp) => {
                  const active = company === comp;
                  return (
                    <button
                      key={comp}
                      type="button"
                      data-testid={`select-company-${comp.toLowerCase()}`}
                      aria-pressed={active}
                      onClick={() => {
                        setCompany(comp);
                        if (!isEdit) {
                          setRateStr(String(getRateForCompany(settings, comp).rate));
                        }
                        setErrorMsg(null);
                      }}
                      className={`min-h-[44px] flex-1 min-w-[100px] rounded-xl border px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#0F2942] bg-[#0F2942] text-white'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {comp}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Duplicate Date Guard */}
          {duplicateExisting && (
            <div
              role="alert"
              className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
                <div className="flex-1">
                  <p className="font-bold">{t.logForm.duplicateWarningTitle}</p>
                  <p className="mt-1 text-xs text-amber-900">{t.logForm.duplicateWarningBody}</p>
                  <button
                    type="button"
                    onClick={() => onSwitchToEdit(duplicateExisting)}
                    className="mt-3 inline-flex min-h-[40px] items-center rounded-lg bg-amber-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-900"
                  >
                    {t.logForm.switchToEditBtn}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Delivered & Returned Inputs with Fast One-Handed Steppers */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="delivered-input" className="block text-sm font-semibold text-emerald-800">
                {t.logForm.deliveredLabel}
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  aria-label="-1 delivered"
                  onClick={() => stepCount(setDeliveredStr, deliveredStr, -1)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 active:scale-95"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <input
                  id="delivered-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  placeholder="0"
                  value={deliveredStr}
                  onChange={(e) => {
                    setDeliveredStr(e.target.value);
                    setErrorMsg(null);
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-center font-data text-lg font-bold text-emerald-800 focus:border-emerald-600 focus:outline-none tabular-nums"
                />
                <button
                  type="button"
                  aria-label="+1 delivered"
                  onClick={() => stepCount(setDeliveredStr, deliveredStr, 1)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 active:scale-95"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-2 flex items-center gap-2">
                {[10, 25, 50].map((inc) => (
                  <button
                    key={inc}
                    type="button"
                    onClick={() => stepCount(setDeliveredStr, deliveredStr, inc)}
                    className="min-h-[36px] flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-data text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    +{inc}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="returned-input" className="block text-sm font-semibold text-red-700">
                {t.logForm.returnedLabel}
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  aria-label="-1 returned"
                  onClick={() => stepCount(setReturnedStr, returnedStr, -1)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 active:scale-95"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <input
                  id="returned-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  placeholder="0"
                  value={returnedStr}
                  onChange={(e) => {
                    setReturnedStr(e.target.value);
                    setErrorMsg(null);
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-red-200 bg-white px-3.5 py-2 text-center font-data text-lg font-bold text-red-700 focus:border-red-500 focus:outline-none tabular-nums"
                />
                <button
                  type="button"
                  aria-label="+1 returned"
                  onClick={() => stepCount(setReturnedStr, returnedStr, 1)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 active:scale-95"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <div className="mt-2 flex items-center gap-2">
                {[1, 5, 10].map((inc) => (
                  <button
                    key={inc}
                    type="button"
                    onClick={() => stepCount(setReturnedStr, returnedStr, inc)}
                    className="min-h-[36px] flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-data text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    +{inc}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Per-Day Editable Rate */}
          <div>
            <label htmlFor="rate-input" className="block text-sm font-semibold text-slate-800">
              {t.logForm.rateLabel} ({settings.currency})
            </label>
            <input
              id="rate-input"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={rateStr}
              onChange={(e) => {
                setRateStr(e.target.value);
                setErrorMsg(null);
              }}
              className="mt-1.5 min-h-[44px] w-full sm:w-56 rounded-xl border border-slate-300 bg-white px-3.5 py-2 font-data text-base font-bold text-[#0F2942] focus:border-[#0F2942] focus:outline-none tabular-nums"
            />
            {!isEdit && (
              <p className="mt-1.5 text-xs text-slate-500">
                {rateLookup.isLastSaved ? t.logForm.rateHintLast : t.logForm.rateHintDefault}
              </p>
            )}
          </div>

          {/* Optional Notes */}
          <div>
            <label htmlFor="notes-input" className="block text-sm font-semibold text-slate-800">
              {t.logForm.notesLabel}
            </label>
            <textarea
              id="notes-input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.logForm.notesPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F2942] focus:outline-none"
            />
          </div>

          {/* Live Calculation Preview */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-600">{t.logForm.previewTitle}</p>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">{t.logForm.previewEarnings}</p>
                <p
                  data-testid="live-preview-earnings"
                  className="mt-0.5 text-start font-data text-2xl font-extrabold text-emerald-700 tabular-nums"
                >
                  <span dir="ltr" className="inline-block">
                    {formatCurrency(liveEarnings, settings.currency)}
                  </span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t.logForm.previewProcessed}</p>
                <p
                  data-testid="live-preview-processed"
                  className="mt-0.5 text-start font-data text-xl font-bold text-[#0F2942] tabular-nums"
                >
                  <span dir="ltr" className="inline-block">{formatNumber(liveProcessed)}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">{t.logForm.previewReturnRate}</p>
                <p className="mt-0.5 text-start font-data text-xl font-bold text-slate-800 tabular-nums">
                  <span dir="ltr" className="inline-block">{formatNumber(liveReturnRate, 1)}%</span>
                </p>
              </div>
            </div>
            <p className="mt-2.5 text-xs text-slate-500">{t.logForm.previewFormulaNote}</p>
          </div>

          {errorMsg && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Submit Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting || !!duplicateExisting}
              className="inline-flex min-h-[48px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-[#0F2942] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#173B5E] disabled:opacity-50"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{isEdit ? t.actions.update : t.actions.save}</span>
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t.actions.cancel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

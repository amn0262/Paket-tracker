import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Download, FileJson, Printer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Translations } from '../i18n/translations';
import {
  type AppSettings,
  type ChartGranularity,
  type CompanyFilter,
  PARCEL_COMPANIES,
  type ReportScope,
  type WorkDayRecord,
} from '../types/tracker';
import {
  aggregateRecordsForCharts,
  buildReportCsv,
  buildReportJson,
  computeDayEarnings,
  computeDayProcessed,
  formatCurrency,
  formatDateDisplay,
  formatNumber,
  generateReport,
  getTodayIsoDate,
} from '../utils/calculations';

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler
);

interface AnalyticsAndReportsViewProps {
  records: WorkDayRecord[];
  settings: AppSettings;
  t: Translations;
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function AnalyticsAndReportsView({
  records,
  settings,
  t,
}: AnalyticsAndReportsViewProps) {
  const [subTab, setSubTab] = useState<'charts' | 'reports'>('charts');

  // Charts state
  const [granularity, setGranularity] = useState<ChartGranularity>('daily');
  const [companyFilter, setCompanyFilter] = useState<CompanyFilter>('all');
  const [chartFrom, setChartFrom] = useState<string>('');
  const [chartTo, setChartTo] = useState<string>('');

  const earningsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const parcelsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const earningsChartInstanceRef = useRef<Chart | null>(null);
  const parcelsChartInstanceRef = useRef<Chart | null>(null);

  const analytics = useMemo(
    () =>
      aggregateRecordsForCharts(
        records,
        granularity,
        settings.dateFormat,
        settings.language,
        {
          from: chartFrom || undefined,
          to: chartTo || undefined,
        },
        companyFilter
      ),
    [records, granularity, settings.dateFormat, settings.language, chartFrom, chartTo, companyFilter]
  );

  // Render Chart.js canvases cleanly
  useEffect(() => {
    if (subTab !== 'charts') return;
    if (earningsChartInstanceRef.current) {
      earningsChartInstanceRef.current.destroy();
      earningsChartInstanceRef.current = null;
    }
    if (parcelsChartInstanceRef.current) {
      parcelsChartInstanceRef.current.destroy();
      parcelsChartInstanceRef.current = null;
    }

    if (analytics.buckets.length === 0) return;

    const labels = analytics.buckets.map((b) => b.label);

    if (earningsCanvasRef.current) {
      earningsChartInstanceRef.current = new Chart(earningsCanvasRef.current, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: `${t.analytics.earningsSeries} (${settings.currency})`,
              data: analytics.buckets.map((b) => b.earnings),
              backgroundColor: 'rgba(15, 41, 66, 0.88)',
              borderColor: '#0F2942',
              borderWidth: 1,
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: true, position: 'top' },
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: { color: 'rgba(148, 163, 184, 0.2)' },
            },
            x: {
              grid: { display: false },
            },
          },
        },
      });
    }

    if (parcelsCanvasRef.current) {
      parcelsChartInstanceRef.current = new Chart(parcelsCanvasRef.current, {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: t.analytics.deliveredSeries,
              data: analytics.buckets.map((b) => b.delivered),
              backgroundColor: '#16A34A',
              borderRadius: 6,
            },
            {
              label: t.analytics.returnedSeries,
              data: analytics.buckets.map((b) => b.returned),
              backgroundColor: '#DC2626',
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: true, position: 'top' },
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: { color: 'rgba(148, 163, 184, 0.2)' },
            },
            x: {
              grid: { display: false },
            },
          },
        },
      });
    }

    return () => {
      if (earningsChartInstanceRef.current) {
        earningsChartInstanceRef.current.destroy();
        earningsChartInstanceRef.current = null;
      }
      if (parcelsChartInstanceRef.current) {
        parcelsChartInstanceRef.current.destroy();
        parcelsChartInstanceRef.current = null;
      }
    };
  }, [subTab, analytics.buckets, settings.currency, t]);

  // Reports state
  const today = getTodayIsoDate();
  const [todayYear, todayMonth] = today.split('-').map(Number);

  const [reportScope, setReportScope] = useState<ReportScope>('monthly');
  const [reportDate, setReportDate] = useState<string>(today);
  const [reportMonth, setReportMonth] = useState<number>(todayMonth);
  const [reportYear, setReportYear] = useState<number>(todayYear);
  const [reportFrom, setReportFrom] = useState<string>(today.slice(0, 8) + '01');
  const [reportTo, setReportTo] = useState<string>(today);

  const monthOptions = useMemo(() => {
    const locale = settings.language === 'ar' ? 'ar-EG' : 'de-DE';
    return Array.from({ length: 12 }, (_, idx) => ({
      value: idx + 1,
      label: new Intl.DateTimeFormat(locale, { month: 'long' }).format(
        new Date(Date.UTC(2026, idx, 15))
      ),
    }));
  }, [settings.language]);

  const yearOptions = useMemo(() => {
    const years = new Set<number>([todayYear]);
    for (const r of records) {
      years.add(Number(r.date.slice(0, 4)));
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [records, todayYear]);

  const report = useMemo(
    () =>
      generateReport(
        records,
        reportScope,
        {
          date: reportDate,
          month: reportMonth,
          year: reportYear,
          fromDate: reportFrom,
          toDate: reportTo,
        },
        today,
        companyFilter
      ),
    [
      records,
      reportScope,
      reportDate,
      reportMonth,
      reportYear,
      reportFrom,
      reportTo,
      today,
      companyFilter,
    ]
  );

  const handleExportCsv = () => {
    const csv = buildReportCsv(report, settings, {
      date: t.history.colDate,
      company: t.history.colCompany,
      delivered: t.history.colDelivered,
      returned: t.history.colReturned,
      processed: t.history.processedItems,
      rate: t.history.colRate,
      earnings: t.history.colEarnings,
      notes: t.history.colNotes,
      summaryTitle: t.analytics.reportPeriodLabel,
      workDays: t.analytics.reportWorkDays,
      totalDelivered: t.analytics.reportDelivered,
      totalReturned: t.analytics.reportReturned,
      totalEarnings: t.analytics.reportEarnings,
      avgEarnings: t.analytics.reportAvgEarnings,
      avgParcels: t.analytics.reportAvgParcels,
    });
    downloadTextFile(
      `pakettracker-report-${report.fromDate}_${report.toDate}.csv`,
      csv,
      'text/csv;charset=utf-8;'
    );
  };

  const handleExportJson = () => {
    const json = buildReportJson(report, settings);
    downloadTextFile(
      `pakettracker-report-${report.fromDate}_${report.toDate}.json`,
      json,
      'application/json;charset=utf-8;'
    );
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation Switcher */}
      <div className="no-print flex items-center gap-2 rounded-xl bg-slate-200/70 p-1 w-full sm:w-fit">
        <button
          type="button"
          onClick={() => setSubTab('charts')}
          className={`min-h-[40px] flex-1 sm:flex-none rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            subTab === 'charts'
              ? 'bg-white text-[#0F2942] shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t.analytics.tabCharts}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('reports')}
          className={`min-h-[40px] flex-1 sm:flex-none rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
            subTab === 'reports'
              ? 'bg-white text-[#0F2942] shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {t.analytics.tabReports}
        </button>
      </div>

      {subTab === 'charts' ? (
        <div className="space-y-6">
          {/* Controls: Granularity + Custom Date Range */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <h1 className="text-xl font-bold text-slate-900">{t.analytics.chartsTitle}</h1>
              <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
                {(['daily', 'weekly', 'monthly', 'yearly'] as ChartGranularity[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGranularity(g)}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      granularity === g
                        ? 'bg-[#0F2942] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {g === 'daily'
                      ? t.analytics.granularityDaily
                      : g === 'weekly'
                      ? t.analytics.granularityWeekly
                      : g === 'monthly'
                      ? t.analytics.granularityMonthly
                      : t.analytics.granularityYearly}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label htmlFor="chart-from" className="block text-xs font-semibold text-slate-600">
                    {t.analytics.fromDate}
                  </label>
                  <input
                    id="chart-from"
                    type="date"
                    value={chartFrom}
                    onChange={(e) => setChartFrom(e.target.value)}
                    className="mt-1 min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-data text-xs text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="chart-to" className="block text-xs font-semibold text-slate-600">
                    {t.analytics.toDate}
                  </label>
                  <input
                    id="chart-to"
                    type="date"
                    value={chartTo}
                    onChange={(e) => setChartTo(e.target.value)}
                    className="mt-1 min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-data text-xs text-slate-900"
                  />
                </div>
                {(chartFrom || chartTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setChartFrom('');
                      setChartTo('');
                    }}
                    className="min-h-[40px] rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {t.analytics.clearRange}
                  </button>
                )}
              </div>

              <div
                className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1"
                role="group"
                aria-label={t.history.colCompany}
              >
                {(['all', ...PARCEL_COMPANIES] as CompanyFilter[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCompanyFilter(c)}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      companyFilter === c
                        ? 'bg-[#0F2942] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {c === 'all' ? t.history.companyAll : c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {analytics.buckets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
              {t.analytics.emptyCharts}
            </div>
          ) : (
            <>
              {/* Charts Grid */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="text-base font-bold text-slate-900">{t.analytics.earningsChartTitle}</h2>
                  <div className="mt-4 h-72 sm:h-80">
                    <canvas ref={earningsCanvasRef} data-testid="earnings-chart-canvas" />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <h2 className="text-base font-bold text-slate-900">{t.analytics.parcelsChartTitle}</h2>
                  <div className="mt-4 h-72 sm:h-80">
                    <canvas ref={parcelsCanvasRef} data-testid="parcels-chart-canvas" />
                  </div>
                </div>
              </div>

              {/* Analytical Breakdown Metrics */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">{t.analytics.periodEarningsComp}</p>
                  <p className="mt-1.5 text-start font-data text-xl font-bold text-[#0F2942] tabular-nums">
                    <span dir="ltr" className="inline-block">
                      {analytics.periodEarningsComparison
                        ? `${(analytics.periodEarningsComparison.percentChange ?? 0) > 0 ? '+' : ''}${formatNumber(
                            analytics.periodEarningsComparison.percentChange ?? 0,
                            1
                          )}%`
                        : '—'}
                    </span>
                  </p>
                  {!analytics.periodEarningsComparison && (
                    <p className="mt-1 text-xs text-slate-500">{t.analytics.insufficientComparison}</p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">{t.analytics.periodParcelsComp}</p>
                  <p className="mt-1.5 text-start font-data text-xl font-bold text-emerald-700 tabular-nums">
                    <span dir="ltr" className="inline-block">
                      {analytics.periodParcelsComparison
                        ? `${(analytics.periodParcelsComparison.percentChange ?? 0) > 0 ? '+' : ''}${formatNumber(
                            analytics.periodParcelsComparison.percentChange ?? 0,
                            1
                          )}%`
                        : '—'}
                    </span>
                  </p>
                  {!analytics.periodParcelsComparison && (
                    <p className="mt-1 text-xs text-slate-500">{t.analytics.insufficientComparison}</p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">{t.analytics.productivityTrend}</p>
                  <p className="mt-1.5 text-start font-data text-xl font-bold text-[#0F2942] tabular-nums">
                    <span dir="ltr" className="inline-block">
                      {analytics.productivityGrowthPercent !== null
                        ? `${analytics.productivityGrowthPercent > 0 ? '+' : ''}${formatNumber(
                            analytics.productivityGrowthPercent,
                            1
                          )}%`
                        : '—'}
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">{t.analytics.avgPeriodEarnings}</p>
                  <p className="mt-1.5 text-start font-data text-xl font-bold text-[#0F2942] tabular-nums">
                    <span dir="ltr" className="inline-block">
                      {formatCurrency(analytics.averageEarningsPerPeriod, settings.currency)}
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">{t.analytics.bestPeriod}</p>
                  <p className="mt-1.5 text-start font-data text-lg font-bold text-emerald-700 tabular-nums">
                    <span dir="ltr" className="inline-block">
                      {analytics.bestPeriod
                        ? formatCurrency(analytics.bestPeriod.earnings, settings.currency)
                        : '—'}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{analytics.bestPeriod?.label ?? '—'}</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">{t.analytics.worstPeriod}</p>
                  <p className="mt-1.5 text-start font-data text-lg font-bold text-slate-800 tabular-nums">
                    <span dir="ltr" className="inline-block">
                      {analytics.worstPeriod
                        ? formatCurrency(analytics.worstPeriod.earnings, settings.currency)
                        : '—'}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {analytics.worstPeriod?.label ?? '—'} · {t.analytics.returnRatio}:{' '}
                    <span dir="ltr" className="inline-block font-data text-red-600">{formatNumber(analytics.returnRatePercent, 1)}%</span>
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (
        /* Reports & Export Section */
        <div className="space-y-6">
          <div className="no-print rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <h1 className="text-xl font-bold text-slate-900">{t.analytics.reportsTitle}</h1>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{t.actions.exportCsv}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  <FileJson className="h-4 w-4" aria-hidden="true" />
                  <span>{t.actions.exportJson}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0F2942] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173B5E] whitespace-nowrap"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  <span>{t.actions.printReport}</span>
                </button>
              </div>
            </div>

            {/* Scope & Company Selectors */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1 w-fit">
                {(['daily', 'weekly', 'monthly', 'yearly', 'custom'] as ReportScope[]).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setReportScope(sc)}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      reportScope === sc
                        ? 'bg-[#0F2942] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sc === 'daily'
                      ? t.analytics.scopeDaily
                      : sc === 'weekly'
                      ? t.analytics.scopeWeekly
                      : sc === 'monthly'
                      ? t.analytics.scopeMonthly
                      : sc === 'yearly'
                      ? t.analytics.scopeYearly
                      : t.analytics.scopeCustom}
                  </button>
                ))}
              </div>

              <div
                className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 w-fit"
                role="group"
                aria-label={t.history.colCompany}
              >
                {(['all', ...PARCEL_COMPANIES] as CompanyFilter[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCompanyFilter(c)}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      companyFilter === c
                        ? 'bg-[#0F2942] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {c === 'all' ? t.history.companyAll : c}
                  </button>
                ))}
              </div>
            </div>

            {/* Scope Parameters */}
            <div className="mt-4 flex flex-wrap items-end gap-3">
              {(reportScope === 'daily' || reportScope === 'weekly') && (
                <div>
                  <label htmlFor="rep-date" className="block text-xs font-semibold text-slate-600">
                    {t.analytics.selectDate}
                  </label>
                  <input
                    id="rep-date"
                    type="date"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    className="mt-1 min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-data text-xs text-slate-900"
                  />
                </div>
              )}

              {reportScope === 'monthly' && (
                <>
                  <div>
                    <label htmlFor="rep-month" className="block text-xs font-semibold text-slate-600">
                      {t.analytics.selectMonth}
                    </label>
                    <select
                      id="rep-month"
                      value={reportMonth}
                      onChange={(e) => setReportMonth(Number(e.target.value))}
                      className="mt-1 min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900"
                    >
                      {monthOptions.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="rep-year-m" className="block text-xs font-semibold text-slate-600">
                      {t.analytics.selectYear}
                    </label>
                    <select
                      id="rep-year-m"
                      value={reportYear}
                      onChange={(e) => setReportYear(Number(e.target.value))}
                      className="mt-1 min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-data text-xs text-slate-900"
                    >
                      {yearOptions.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {reportScope === 'yearly' && (
                <div>
                  <label htmlFor="rep-year-y" className="block text-xs font-semibold text-slate-600">
                    {t.analytics.selectYear}
                  </label>
                  <select
                    id="rep-year-y"
                    value={reportYear}
                    onChange={(e) => setReportYear(Number(e.target.value))}
                    className="mt-1 min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-data text-xs text-slate-900"
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {reportScope === 'custom' && (
                <>
                  <div>
                    <label htmlFor="rep-from" className="block text-xs font-semibold text-slate-600">
                      {t.analytics.fromDate}
                    </label>
                    <input
                      id="rep-from"
                      type="date"
                      value={reportFrom}
                      onChange={(e) => setReportFrom(e.target.value)}
                      className="mt-1 min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-data text-xs text-slate-900"
                    />
                  </div>
                  <div>
                    <label htmlFor="rep-to" className="block text-xs font-semibold text-slate-600">
                      {t.analytics.toDate}
                    </label>
                    <input
                      id="rep-to"
                      type="date"
                      value={reportTo}
                      onChange={(e) => setReportTo(e.target.value)}
                      className="mt-1 min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-data text-xs text-slate-900"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Printable Report Card */}
          <div className="print-container rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#0F2942]">{t.brandName} — {t.analytics.reportsTitle}</h2>
                <p className="mt-1 text-xs text-slate-600 tabular-nums">
                  {t.analytics.reportPeriodLabel}:{' '}
                  <span className="font-data font-semibold">
                    {formatDateDisplay(report.fromDate, settings.dateFormat)} –{' '}
                    {formatDateDisplay(report.toDate, settings.dateFormat)}
                  </span>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span className="font-semibold text-[#0F2942]">
                    {companyFilter === 'all' ? t.history.companyAll : companyFilter}
                  </span>
                </p>
              </div>
            </div>

            {/* Report 8 Required KPIs */}
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
                <p className="text-xs text-slate-500">{t.analytics.reportWorkDays}</p>
                <p data-testid="report-work-days" className="mt-1 text-start font-data text-xl font-bold text-[#0F2942] tabular-nums">
                  <span dir="ltr" className="inline-block">{formatNumber(report.workDaysCount)}</span>
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
                <p className="text-xs text-slate-500">{t.analytics.reportDelivered}</p>
                <p data-testid="report-delivered" className="mt-1 text-start font-data text-xl font-bold text-emerald-700 tabular-nums">
                  <span dir="ltr" className="inline-block">{formatNumber(report.totalDelivered)}</span>
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
                <p className="text-xs text-slate-500">{t.analytics.reportReturned}</p>
                <p data-testid="report-returned" className="mt-1 text-start font-data text-xl font-bold text-red-600 tabular-nums">
                  <span dir="ltr" className="inline-block">{formatNumber(report.totalReturned)}</span>
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
                <p className="text-xs text-slate-500">{t.analytics.reportEarnings}</p>
                <p data-testid="report-earnings" className="mt-1 text-start font-data text-xl font-extrabold text-emerald-700 tabular-nums">
                  <span dir="ltr" className="inline-block">{formatCurrency(report.totalEarnings, settings.currency)}</span>
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
                <p className="text-xs text-slate-500">{t.analytics.reportAvgEarnings}</p>
                <p className="mt-1 text-start font-data text-lg font-bold text-[#0F2942] tabular-nums">
                  <span dir="ltr" className="inline-block">{formatCurrency(report.avgDailyEarnings, settings.currency)}</span>
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
                <p className="text-xs text-slate-500">{t.analytics.reportAvgParcels}</p>
                <p className="mt-1 text-start font-data text-lg font-bold text-[#0F2942] tabular-nums">
                  <span dir="ltr" className="inline-block">{formatNumber(report.avgDailyParcels, 1)}</span>
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
                <p className="text-xs text-slate-500">{t.analytics.reportBestIncomeDay}</p>
                <p className="mt-1 text-start font-data text-base font-bold text-emerald-700 tabular-nums">
                  <span dir="ltr" className="inline-block">
                    {report.highestIncomeDay
                      ? formatCurrency(report.highestIncomeDay.earnings, settings.currency)
                      : '—'}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {report.highestIncomeDay
                    ? formatDateDisplay(report.highestIncomeDay.date, settings.dateFormat)
                    : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200/80">
                <p className="text-xs text-slate-500">{t.analytics.reportBestProdDay}</p>
                <p className="mt-1 text-start font-data text-base font-bold text-emerald-700 tabular-nums">
                  <span dir="ltr" className="inline-block">
                    {report.highestProductivityDay ? formatNumber(report.highestProductivityDay.delivered) : '—'}
                  </span>
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {report.highestProductivityDay
                    ? formatDateDisplay(report.highestProductivityDay.date, settings.dateFormat)
                    : '—'}
                </p>
              </div>
            </div>

            {/* Report Rows Table */}
            {report.records.length === 0 ? (
              <p className="mt-6 text-center text-sm text-slate-500 py-6">{t.analytics.reportEmpty}</p>
            ) : (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full border-collapse text-start text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 font-semibold text-slate-600">
                      <th className="py-2.5 pe-2 text-start">{t.history.colDate}</th>
                      <th className="py-2.5 px-2 text-start">{t.history.colCompany}</th>
                      <th className="py-2.5 px-2 text-end">{t.history.colDelivered}</th>
                      <th className="py-2.5 px-2 text-end">{t.history.colReturned}</th>
                      <th className="py-2.5 px-2 text-end">{t.history.processedItems}</th>
                      <th className="py-2.5 px-2 text-end">{t.history.colRate}</th>
                      <th className="py-2.5 ps-2 text-end">{t.history.colEarnings}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.records.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 pe-2 font-data font-medium text-slate-900 tabular-nums">
                          {formatDateDisplay(r.date, settings.dateFormat)}
                        </td>
                        <td className="py-2.5 px-2 font-semibold text-[#0F2942] whitespace-nowrap">
                          {r.company ?? 'Temu'}
                        </td>
                        <td className="py-2.5 px-2 text-end font-data text-emerald-700 tabular-nums" dir="ltr">
                          {formatNumber(r.delivered)}
                        </td>
                        <td className="py-2.5 px-2 text-end font-data text-red-600 tabular-nums" dir="ltr">
                          {formatNumber(r.returned)}
                        </td>
                        <td className="py-2.5 px-2 text-end font-data text-slate-700 tabular-nums" dir="ltr">
                          {formatNumber(computeDayProcessed(r))}
                        </td>
                        <td className="py-2.5 px-2 text-end font-data text-slate-700 tabular-nums" dir="ltr">
                          {formatCurrency(r.ratePerParcel, settings.currency)}
                        </td>
                        <td className="py-2.5 ps-2 text-end font-data font-bold text-emerald-700 tabular-nums" dir="ltr">
                          {formatCurrency(computeDayEarnings(r), settings.currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import {
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Calendar,
  Minus,
  PackageCheck,
  PackageX,
  Plus,
  TrendingUp,
} from 'lucide-react';
import type { Translations } from '../i18n/translations';
import type {
  AppSettings,
  CompanyFilter,
  DashboardStats,
  PeriodComparison,
  WorkDayRecord,
} from '../types/tracker';
import {
  computeDayEarnings,
  formatCurrency,
  formatDateDisplay,
  formatNumber,
} from '../utils/calculations';

interface DashboardViewProps {
  stats: DashboardStats;
  recentRecords: WorkDayRecord[];
  settings: AppSettings;
  companyFilter: CompanyFilter;
  onCompanyFilterChange: (filter: CompanyFilter) => void;
  t: Translations;
  onLogNew: () => void;
  onViewHistory: () => void;
  onOpenRecordDetails: (record: WorkDayRecord) => void;
}

function ComparisonIndicator({
  comp,
  label,
  t,
}: {
  comp: PeriodComparison;
  label: string;
  t: Translations;
}) {
  const pct = comp.percentChange ?? 0;
  const isPositive = pct > 0;
  const isNegative = pct < 0;

  if (!comp.hasPrevious && comp.current === 0) {
    return (
      <div className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-500">
        <Minus className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
        <span className="truncate">{t.dashboard.noPriorData}</span>
      </div>
    );
  }

  if (!comp.hasPrevious && comp.current > 0) {
    return (
      <div className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
        <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span dir="ltr" className="inline-block font-data tabular-nums">+100%</span>
        <span className="text-slate-500 truncate">· {t.dashboard.newPeriod}</span>
      </div>
    );
  }

  return (
    <div
      className={`mt-1.5 flex items-center gap-1 text-[11px] font-medium ${
        isPositive ? 'text-emerald-700' : isNegative ? 'text-red-600' : 'text-slate-600'
      }`}
    >
      {isPositive ? (
        <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : isNegative ? (
        <ArrowDownRight className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <Minus className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span dir="ltr" className="inline-block font-data tabular-nums">
        {pct > 0 ? `+${formatNumber(pct, 1)}%` : `${formatNumber(pct, 1)}%`}
      </span>
      <span className="text-slate-500 font-normal truncate">· {label}</span>
    </div>
  );
}

export function DashboardView({
  stats,
  recentRecords,
  settings,
  companyFilter,
  onCompanyFilterChange,
  t,
  onLogNew,
  onViewHistory,
  onOpenRecordDetails,
}: DashboardViewProps) {
  const isEmpty = stats.workDaysCount === 0;
  const filteredRecent =
    companyFilter === 'all'
      ? recentRecords
      : recentRecords.filter((r) => (r.company ?? 'Temu') === companyFilter);

  return (
    <div className="space-y-5">
      {/* Compact Context & Company Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label={t.logForm.companyLabel}
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1"
        >
          {(['all', ...stats.companyOrder] as CompanyFilter[]).map((opt) => {
            const active = companyFilter === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onCompanyFilterChange(opt)}
                className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F2942] text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {opt === 'all' ? t.dashboard.companyAll : opt}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-medium text-slate-500 tabular-nums">
          {t.dashboard.returnRateLabel}:{' '}
          <span dir="ltr" className="inline-block font-data font-semibold text-slate-700">
            {formatNumber(stats.overallReturnRate, 1)}%
          </span>
        </span>
      </div>

      {/* Row 1: Executive Financial Overview (7 cols) + Carrier Breakdown (5 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
        {/* Financial Hero Panel */}
        <section
          aria-label={t.dashboard.heroLabel}
          className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white overflow-hidden"
        >
          <div className="p-5 sm:p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-500">
                {t.dashboard.heroLabel}
                {companyFilter !== 'all' ? ` · ${companyFilter}` : ''}
              </p>
              <div
                data-testid="hero-total-earnings"
                className="mt-1.5 text-start font-data text-4xl font-extrabold tracking-tight text-[#0F2942] sm:text-5xl tabular-nums"
              >
                <span dir="ltr" className="inline-block whitespace-nowrap">
                  {formatCurrency(stats.totalEarnings, settings.currency)}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                {isEmpty ? t.dashboard.heroSubEmpty : t.dashboard.heroSubActive}
              </p>
            </div>

            <button
              type="button"
              onClick={onLogNew}
              className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#0F2942] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#173B5E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2942] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t.actions.newDayCta.replace(/^\+\s*/, '')}</span>
            </button>
          </div>

          {/* 4-Column Period Strip with Hairline Dividers */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-slate-200 bg-slate-50/60 divide-x divide-y sm:divide-y-0 rtl:divide-x-reverse divide-slate-200">
            <div className="p-3.5 sm:p-4">
              <p className="text-xs font-medium text-slate-600">{t.dashboard.todayEarnings}</p>
              <p
                data-testid="kpi-today-earnings"
                className="mt-1 text-start font-data text-lg sm:text-xl font-bold text-emerald-700 tabular-nums"
              >
                <span dir="ltr" className="inline-block">
                  {formatCurrency(stats.todayEarnings, settings.currency)}
                </span>
              </p>
              <ComparisonIndicator comp={stats.todayComparison} label={t.dashboard.vsYesterday} t={t} />
            </div>

            <div className="p-3.5 sm:p-4">
              <p className="text-xs font-medium text-slate-600">{t.dashboard.weekEarnings}</p>
              <p
                data-testid="kpi-week-earnings"
                className="mt-1 text-start font-data text-lg sm:text-xl font-bold text-[#0F2942] tabular-nums"
              >
                <span dir="ltr" className="inline-block">
                  {formatCurrency(stats.weekEarnings, settings.currency)}
                </span>
              </p>
              <ComparisonIndicator comp={stats.weekComparison} label={t.dashboard.vsLastWeek} t={t} />
            </div>

            <div className="p-3.5 sm:p-4">
              <p className="text-xs font-medium text-slate-600">{t.dashboard.monthEarnings}</p>
              <p
                data-testid="kpi-month-earnings"
                className="mt-1 text-start font-data text-lg sm:text-xl font-bold text-[#0F2942] tabular-nums"
              >
                <span dir="ltr" className="inline-block">
                  {formatCurrency(stats.monthEarnings, settings.currency)}
                </span>
              </p>
              <ComparisonIndicator comp={stats.monthComparison} label={t.dashboard.vsLastMonth} t={t} />
            </div>

            <div className="p-3.5 sm:p-4">
              <p className="text-xs font-medium text-slate-600">{t.dashboard.yearEarnings}</p>
              <p
                data-testid="kpi-year-earnings"
                className="mt-1 text-start font-data text-lg sm:text-xl font-bold text-[#0F2942] tabular-nums"
              >
                <span dir="ltr" className="inline-block">
                  {formatCurrency(stats.yearEarnings, settings.currency)}
                </span>
              </p>
              <ComparisonIndicator comp={stats.yearComparison} label={t.dashboard.vsLastYear} t={t} />
            </div>
          </div>
        </section>

        {/* Carrier / Company Breakdown Panel (Temu & Hermes) */}
        <section
          aria-labelledby="company-breakdown-heading"
          className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#0F2942]" aria-hidden="true" />
              <h2 id="company-breakdown-heading" className="text-sm font-bold text-slate-900">
                {t.dashboard.companyBreakdownTitle}
              </h2>
            </div>
            <span className="text-xs text-slate-500">{stats.companyOrder.join(' · ')}</span>
          </div>

          <div className="mt-3 flex-1 divide-y divide-slate-100">
            {stats.companyOrder.map((company, idx) => {
              const item = stats.companyBreakdown[company];
              if (!item) return null;
              const isSelected = companyFilter === company;
              return (
                <button
                  key={company}
                  type="button"
                  data-testid={`company-card-${company.toLowerCase()}`}
                  onClick={() => onCompanyFilterChange(isSelected ? 'all' : company)}
                  className={`w-full py-3 px-2.5 text-start rounded-xl transition-colors ${
                    isSelected ? 'bg-slate-100/90' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#0F2942]">{company}</span>
                        <span className="text-xs text-slate-500 tabular-nums">
                          · {formatNumber(item.workDaysCount)} {t.dashboard.daysUnit}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600 tabular-nums">
                        <span className="text-emerald-700 font-semibold">
                          {formatNumber(item.delivered)} {t.history.colDelivered}
                        </span>
                        {' · '}
                        <span className="text-red-600 font-semibold">
                          {formatNumber(item.returned)} {t.history.colReturned}
                        </span>
                      </p>
                    </div>
                    <div className="text-end shrink-0">
                      <p className="font-data text-base font-extrabold text-emerald-700 tabular-nums">
                        <span dir="ltr" className="inline-block">
                          {formatCurrency(item.earnings, settings.currency)}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                        {t.dashboard.companyShare}:{' '}
                        <span dir="ltr" className="inline-block font-data font-semibold">
                          {formatNumber(item.sharePercent, 1)}%
                        </span>
                      </p>
                    </div>
                  </div>
                  {/* Clean Share Progress Bar */}
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        idx % 2 === 0 ? 'bg-[#0F2942]' : 'bg-emerald-600'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, item.sharePercent))}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Row 2: Operational KPIs + Performance Highlights (8 cols) & Recent Work Days Rail (4 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Operational & Performance Metrics */}
        <section aria-labelledby="operational-metrics-heading" className="lg:col-span-8 space-y-4">
          <h2 id="operational-metrics-heading" className="text-base font-bold text-slate-900">
            {t.dashboard.operationalTitle}
          </h2>

          {/* 4-Col Volume & Work Days */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">{t.dashboard.totalDelivered}</span>
                <PackageCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              </div>
              <p data-testid="kpi-total-delivered" className="mt-2 text-start font-data text-2xl font-bold text-emerald-700 tabular-nums">
                <span dir="ltr" className="inline-block">{formatNumber(stats.totalDelivered)}</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">{t.dashboard.totalReturned}</span>
                <PackageX className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              </div>
              <p data-testid="kpi-total-returned" className="mt-2 text-start font-data text-2xl font-bold text-red-600 tabular-nums">
                <span dir="ltr" className="inline-block">{formatNumber(stats.totalReturned)}</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-600">{t.dashboard.totalProcessed}</span>
              <p data-testid="kpi-total-processed" className="mt-2 text-start font-data text-2xl font-bold text-slate-900 tabular-nums">
                <span dir="ltr" className="inline-block">{formatNumber(stats.totalProcessed)}</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-600">{t.dashboard.workDays}</span>
              <p data-testid="kpi-work-days" className="mt-2 text-start font-data text-2xl font-bold text-[#0F2942] tabular-nums">
                <span dir="ltr" className="inline-block">{formatNumber(stats.workDaysCount)}</span>
              </p>
            </div>
          </div>

          {/* 3-Col Averages */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-600">{t.dashboard.avgDeliveredPerDay}</span>
              <p className="mt-1.5 text-start font-data text-2xl font-bold text-emerald-700 tabular-nums">
                <span dir="ltr" className="inline-block">{formatNumber(stats.avgDeliveredPerDay, 1)}</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-600">{t.dashboard.avgDailyEarnings}</span>
              <p className="mt-1.5 text-start font-data text-2xl font-bold text-[#0F2942] tabular-nums">
                <span dir="ltr" className="inline-block">{formatCurrency(stats.avgDailyEarnings, settings.currency)}</span>
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-600">{t.dashboard.avgRatePerParcel}</span>
              <p className="mt-1.5 text-start font-data text-2xl font-bold text-[#0F2942] tabular-nums">
                <span dir="ltr" className="inline-block">{formatCurrency(stats.avgRatePerParcel, settings.currency)}</span>
              </p>
            </div>
          </div>

          {/* 3-Col Performance Highlights */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">{t.dashboard.highestDailyEarnings}</span>
                <TrendingUp className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              </div>
              <p className="mt-1.5 text-start font-data text-xl font-bold text-emerald-700 tabular-nums">
                <span dir="ltr" className="inline-block">
                  {stats.highestEarningsDay
                    ? formatCurrency(stats.highestEarningsDay.earnings, settings.currency)
                    : '—'}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {stats.highestEarningsDay
                  ? formatDateDisplay(stats.highestEarningsDay.date, settings.dateFormat)
                  : '—'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-600">{t.dashboard.bestParcelsDay}</span>
              <p className="mt-1.5 text-start font-data text-xl font-bold text-emerald-700 tabular-nums">
                <span dir="ltr" className="inline-block">
                  {stats.bestParcelsDay ? formatNumber(stats.bestParcelsDay.delivered) : '—'}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {stats.bestParcelsDay
                  ? `${formatDateDisplay(stats.bestParcelsDay.date, settings.dateFormat)} · ${t.dashboard.parcelsUnit}`
                  : '—'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs font-medium text-slate-600">{t.dashboard.lowestProductivityDay}</span>
              <p className="mt-1.5 text-start font-data text-xl font-bold text-slate-800 tabular-nums">
                <span dir="ltr" className="inline-block">
                  {stats.lowestProductivityDay ? formatNumber(stats.lowestProductivityDay.delivered) : '—'}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {stats.lowestProductivityDay
                  ? `${formatDateDisplay(stats.lowestProductivityDay.date, settings.dateFormat)} · ${t.dashboard.parcelsUnit}`
                  : '—'}
              </p>
            </div>
          </div>
        </section>

        {/* Recent Work Days Side Rail (4 cols on desktop) */}
        <section className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
            <h2 className="text-base font-bold text-slate-900">{t.dashboard.recentDays}</h2>
            {filteredRecent.length > 0 && (
              <button
                type="button"
                onClick={onViewHistory}
                className="text-xs font-semibold text-[#0F2942] hover:underline whitespace-nowrap shrink-0"
              >
                {t.dashboard.viewAllHistory}
              </button>
            )}
          </div>

          {filteredRecent.length === 0 ? (
            <div className="py-8 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-[#0F2942]">
                <Calendar className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-bold text-slate-900">{t.dashboard.emptyTitle}</p>
              <p className="mt-1 text-xs text-slate-500">{t.dashboard.emptyBody}</p>
            </div>
          ) : (
            <div className="mt-2 divide-y divide-slate-100">
              {filteredRecent.slice(0, 6).map((rec) => {
                const earnings = computeDayEarnings(rec);
                const comp = rec.company ?? 'Temu';
                return (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onOpenRecordDetails(rec)}
                    className="flex w-full min-h-[52px] items-center justify-between gap-3 py-3 text-start transition-colors hover:bg-slate-50 px-2 rounded-lg"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 tabular-nums">
                        <span className="font-data">
                          {formatDateDisplay(rec.date, settings.dateFormat)}
                        </span>
                        <span className="text-slate-400"> · </span>
                        <span className="font-bold text-[#0F2942]">{comp}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums truncate">
                        <span className="text-emerald-700 font-medium">
                          {rec.delivered} {t.history.colDelivered}
                        </span>
                        {' · '}
                        <span className="text-red-600 font-medium">
                          {rec.returned} {t.history.colReturned}
                        </span>
                      </p>
                    </div>
                    <div
                      className="font-data text-sm font-bold text-emerald-700 tabular-nums shrink-0"
                      dir="ltr"
                    >
                      {formatCurrency(earnings, settings.currency)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

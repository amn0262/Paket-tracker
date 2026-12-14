import {
  PARCEL_COMPANIES,
  type AnalyticsSummary,
  type AppSettings,
  type ChartBucket,
  type ChartGranularity,
  type CompanyFilter,
  type CompanyStats,
  type CurrencyCode,
  type DashboardStats,
  type DateFormatStyle,
  type DayHighlight,
  type Language,
  type ParcelCompany,
  type PeriodComparison,
  type ReportScope,
  type ReportSummary,
  type WorkDayRecord,
} from '../types/tracker';

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeDayEarnings(record: Pick<WorkDayRecord, 'delivered' | 'ratePerParcel'>): number {
  return roundCurrency(Math.max(0, record.delivered) * Math.max(0, record.ratePerParcel));
}

export function computeDayProcessed(record: Pick<WorkDayRecord, 'delivered' | 'returned'>): number {
  return Math.max(0, record.delivered) + Math.max(0, record.returned);
}

export function computeDayReturnRate(record: Pick<WorkDayRecord, 'delivered' | 'returned'>): number {
  const total = computeDayProcessed(record);
  if (total === 0) return 0;
  return (Math.max(0, record.returned) / total) * 100;
}

export function isWorkDay(record: Pick<WorkDayRecord, 'delivered' | 'returned'>): boolean {
  return record.delivered > 0 || record.returned > 0;
}

export function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function getTodayIsoDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatDateDisplay(isoDate: string, style: DateFormatStyle = 'DD.MM.YYYY'): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-');
  if (style === 'YYYY-MM-DD') return `${y}-${m}-${d}`;
  if (style === 'DD/MM/YYYY') return `${d}/${m}/${y}`;
  return `${d}.${m}.${y}`;
}

export function getCurrencySymbol(currency: CurrencyCode): string {
  switch (currency) {
    case 'EUR':
      return '€';
    case 'USD':
      return '$';
    case 'CHF':
      return 'CHF';
    case 'GBP':
      return '£';
  }
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'EUR'): string {
  const rounded = roundCurrency(amount);
  const formatted = new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rounded);
  return `${formatted} ${getCurrencySymbol(currency)}`;
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function getIsoWeekInfo(isoDate: string): {
  year: number;
  week: number;
  key: string;
  startDate: string;
  endDate: string;
} {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  const monday = new Date(dt);
  monday.setUTCDate(dt.getUTCDate() - (dayNum - 1));
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);

  const thursday = new Date(monday);
  thursday.setUTCDate(monday.getUTCDate() + 3);
  const isoYear = thursday.getUTCFullYear();
  const jan1 = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(((thursday.getTime() - jan1.getTime()) / 86400000 + 1) / 7);

  const fmt = (dateObj: Date) => {
    const yy = dateObj.getUTCFullYear();
    const mm = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(dateObj.getUTCDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  };

  return {
    year: isoYear,
    week,
    key: `${isoYear}-W${String(week).padStart(2, '0')}`,
    startDate: fmt(monday),
    endDate: fmt(sunday),
  };
}

export function getMonthRange(year: number, month1to12: number): { startDate: string; endDate: string } {
  const lastDay = new Date(Date.UTC(year, month1to12, 0)).getUTCDate();
  const mStr = String(month1to12).padStart(2, '0');
  return {
    startDate: `${year}-${mStr}-01`,
    endDate: `${year}-${mStr}-${String(lastDay).padStart(2, '0')}`,
  };
}

export function computePeriodComparison(current: number, previous: number): PeriodComparison {
  const cur = roundCurrency(current);
  const prev = roundCurrency(previous);
  const delta = roundCurrency(cur - prev);
  if (prev === 0 && cur === 0) {
    return { current: cur, previous: prev, delta: 0, percentChange: 0, hasPrevious: false };
  }
  if (prev === 0 && cur > 0) {
    return { current: cur, previous: prev, delta, percentChange: 100, hasPrevious: false };
  }
  const pct = ((cur - prev) / prev) * 100;
  return {
    current: cur,
    previous: prev,
    delta,
    percentChange: Math.round(pct * 10) / 10,
    hasPrevious: true,
  };
}

function aggregateByCalendarDate(records: WorkDayRecord[]): DayHighlight[] {
  const byDate = new Map<string, DayHighlight>();
  for (const r of records) {
    if (!isWorkDay(r)) continue;
    const existing = byDate.get(r.date) ?? {
      date: r.date,
      earnings: 0,
      delivered: 0,
      returned: 0,
    };
    existing.earnings = roundCurrency(existing.earnings + computeDayEarnings(r));
    existing.delivered += r.delivered;
    existing.returned += r.returned;
    byDate.set(r.date, existing);
  }
  return Array.from(byDate.values());
}

function computeCompanyBreakdown(allWorkRecords: WorkDayRecord[]): Record<ParcelCompany, CompanyStats> {
  const grandTotalEarnings = roundCurrency(
    allWorkRecords.reduce((sum, r) => sum + computeDayEarnings(r), 0)
  );

  const result = {} as Record<ParcelCompany, CompanyStats>;
  for (const company of PARCEL_COMPANIES) {
    const companyRecords = allWorkRecords.filter((r) => (r.company ?? 'Temu') === company);
    const delivered = companyRecords.reduce((s, r) => s + r.delivered, 0);
    const returned = companyRecords.reduce((s, r) => s + r.returned, 0);
    const earnings = roundCurrency(companyRecords.reduce((s, r) => s + computeDayEarnings(r), 0));
    const uniqueDays = new Set(companyRecords.map((r) => r.date)).size;

    result[company] = {
      company,
      delivered,
      returned,
      processed: delivered + returned,
      earnings,
      workDaysCount: uniqueDays,
      avgRatePerParcel: delivered > 0 ? roundCurrency(earnings / delivered) : 0,
      sharePercent: grandTotalEarnings > 0 ? Math.round((earnings / grandTotalEarnings) * 1000) / 10 : 0,
    };
  }
  return result;
}

export function computeDashboardStats(
  records: WorkDayRecord[],
  referenceDateStr: string = getTodayIsoDate(),
  companyFilter: CompanyFilter = 'all'
): DashboardStats {
  const allWorkDays = records.filter(isWorkDay);
  const companyBreakdown = computeCompanyBreakdown(allWorkDays);

  const filteredRecords =
    companyFilter === 'all'
      ? allWorkDays
      : allWorkDays.filter((r) => (r.company ?? 'Temu') === companyFilter);

  const dailyTotals = aggregateByCalendarDate(filteredRecords);

  const yesterdayStr = addDaysIso(referenceDateStr, -1);
  const currentWeek = getIsoWeekInfo(referenceDateStr);
  const prevWeek = getIsoWeekInfo(addDaysIso(currentWeek.startDate, -1));

  const [refYear, refMonth] = referenceDateStr.split('-').map(Number);
  const curMonthRange = getMonthRange(refYear, refMonth);
  const prevMonthYear = refMonth === 1 ? refYear - 1 : refYear;
  const prevMonthNum = refMonth === 1 ? 12 : refMonth - 1;
  const prevMonthRange = getMonthRange(prevMonthYear, prevMonthNum);

  const curYearStart = `${refYear}-01-01`;
  const curYearEnd = `${refYear}-12-31`;
  const prevYearStart = `${refYear - 1}-01-01`;
  const prevYearEnd = `${refYear - 1}-12-31`;

  let totalEarnings = 0;
  let todayEarnings = 0;
  let yesterdayEarnings = 0;
  let weekEarnings = 0;
  let prevWeekEarnings = 0;
  let monthEarnings = 0;
  let prevMonthEarnings = 0;
  let yearEarnings = 0;
  let prevYearEarnings = 0;

  let totalDelivered = 0;
  let totalReturned = 0;

  let highestEarningsDay: DayHighlight | null = null;
  let bestParcelsDay: DayHighlight | null = null;
  let lowestProductivityDay: DayHighlight | null = null;

  for (const day of dailyTotals) {
    totalEarnings += day.earnings;
    totalDelivered += day.delivered;
    totalReturned += day.returned;

    if (day.date === referenceDateStr) todayEarnings += day.earnings;
    if (day.date === yesterdayStr) yesterdayEarnings += day.earnings;

    if (day.date >= currentWeek.startDate && day.date <= currentWeek.endDate) {
      weekEarnings += day.earnings;
    }
    if (day.date >= prevWeek.startDate && day.date <= prevWeek.endDate) {
      prevWeekEarnings += day.earnings;
    }

    if (day.date >= curMonthRange.startDate && day.date <= curMonthRange.endDate) {
      monthEarnings += day.earnings;
    }
    if (day.date >= prevMonthRange.startDate && day.date <= prevMonthRange.endDate) {
      prevMonthEarnings += day.earnings;
    }

    if (day.date >= curYearStart && day.date <= curYearEnd) {
      yearEarnings += day.earnings;
    }
    if (day.date >= prevYearStart && day.date <= prevYearEnd) {
      prevYearEarnings += day.earnings;
    }

    if (
      !highestEarningsDay ||
      day.earnings > highestEarningsDay.earnings ||
      (day.earnings === highestEarningsDay.earnings && day.date > highestEarningsDay.date)
    ) {
      highestEarningsDay = day;
    }

    if (
      !bestParcelsDay ||
      day.delivered > bestParcelsDay.delivered ||
      (day.delivered === bestParcelsDay.delivered && day.date > bestParcelsDay.date)
    ) {
      bestParcelsDay = day;
    }

    if (
      !lowestProductivityDay ||
      day.delivered < lowestProductivityDay.delivered ||
      (day.delivered === lowestProductivityDay.delivered &&
        day.earnings < lowestProductivityDay.earnings) ||
      (day.delivered === lowestProductivityDay.delivered &&
        day.earnings === lowestProductivityDay.earnings &&
        day.date > lowestProductivityDay.date)
    ) {
      lowestProductivityDay = day;
    }
  }

  totalEarnings = roundCurrency(totalEarnings);
  todayEarnings = roundCurrency(todayEarnings);
  yesterdayEarnings = roundCurrency(yesterdayEarnings);
  weekEarnings = roundCurrency(weekEarnings);
  prevWeekEarnings = roundCurrency(prevWeekEarnings);
  monthEarnings = roundCurrency(monthEarnings);
  prevMonthEarnings = roundCurrency(prevMonthEarnings);
  yearEarnings = roundCurrency(yearEarnings);
  prevYearEarnings = roundCurrency(prevYearEarnings);

  const workDaysCount = dailyTotals.length;
  const totalProcessed = totalDelivered + totalReturned;

  return {
    totalEarnings,
    todayEarnings,
    yesterdayEarnings,
    todayComparison: computePeriodComparison(todayEarnings, yesterdayEarnings),
    weekEarnings,
    prevWeekEarnings,
    weekComparison: computePeriodComparison(weekEarnings, prevWeekEarnings),
    monthEarnings,
    prevMonthEarnings,
    monthComparison: computePeriodComparison(monthEarnings, prevMonthEarnings),
    yearEarnings,
    prevYearEarnings,
    yearComparison: computePeriodComparison(yearEarnings, prevYearEarnings),
    totalDelivered,
    totalReturned,
    totalProcessed,
    workDaysCount,
    avgDeliveredPerDay: workDaysCount > 0 ? totalDelivered / workDaysCount : 0,
    avgDailyEarnings: workDaysCount > 0 ? roundCurrency(totalEarnings / workDaysCount) : 0,
    avgRatePerParcel: totalDelivered > 0 ? roundCurrency(totalEarnings / totalDelivered) : 0,
    overallReturnRate: totalProcessed > 0 ? (totalReturned / totalProcessed) * 100 : 0,
    highestEarningsDay,
    bestParcelsDay,
    lowestProductivityDay,
    companyBreakdown,
  };
}

function formatMonthLabel(yearMonth: string, language: Language): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'de-DE', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function aggregateRecordsForCharts(
  records: WorkDayRecord[],
  granularity: ChartGranularity,
  dateFormat: DateFormatStyle,
  language: Language,
  dateRange?: { from?: string; to?: string },
  companyFilter: CompanyFilter = 'all'
): AnalyticsSummary {
  const filtered = records
    .filter(isWorkDay)
    .filter((r) => (companyFilter === 'all' ? true : (r.company ?? 'Temu') === companyFilter))
    .filter((r) => {
      if (dateRange?.from && r.date < dateRange.from) return false;
      if (dateRange?.to && r.date > dateRange.to) return false;
      return true;
    })
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date));

  const map = new Map<string, ChartBucket & { dateSet: Set<string> }>();

  for (const r of filtered) {
    let key = r.date;
    let label = formatDateDisplay(r.date, dateFormat);

    if (granularity === 'weekly') {
      const info = getIsoWeekInfo(r.date);
      key = info.key;
      label = `${language === 'ar' ? 'أسبوع' : 'KW'} ${info.week} (${info.year})`;
    } else if (granularity === 'monthly') {
      key = r.date.slice(0, 7);
      label = formatMonthLabel(key, language);
    } else if (granularity === 'yearly') {
      key = r.date.slice(0, 4);
      label = key;
    }

    const existing = map.get(key) ?? {
      key,
      label,
      earnings: 0,
      delivered: 0,
      returned: 0,
      processed: 0,
      workDays: 0,
      dateSet: new Set<string>(),
    };

    const earnings = computeDayEarnings(r);
    existing.earnings = roundCurrency(existing.earnings + earnings);
    existing.delivered += r.delivered;
    existing.returned += r.returned;
    existing.processed += computeDayProcessed(r);
    existing.dateSet.add(r.date);
    existing.workDays = existing.dateSet.size;

    map.set(key, existing);
  }

  const buckets: ChartBucket[] = Array.from(map.values())
    .map(({ dateSet: _ds, ...rest }) => rest)
    .sort((a, b) => a.key.localeCompare(b.key));

  const totalEarnings = roundCurrency(buckets.reduce((s, b) => s + b.earnings, 0));
  const totalDelivered = buckets.reduce((s, b) => s + b.delivered, 0);
  const totalReturned = buckets.reduce((s, b) => s + b.returned, 0);
  const totalProcessed = totalDelivered + totalReturned;
  const workDaysCount = buckets.reduce((s, b) => s + b.workDays, 0);

  let periodEarningsComparison: PeriodComparison | null = null;
  let periodParcelsComparison: PeriodComparison | null = null;
  if (buckets.length >= 2) {
    const last = buckets[buckets.length - 1];
    const prev = buckets[buckets.length - 2];
    periodEarningsComparison = computePeriodComparison(last.earnings, prev.earnings);
    periodParcelsComparison = computePeriodComparison(last.delivered, prev.delivered);
  }

  let productivityGrowthPercent: number | null = null;
  if (buckets.length >= 2) {
    const mid = Math.floor(buckets.length / 2);
    const firstHalf = buckets.slice(0, mid);
    const secondHalf = buckets.slice(mid);
    const firstDays = firstHalf.reduce((s, b) => s + b.workDays, 0);
    const secondDays = secondHalf.reduce((s, b) => s + b.workDays, 0);
    const firstAvg = firstDays > 0 ? firstHalf.reduce((s, b) => s + b.delivered, 0) / firstDays : 0;
    const secondAvg = secondDays > 0 ? secondHalf.reduce((s, b) => s + b.delivered, 0) / secondDays : 0;
    if (firstAvg > 0) {
      productivityGrowthPercent = Math.round(((secondAvg - firstAvg) / firstAvg) * 1000) / 10;
    } else if (secondAvg > 0) {
      productivityGrowthPercent = 100;
    } else {
      productivityGrowthPercent = 0;
    }
  }

  let bestPeriod: ChartBucket | null = null;
  let worstPeriod: ChartBucket | null = null;
  for (const b of buckets) {
    if (!bestPeriod || b.earnings > bestPeriod.earnings || (b.earnings === bestPeriod.earnings && b.delivered > bestPeriod.delivered)) {
      bestPeriod = b;
    }
    if (!worstPeriod || b.earnings < worstPeriod.earnings || (b.earnings === worstPeriod.earnings && b.delivered < worstPeriod.delivered)) {
      worstPeriod = b;
    }
  }

  return {
    buckets,
    totalEarnings,
    totalDelivered,
    totalReturned,
    totalProcessed,
    workDaysCount,
    periodEarningsComparison,
    periodParcelsComparison,
    productivityGrowthPercent,
    averageEarningsPerPeriod: buckets.length > 0 ? roundCurrency(totalEarnings / buckets.length) : 0,
    averageEarningsPerWorkDay: workDaysCount > 0 ? roundCurrency(totalEarnings / workDaysCount) : 0,
    bestPeriod,
    worstPeriod,
    returnRatePercent: totalProcessed > 0 ? (totalReturned / totalProcessed) * 100 : 0,
  };
}

export interface ReportParams {
  date?: string;
  month?: number;
  year?: number;
  fromDate?: string;
  toDate?: string;
}

export function generateReport(
  records: WorkDayRecord[],
  scope: ReportScope,
  params: ReportParams,
  referenceDateStr: string = getTodayIsoDate(),
  companyFilter: CompanyFilter = 'all'
): ReportSummary {
  let fromDate = referenceDateStr;
  let toDate = referenceDateStr;

  if (scope === 'daily') {
    const target = params.date && isValidIsoDate(params.date) ? params.date : referenceDateStr;
    fromDate = target;
    toDate = target;
  } else if (scope === 'weekly') {
    const target = params.date && isValidIsoDate(params.date) ? params.date : referenceDateStr;
    const wk = getIsoWeekInfo(target);
    fromDate = wk.startDate;
    toDate = wk.endDate;
  } else if (scope === 'monthly') {
    const [refY, refM] = referenceDateStr.split('-').map(Number);
    const y = params.year ?? refY;
    const m = params.month ?? refM;
    const range = getMonthRange(y, m);
    fromDate = range.startDate;
    toDate = range.endDate;
  } else if (scope === 'yearly') {
    const [refY] = referenceDateStr.split('-').map(Number);
    const y = params.year ?? refY;
    fromDate = `${y}-01-01`;
    toDate = `${y}-12-31`;
  } else {
    fromDate = params.fromDate && isValidIsoDate(params.fromDate) ? params.fromDate : referenceDateStr;
    toDate = params.toDate && isValidIsoDate(params.toDate) ? params.toDate : fromDate;
    if (fromDate > toDate) {
      const tmp = fromDate;
      fromDate = toDate;
      toDate = tmp;
    }
  }

  const filtered = records
    .filter(isWorkDay)
    .filter((r) => (companyFilter === 'all' ? true : (r.company ?? 'Temu') === companyFilter))
    .filter((r) => r.date >= fromDate && r.date <= toDate)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date) || (a.company ?? 'Temu').localeCompare(b.company ?? 'Temu'));

  const dailyTotals = aggregateByCalendarDate(filtered);

  let totalDelivered = 0;
  let totalReturned = 0;
  let totalEarnings = 0;
  let highestIncomeDay: DayHighlight | null = null;
  let highestProductivityDay: DayHighlight | null = null;

  for (const day of dailyTotals) {
    totalDelivered += day.delivered;
    totalReturned += day.returned;
    totalEarnings = roundCurrency(totalEarnings + day.earnings);

    if (!highestIncomeDay || day.earnings > highestIncomeDay.earnings || (day.earnings === highestIncomeDay.earnings && day.date > highestIncomeDay.date)) {
      highestIncomeDay = day;
    }
    if (!highestProductivityDay || day.delivered > highestProductivityDay.delivered || (day.delivered === highestProductivityDay.delivered && day.date > highestProductivityDay.date)) {
      highestProductivityDay = day;
    }
  }

  const workDaysCount = dailyTotals.length;
  const totalProcessed = totalDelivered + totalReturned;

  return {
    scope,
    fromDate,
    toDate,
    workDaysCount,
    totalDelivered,
    totalReturned,
    totalProcessed,
    totalEarnings,
    avgDailyEarnings: workDaysCount > 0 ? roundCurrency(totalEarnings / workDaysCount) : 0,
    avgDailyParcels: workDaysCount > 0 ? totalDelivered / workDaysCount : 0,
    returnRatePercent: totalProcessed > 0 ? (totalReturned / totalProcessed) * 100 : 0,
    highestIncomeDay,
    highestProductivityDay,
    records: filtered,
  };
}

function escapeCsvCell(val: string | number): string {
  const str = String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildReportCsv(
  report: ReportSummary,
  settings: AppSettings,
  headers: {
    date: string;
    company: string;
    delivered: string;
    returned: string;
    processed: string;
    rate: string;
    earnings: string;
    notes: string;
    summaryTitle: string;
    workDays: string;
    totalDelivered: string;
    totalReturned: string;
    totalEarnings: string;
    avgEarnings: string;
    avgParcels: string;
  }
): string {
  const rows: string[] = [];
  rows.push([
    headers.date,
    headers.company,
    headers.delivered,
    headers.returned,
    headers.processed,
    headers.rate,
    headers.earnings,
    headers.notes,
  ].map(escapeCsvCell).join(','));

  for (const r of report.records) {
    rows.push([
      formatDateDisplay(r.date, settings.dateFormat),
      r.company ?? 'Temu',
      r.delivered,
      r.returned,
      computeDayProcessed(r),
      r.ratePerParcel.toFixed(2),
      computeDayEarnings(r).toFixed(2),
      r.notes,
    ].map(escapeCsvCell).join(','));
  }

  rows.push('');
  rows.push([headers.summaryTitle, `${formatDateDisplay(report.fromDate, settings.dateFormat)} - ${formatDateDisplay(report.toDate, settings.dateFormat)}`].map(escapeCsvCell).join(','));
  rows.push([headers.workDays, report.workDaysCount].map(escapeCsvCell).join(','));
  rows.push([headers.totalDelivered, report.totalDelivered].map(escapeCsvCell).join(','));
  rows.push([headers.totalReturned, report.totalReturned].map(escapeCsvCell).join(','));
  rows.push([headers.totalEarnings, `${report.totalEarnings.toFixed(2)} ${settings.currency}`].map(escapeCsvCell).join(','));
  rows.push([headers.avgEarnings, `${report.avgDailyEarnings.toFixed(2)} ${settings.currency}`].map(escapeCsvCell).join(','));
  rows.push([headers.avgParcels, report.avgDailyParcels.toFixed(1)].map(escapeCsvCell).join(','));

  return '\uFEFF' + rows.join('\r\n');
}

export function buildReportJson(report: ReportSummary, settings: AppSettings): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      currency: settings.currency,
      dateFormat: settings.dateFormat,
      period: {
        scope: report.scope,
        from: report.fromDate,
        to: report.toDate,
      },
      summary: {
        workDaysCount: report.workDaysCount,
        totalDelivered: report.totalDelivered,
        totalReturned: report.totalReturned,
        totalProcessed: report.totalProcessed,
        totalEarnings: report.totalEarnings,
        avgDailyEarnings: report.avgDailyEarnings,
        avgDailyParcels: Math.round(report.avgDailyParcels * 100) / 100,
        returnRatePercent: Math.round(report.returnRatePercent * 100) / 100,
        highestIncomeDay: report.highestIncomeDay,
        highestProductivityDay: report.highestProductivityDay,
      },
      records: report.records.map((r) => ({
        date: r.date,
        company: r.company ?? 'Temu',
        delivered: r.delivered,
        returned: r.returned,
        processed: computeDayProcessed(r),
        ratePerParcel: r.ratePerParcel,
        earnings: computeDayEarnings(r),
        notes: r.notes,
      })),
    },
    null,
    2
  );
}

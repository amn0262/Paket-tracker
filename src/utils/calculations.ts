import {
  DEFAULT_COMPANIES,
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
  type PeriodComparison,
  type ReportExportOptions,
  type ReportScope,
  type ReportSummary,
  type WorkDayRecord,
} from '../types/tracker';

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getRateForCompany(
  settings: AppSettings,
  companyName: string
): { rate: number; isLastSaved: boolean } {
  const lastSaved = settings.lastSavedRatesByCompany?.[companyName];
  if (typeof lastSaved === 'number' && Number.isFinite(lastSaved) && lastSaved >= 0) {
    return { rate: roundCurrency(lastSaved), isLastSaved: true };
  }
  const configured = settings.companies?.find((c) => c.name === companyName);
  if (configured && Number.isFinite(configured.defaultRate) && configured.defaultRate >= 0) {
    return { rate: roundCurrency(configured.defaultRate), isLastSaved: false };
  }
  if (
    settings.lastSavedCompany === companyName &&
    typeof settings.lastSavedRate === 'number' &&
    Number.isFinite(settings.lastSavedRate) &&
    settings.lastSavedRate >= 0
  ) {
    return { rate: roundCurrency(settings.lastSavedRate), isLastSaved: true };
  }
  return { rate: roundCurrency(settings.defaultRate), isLastSaved: false };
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

export function getOrderedCompanies(
  configuredCompanyNames: string[],
  records: WorkDayRecord[]
): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const name of configuredCompanyNames) {
    const trimmed = name.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      ordered.push(trimmed);
    }
  }
  for (const r of records) {
    const c = (r.company ?? 'Temu').trim();
    if (c && !seen.has(c)) {
      seen.add(c);
      ordered.push(c);
    }
  }
  return ordered;
}

function computeCompanyBreakdown(
  allWorkRecords: WorkDayRecord[],
  configuredCompanyNames: string[]
): { breakdown: Record<string, CompanyStats>; order: string[] } {
  const grandTotalEarnings = roundCurrency(
    allWorkRecords.reduce((sum, r) => sum + computeDayEarnings(r), 0)
  );

  const order = getOrderedCompanies(configuredCompanyNames, allWorkRecords);
  const breakdown: Record<string, CompanyStats> = {};

  for (const company of order) {
    const companyRecords = allWorkRecords.filter((r) => (r.company ?? 'Temu') === company);
    const delivered = companyRecords.reduce((s, r) => s + r.delivered, 0);
    const returned = companyRecords.reduce((s, r) => s + r.returned, 0);
    const earnings = roundCurrency(companyRecords.reduce((s, r) => s + computeDayEarnings(r), 0));
    const uniqueDays = new Set(companyRecords.map((r) => r.date)).size;

    breakdown[company] = {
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
  return { breakdown, order };
}

export function computeDashboardStats(
  records: WorkDayRecord[],
  referenceDateStr: string = getTodayIsoDate(),
  companyFilter: CompanyFilter = 'all',
  configuredCompanyNames: string[] = DEFAULT_COMPANIES.map((c) => c.name)
): DashboardStats {
  const allWorkDays = records.filter(isWorkDay);
  const { breakdown: companyBreakdown, order: companyOrder } = computeCompanyBreakdown(
    allWorkDays,
    configuredCompanyNames
  );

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
    companyOrder,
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

  const { breakdown, order } = computeCompanyBreakdown(filtered, []);
  const companyBreakdown = order.map((name) => breakdown[name]).filter(Boolean);

  return {
    scope,
    fromDate,
    toDate,
    companyFilter,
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
    companyBreakdown,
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

export interface CsvExportHeaders {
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
  personLabel?: string;
  companyScopeLabel?: string;
  companyBreakdownTitle?: string;
  shareLabel?: string;
  companyAllLabel?: string;
}

export function buildReportCsv(
  report: ReportSummary,
  settings: AppSettings,
  headers: CsvExportHeaders,
  options?: Partial<ReportExportOptions>
): string {
  const opts: ReportExportOptions = {
    personName: options?.personName ?? settings.driverName ?? '',
    documentTitle: options?.documentTitle ?? headers.summaryTitle,
    includeSummary: options?.includeSummary ?? true,
    includeCompanyBreakdown: options?.includeCompanyBreakdown ?? true,
    includeDailyTable: options?.includeDailyTable ?? true,
    includeNotes: options?.includeNotes ?? true,
    includeSignature: options?.includeSignature ?? true,
  };

  const rows: string[] = [];

  // Formal Header Metadata
  if (opts.documentTitle.trim()) {
    rows.push([opts.documentTitle.trim()].map(escapeCsvCell).join(','));
  }
  if (opts.personName.trim() && headers.personLabel) {
    rows.push([headers.personLabel, opts.personName.trim()].map(escapeCsvCell).join(','));
  }
  rows.push(
    [
      headers.summaryTitle,
      `${formatDateDisplay(report.fromDate, settings.dateFormat)} - ${formatDateDisplay(
        report.toDate,
        settings.dateFormat
      )}`,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  if (headers.companyScopeLabel) {
    const scopeName =
      report.companyFilter === 'all'
        ? headers.companyAllLabel ?? 'All'
        : report.companyFilter;
    rows.push([headers.companyScopeLabel, scopeName].map(escapeCsvCell).join(','));
  }
  rows.push('');

  if (opts.includeDailyTable) {
    const tableHeaders = [
      headers.date,
      headers.company,
      headers.delivered,
      headers.returned,
      headers.processed,
      headers.rate,
      headers.earnings,
    ];
    if (opts.includeNotes) {
      tableHeaders.push(headers.notes);
    }
    rows.push(tableHeaders.map(escapeCsvCell).join(','));

    for (const r of report.records) {
      const cols: Array<string | number> = [
        formatDateDisplay(r.date, settings.dateFormat),
        r.company ?? 'Temu',
        r.delivered,
        r.returned,
        computeDayProcessed(r),
        r.ratePerParcel.toFixed(2),
        computeDayEarnings(r).toFixed(2),
      ];
      if (opts.includeNotes) {
        cols.push(r.notes);
      }
      rows.push(cols.map(escapeCsvCell).join(','));
    }
    rows.push('');
  }

  if (opts.includeCompanyBreakdown && report.companyBreakdown.length > 0) {
    rows.push([headers.companyBreakdownTitle ?? headers.company].map(escapeCsvCell).join(','));
    rows.push(
      [
        headers.company,
        headers.workDays,
        headers.delivered,
        headers.returned,
        headers.earnings,
        headers.shareLabel ?? '%',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    for (const c of report.companyBreakdown) {
      rows.push(
        [
          c.company,
          c.workDaysCount,
          c.delivered,
          c.returned,
          `${c.earnings.toFixed(2)} ${settings.currency}`,
          `${c.sharePercent.toFixed(1)}%`,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
    rows.push('');
  }

  if (opts.includeSummary) {
    rows.push([headers.workDays, report.workDaysCount].map(escapeCsvCell).join(','));
    rows.push([headers.totalDelivered, report.totalDelivered].map(escapeCsvCell).join(','));
    rows.push([headers.totalReturned, report.totalReturned].map(escapeCsvCell).join(','));
    rows.push([headers.totalEarnings, `${report.totalEarnings.toFixed(2)} ${settings.currency}`].map(escapeCsvCell).join(','));
    rows.push([headers.avgEarnings, `${report.avgDailyEarnings.toFixed(2)} ${settings.currency}`].map(escapeCsvCell).join(','));
    rows.push([headers.avgParcels, report.avgDailyParcels.toFixed(1)].map(escapeCsvCell).join(','));
  }

  return '\uFEFF' + rows.join('\r\n');
}

export function buildReportJson(
  report: ReportSummary,
  settings: AppSettings,
  options?: Partial<ReportExportOptions>
): string {
  const opts: ReportExportOptions = {
    personName: options?.personName ?? settings.driverName ?? '',
    documentTitle: options?.documentTitle ?? '',
    includeSummary: options?.includeSummary ?? true,
    includeCompanyBreakdown: options?.includeCompanyBreakdown ?? true,
    includeDailyTable: options?.includeDailyTable ?? true,
    includeNotes: options?.includeNotes ?? true,
    includeSignature: options?.includeSignature ?? true,
  };

  const payload: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    documentTitle: opts.documentTitle.trim() || undefined,
    personName: opts.personName.trim() || undefined,
    currency: settings.currency,
    dateFormat: settings.dateFormat,
    companyFilter: report.companyFilter,
    period: {
      scope: report.scope,
      from: report.fromDate,
      to: report.toDate,
    },
  };

  if (opts.includeSummary) {
    payload.summary = {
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
    };
  }

  if (opts.includeCompanyBreakdown) {
    payload.companyBreakdown = report.companyBreakdown;
  }

  if (opts.includeDailyTable) {
    payload.records = report.records.map((r) => {
      const row: Record<string, unknown> = {
        date: r.date,
        company: r.company ?? 'Temu',
        delivered: r.delivered,
        returned: r.returned,
        processed: computeDayProcessed(r),
        ratePerParcel: r.ratePerParcel,
        earnings: computeDayEarnings(r),
      };
      if (opts.includeNotes) {
        row.notes = r.notes;
      }
      return row;
    });
  }

  return JSON.stringify(payload, null, 2);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface OfficialHtmlLabels {
  brandName: string;
  statementBadge: string;
  personLabel: string;
  unspecifiedPerson: string;
  issueDateLabel: string;
  referenceLabel: string;
  periodLabel: string;
  companyScopeLabel: string;
  companyAllLabel: string;
  currencyLabel: string;
  workDays: string;
  delivered: string;
  returned: string;
  totalEarnings: string;
  avgEarnings: string;
  avgParcels: string;
  bestIncomeDay: string;
  bestProdDay: string;
  companyBreakdownTitle: string;
  colDate: string;
  colCompany: string;
  colDelivered: string;
  colReturned: string;
  colProcessed: string;
  colRate: string;
  colEarnings: string;
  colNotes: string;
  shareLabel: string;
  signaturePersonLabel: string;
  signatureDateLabel: string;
  signatureNote: string;
  emptyRowsText: string;
}

export function buildOfficialReportHtml(
  report: ReportSummary,
  settings: AppSettings,
  labels: OfficialHtmlLabels,
  options: ReportExportOptions,
  issueIsoDate: string = getTodayIsoDate()
): string {
  const dir = settings.language === 'ar' ? 'rtl' : 'ltr';
  const lang = settings.language;
  const titleText = escapeHtml(options.documentTitle.trim() || labels.statementBadge);
  const personDisplay = escapeHtml(options.personName.trim() || labels.unspecifiedPerson);
  const companyScopeText = escapeHtml(
    report.companyFilter === 'all' ? labels.companyAllLabel : report.companyFilter
  );
  const refCode = `PT-${report.fromDate.replace(/-/g, '')}-${report.toDate.replace(/-/g, '')}`;

  const summaryHtml = options.includeSummary
    ? `<section class="grid-summary">
        <div class="kpi"><div class="kpi-label">${escapeHtml(labels.workDays)}</div><div class="kpi-val">${escapeHtml(formatNumber(report.workDaysCount))}</div></div>
        <div class="kpi"><div class="kpi-label">${escapeHtml(labels.delivered)}</div><div class="kpi-val green">${escapeHtml(formatNumber(report.totalDelivered))}</div></div>
        <div class="kpi"><div class="kpi-label">${escapeHtml(labels.returned)}</div><div class="kpi-val red">${escapeHtml(formatNumber(report.totalReturned))}</div></div>
        <div class="kpi highlight"><div class="kpi-label">${escapeHtml(labels.totalEarnings)}</div><div class="kpi-val green">${escapeHtml(formatCurrency(report.totalEarnings, settings.currency))}</div></div>
        <div class="kpi"><div class="kpi-label">${escapeHtml(labels.avgEarnings)}</div><div class="kpi-val">${escapeHtml(formatCurrency(report.avgDailyEarnings, settings.currency))}</div></div>
        <div class="kpi"><div class="kpi-label">${escapeHtml(labels.avgParcels)}</div><div class="kpi-val">${escapeHtml(formatNumber(report.avgDailyParcels, 1))}</div></div>
        <div class="kpi"><div class="kpi-label">${escapeHtml(labels.bestIncomeDay)}</div><div class="kpi-val">${report.highestIncomeDay ? escapeHtml(formatCurrency(report.highestIncomeDay.earnings, settings.currency)) : '—'}</div></div>
        <div class="kpi"><div class="kpi-label">${escapeHtml(labels.bestProdDay)}</div><div class="kpi-val">${report.highestProductivityDay ? escapeHtml(formatNumber(report.highestProductivityDay.delivered)) : '—'}</div></div>
      </section>`
    : '';

  const companyHtml =
    options.includeCompanyBreakdown && report.companyBreakdown.length > 0
      ? `<section class="section">
          <h2>${escapeHtml(labels.companyBreakdownTitle)}</h2>
          <table>
            <thead>
              <tr>
                <th>${escapeHtml(labels.colCompany)}</th>
                <th class="num">${escapeHtml(labels.workDays)}</th>
                <th class="num">${escapeHtml(labels.colDelivered)}</th>
                <th class="num">${escapeHtml(labels.colReturned)}</th>
                <th class="num">${escapeHtml(labels.colEarnings)}</th>
                <th class="num">${escapeHtml(labels.shareLabel)}</th>
              </tr>
            </thead>
            <tbody>
              ${report.companyBreakdown
                .map(
                  (c) => `<tr>
                    <td><strong>${escapeHtml(c.company)}</strong></td>
                    <td class="num"><span dir="ltr">${escapeHtml(formatNumber(c.workDaysCount))}</span></td>
                    <td class="num green"><span dir="ltr">${escapeHtml(formatNumber(c.delivered))}</span></td>
                    <td class="num red"><span dir="ltr">${escapeHtml(formatNumber(c.returned))}</span></td>
                    <td class="num green"><span dir="ltr"><strong>${escapeHtml(formatCurrency(c.earnings, settings.currency))}</strong></span></td>
                    <td class="num"><span dir="ltr">${escapeHtml(formatNumber(c.sharePercent, 1))}%</span></td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </section>`
      : '';

  const tableHtml = options.includeDailyTable
    ? `<section class="section">
        ${
          report.records.length === 0
            ? `<p class="empty">${escapeHtml(labels.emptyRowsText)}</p>`
            : `<table>
                <thead>
                  <tr>
                    <th>${escapeHtml(labels.colDate)}</th>
                    <th>${escapeHtml(labels.colCompany)}</th>
                    <th class="num">${escapeHtml(labels.colDelivered)}</th>
                    <th class="num">${escapeHtml(labels.colReturned)}</th>
                    <th class="num">${escapeHtml(labels.colProcessed)}</th>
                    <th class="num">${escapeHtml(labels.colRate)}</th>
                    <th class="num">${escapeHtml(labels.colEarnings)}</th>
                    ${options.includeNotes ? `<th>${escapeHtml(labels.colNotes)}</th>` : ''}
                  </tr>
                </thead>
                <tbody>
                  ${report.records
                    .map(
                      (r) => `<tr>
                        <td class="mono">${escapeHtml(formatDateDisplay(r.date, settings.dateFormat))}</td>
                        <td><strong>${escapeHtml(r.company ?? 'Temu')}</strong></td>
                        <td class="num green"><span dir="ltr">${escapeHtml(formatNumber(r.delivered))}</span></td>
                        <td class="num red"><span dir="ltr">${escapeHtml(formatNumber(r.returned))}</span></td>
                        <td class="num"><span dir="ltr">${escapeHtml(formatNumber(computeDayProcessed(r)))}</span></td>
                        <td class="num mono"><span dir="ltr">${escapeHtml(formatCurrency(r.ratePerParcel, settings.currency))}</span></td>
                        <td class="num green mono"><span dir="ltr"><strong>${escapeHtml(formatCurrency(computeDayEarnings(r), settings.currency))}</strong></span></td>
                        ${options.includeNotes ? `<td>${escapeHtml(r.notes || '—')}</td>` : ''}
                      </tr>`
                    )
                    .join('')}
                </tbody>
              </table>`
        }
      </section>`
    : '';

  const signatureHtml = options.includeSignature
    ? `<footer class="signature-grid">
        <div class="sig-box">
          <div class="sig-label">${escapeHtml(labels.signaturePersonLabel)}</div>
          <div class="sig-name">${personDisplay}</div>
          <div class="sig-line"></div>
        </div>
        <div class="sig-box">
          <div class="sig-label">${escapeHtml(labels.signatureDateLabel)}</div>
          <div class="sig-name">${escapeHtml(formatDateDisplay(issueIsoDate, settings.dateFormat))}</div>
          <div class="sig-line"></div>
        </div>
      </footer>
      <p class="footer-note">${escapeHtml(labels.signatureNote)}</p>`
    : '';

  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${titleText} — ${personDisplay}</title>
  <style>
    body { font-family: system-ui, -apple-system, 'Segoe UI', Tahoma, Arial, sans-serif; color: #0f172a; background: #f8fafc; margin: 0; padding: 24px; line-height: 1.5; }
    .doc { max-width: 920px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-top: 6px solid #0F2942; padding: 32px; }
    .doc-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 18px; }
    .brand { font-size: 13px; font-weight: 700; color: #0F2942; letter-spacing: 0.02em; }
    h1 { margin: 4px 0 0; font-size: 24px; color: #0F2942; }
    .ref { text-align: end; font-size: 12px; color: #475569; }
    .meta-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; background: #f8fafc; border: 1px solid #e2e8f0; padding: 14px; margin-top: 18px; }
    .meta-label { font-size: 11px; color: #64748b; }
    .meta-val { font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 2px; }
    .grid-summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 20px; }
    .kpi { border: 1px solid #e2e8f0; padding: 12px; background: #ffffff; }
    .kpi.highlight { background: #f0fdf4; border-color: #bbf7d0; }
    .kpi-label { font-size: 11px; color: #64748b; }
    .kpi-val { font-size: 17px; font-weight: 800; color: #0F2942; margin-top: 4px; font-variant-numeric: tabular-nums; }
    .green { color: #15803d; }
    .red { color: #dc2626; }
    .section { margin-top: 24px; }
    .section h2 { font-size: 14px; color: #0F2942; margin: 0 0 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 8px 6px; text-align: start; }
    th { background: #f8fafc; color: #334155; font-weight: 700; }
    .num { text-align: end; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .mono { font-variant-numeric: tabular-nums; }
    .signature-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 36px; padding-top: 18px; border-top: 1px solid #cbd5e1; }
    .sig-label { font-size: 11px; color: #64748b; }
    .sig-name { font-size: 13px; font-weight: 700; color: #0f172a; margin-top: 4px; }
    .sig-line { margin-top: 28px; border-bottom: 1px dashed #94a3b8; }
    .footer-note { margin-top: 14px; font-size: 11px; color: #64748b; text-align: center; }
    .empty { color: #64748b; font-size: 13px; text-align: center; padding: 20px 0; }
    @media print { body { background: #fff; padding: 0; } .doc { border: none; border-top: 5px solid #0F2942; padding: 0; max-width: 100%; } }
    @media (max-width: 640px) { .meta-grid, .grid-summary, .signature-grid { grid-template-columns: 1fr 1fr; } }
  </style>
</head>
<body>
  <article class="doc">
    <header class="doc-header">
      <div>
        <div class="brand">${escapeHtml(labels.brandName)}</div>
        <h1>${titleText}</h1>
      </div>
      <div class="ref">
        <div><strong>${escapeHtml(labels.referenceLabel)}:</strong> <span class="mono">${escapeHtml(refCode)}</span></div>
        <div><strong>${escapeHtml(labels.issueDateLabel)}:</strong> <span class="mono">${escapeHtml(formatDateDisplay(issueIsoDate, settings.dateFormat))}</span></div>
      </div>
    </header>

    <section class="meta-grid">
      <div><div class="meta-label">${escapeHtml(labels.personLabel)}</div><div class="meta-val">${personDisplay}</div></div>
      <div><div class="meta-label">${escapeHtml(labels.periodLabel)}</div><div class="meta-val mono">${escapeHtml(formatDateDisplay(report.fromDate, settings.dateFormat))} – ${escapeHtml(formatDateDisplay(report.toDate, settings.dateFormat))}</div></div>
      <div><div class="meta-label">${escapeHtml(labels.companyScopeLabel)}</div><div class="meta-val">${companyScopeText}</div></div>
      <div><div class="meta-label">${escapeHtml(labels.currencyLabel)}</div><div class="meta-val">${escapeHtml(settings.currency)}</div></div>
    </section>

    ${summaryHtml}
    ${companyHtml}
    ${tableHtml}
    ${signatureHtml}
  </article>
</body>
</html>`;
}

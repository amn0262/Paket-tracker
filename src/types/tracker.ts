export type Language = 'ar' | 'de';

export type CurrencyCode = 'EUR' | 'USD' | 'CHF' | 'GBP';

export type DateFormatStyle = 'DD.MM.YYYY' | 'YYYY-MM-DD' | 'DD/MM/YYYY';

export type ParcelCompany = string;

export interface CompanyConfig {
  name: string;
  defaultRate: number;
}

export const DEFAULT_COMPANIES: CompanyConfig[] = [
  { name: 'Temu', defaultRate: 1.2 },
  { name: 'Hermes', defaultRate: 1.2 },
];

export const PARCEL_COMPANIES: string[] = DEFAULT_COMPANIES.map((c) => c.name);

export type CompanyFilter = 'all' | ParcelCompany;

export type NavTab = 'dashboard' | 'log' | 'history' | 'analytics' | 'settings';

export type ChartGranularity = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type ReportScope = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';

export interface WorkDayRecord {
  id: string;
  date: string; // YYYY-MM-DD
  company: ParcelCompany;
  delivered: number;
  returned: number;
  ratePerParcel: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  language: Language;
  currency: CurrencyCode;
  dateFormat: DateFormatStyle;
  driverName: string;
  companies: CompanyConfig[];
  defaultRate: number;
  lastSavedRate: number | null;
  lastSavedRatesByCompany: Record<string, number>;
  defaultCompany: ParcelCompany;
  lastSavedCompany: ParcelCompany | null;
  backupReminderDays: number;
  lastBackupAt: string | null;
}

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'ar',
  currency: 'EUR',
  dateFormat: 'DD.MM.YYYY',
  driverName: '',
  companies: DEFAULT_COMPANIES.map((c) => ({ ...c })),
  defaultRate: 1.2,
  lastSavedRate: null,
  lastSavedRatesByCompany: {},
  defaultCompany: 'Temu',
  lastSavedCompany: null,
  backupReminderDays: 7,
  lastBackupAt: null,
};

export interface PeriodComparison {
  current: number;
  previous: number;
  delta: number;
  percentChange: number | null; // null if both 0; +100 if previous=0 & current>0
  hasPrevious: boolean;
}

export interface DayHighlight {
  date: string;
  earnings: number;
  delivered: number;
  returned: number;
}

export interface CompanyStats {
  company: ParcelCompany;
  delivered: number;
  returned: number;
  processed: number;
  earnings: number;
  workDaysCount: number;
  avgRatePerParcel: number;
  sharePercent: number;
}

export interface DashboardStats {
  totalEarnings: number;
  todayEarnings: number;
  yesterdayEarnings: number;
  todayComparison: PeriodComparison;
  weekEarnings: number;
  prevWeekEarnings: number;
  weekComparison: PeriodComparison;
  monthEarnings: number;
  prevMonthEarnings: number;
  monthComparison: PeriodComparison;
  yearEarnings: number;
  prevYearEarnings: number;
  yearComparison: PeriodComparison;
  totalDelivered: number;
  totalReturned: number;
  totalProcessed: number;
  workDaysCount: number;
  avgDeliveredPerDay: number;
  avgDailyEarnings: number;
  avgRatePerParcel: number;
  overallReturnRate: number;
  highestEarningsDay: DayHighlight | null;
  bestParcelsDay: DayHighlight | null;
  lowestProductivityDay: DayHighlight | null;
  companyBreakdown: Record<string, CompanyStats>;
  companyOrder: string[];
}

export interface ChartBucket {
  key: string;
  label: string;
  earnings: number;
  delivered: number;
  returned: number;
  processed: number;
  workDays: number;
}

export interface AnalyticsSummary {
  buckets: ChartBucket[];
  totalEarnings: number;
  totalDelivered: number;
  totalReturned: number;
  totalProcessed: number;
  workDaysCount: number;
  periodEarningsComparison: PeriodComparison | null;
  periodParcelsComparison: PeriodComparison | null;
  productivityGrowthPercent: number | null;
  averageEarningsPerPeriod: number;
  averageEarningsPerWorkDay: number;
  bestPeriod: ChartBucket | null;
  worstPeriod: ChartBucket | null;
  returnRatePercent: number;
}

export interface ReportSummary {
  scope: ReportScope;
  fromDate: string;
  toDate: string;
  companyFilter: CompanyFilter;
  workDaysCount: number;
  totalDelivered: number;
  totalReturned: number;
  totalProcessed: number;
  totalEarnings: number;
  avgDailyEarnings: number;
  avgDailyParcels: number;
  returnRatePercent: number;
  highestIncomeDay: DayHighlight | null;
  highestProductivityDay: DayHighlight | null;
  companyBreakdown: CompanyStats[];
  records: WorkDayRecord[];
}

export interface ReportExportOptions {
  personName: string;
  documentTitle: string;
  includeSummary: boolean;
  includeCompanyBreakdown: boolean;
  includeDailyTable: boolean;
  includeNotes: boolean;
  includeSignature: boolean;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateRecordsForCharts,
  buildReportCsv,
  buildReportJson,
  computeDashboardStats,
  computeDayEarnings,
  computeDayProcessed,
  computeDayReturnRate,
  formatCurrency,
  formatDateDisplay,
  generateReport,
  getIsoWeekInfo,
  isValidIsoDate,
} from './calculations';
import { DEFAULT_SETTINGS, type WorkDayRecord } from '../types/tracker';

function makeRecord(overrides: Partial<WorkDayRecord>): WorkDayRecord {
  const company = overrides.company ?? 'Temu';
  return {
    id: overrides.id ?? `rec_${overrides.date ?? '2026-12-13'}_${company}`,
    date: overrides.date ?? '2026-12-13',
    company,
    delivered: overrides.delivered ?? 0,
    returned: overrides.returned ?? 0,
    ratePerParcel: overrides.ratePerParcel ?? 1.2,
    notes: overrides.notes ?? '',
    createdAt: '2026-12-13T10:00:00.000Z',
    updatedAt: '2026-12-13T10:00:00.000Z',
  };
}

test('basic parcel earnings and processed items exclude returns from pay', () => {
  const rec = makeRecord({ company: 'Hermes', delivered: 85, returned: 5, ratePerParcel: 1.35 });
  assert.equal(computeDayEarnings(rec), 114.75);
  assert.equal(computeDayProcessed(rec), 90);
  assert.equal(Math.round(computeDayReturnRate(rec) * 100) / 100, 5.56);
});

test('German DD.MM.YYYY date formatting and currency formatting', () => {
  assert.equal(formatDateDisplay('2026-12-13', 'DD.MM.YYYY'), '13.12.2026');
  assert.equal(formatDateDisplay('2026-01-05', 'YYYY-MM-DD'), '2026-01-05');
  assert.equal(formatDateDisplay('2026-01-05', 'DD/MM/YYYY'), '05/01/2026');
  assert.equal(isValidIsoDate('2026-02-29'), false);
  assert.equal(isValidIsoDate('2024-02-29'), true);
  assert.match(formatCurrency(114.75, 'EUR'), /114,75\s€/);
});

test('empty database produces zeroed KPIs and zeroed company breakdown', () => {
  const stats = computeDashboardStats([], '2026-12-13');
  assert.equal(stats.totalEarnings, 0);
  assert.equal(stats.workDaysCount, 0);
  assert.equal(stats.avgDeliveredPerDay, 0);
  assert.equal(stats.avgDailyEarnings, 0);
  assert.equal(stats.avgRatePerParcel, 0);
  assert.equal(stats.highestEarningsDay, null);
  assert.equal(stats.bestParcelsDay, null);
  assert.equal(stats.lowestProductivityDay, null);
  assert.equal(stats.companyBreakdown.Temu.earnings, 0);
  assert.equal(stats.companyBreakdown.Hermes.earnings, 0);
});

test('multi-company same-day records count as 1 calendar work day and compute company breakdown', () => {
  const records: WorkDayRecord[] = [
    makeRecord({ date: '2026-12-13', company: 'Temu', delivered: 60, returned: 2, ratePerParcel: 1.5 }), // 90.00
    makeRecord({ date: '2026-12-13', company: 'Hermes', delivered: 40, returned: 2, ratePerParcel: 1.5 }), // 60.00 (Same day!)
    makeRecord({ date: '2026-12-12', company: 'Hermes', delivered: 80, returned: 2, ratePerParcel: 1.25 }), // 100.00
    makeRecord({ date: '2026-12-05', company: 'Temu', delivered: 60, returned: 6, ratePerParcel: 1.2 }), // 72.00
    makeRecord({ date: '2026-12-01', company: 'Temu', delivered: 0, returned: 0, ratePerParcel: 1.2 }), // Non-work day
  ];

  const allStats = computeDashboardStats(records, '2026-12-13', 'all');
  // 2026-12-13 (Temu + Hermes) + 2026-12-12 + 2026-12-05 = 3 unique calendar work days
  assert.equal(allStats.workDaysCount, 3);
  assert.equal(allStats.totalDelivered, 240);
  assert.equal(allStats.totalReturned, 12);
  assert.equal(allStats.totalEarnings, 322);
  assert.equal(allStats.todayEarnings, 150);
  assert.equal(allStats.highestEarningsDay?.date, '2026-12-13');
  assert.equal(allStats.highestEarningsDay?.earnings, 150);
  assert.equal(allStats.bestParcelsDay?.date, '2026-12-13');
  assert.equal(allStats.bestParcelsDay?.delivered, 100);

  // Company breakdown checks
  assert.equal(allStats.companyBreakdown.Temu.delivered, 120);
  assert.equal(allStats.companyBreakdown.Temu.earnings, 162);
  assert.equal(allStats.companyBreakdown.Hermes.delivered, 120);
  assert.equal(allStats.companyBreakdown.Hermes.earnings, 160);

  // Filtered by Hermes only
  const hermesStats = computeDashboardStats(records, '2026-12-13', 'Hermes');
  assert.equal(hermesStats.workDaysCount, 2);
  assert.equal(hermesStats.totalDelivered, 120);
  assert.equal(hermesStats.totalEarnings, 160);
});

test('ISO week boundary calculation', () => {
  const sun = getIsoWeekInfo('2026-12-13');
  assert.equal(sun.startDate, '2026-12-07');
  assert.equal(sun.endDate, '2026-12-13');
  assert.equal(sun.week, 50);
});

test('charts aggregation and reports filter by company and reconcile identically', () => {
  const records: WorkDayRecord[] = [
    makeRecord({ date: '2026-12-10', company: 'Temu', delivered: 70, returned: 3, ratePerParcel: 1.4 }), // 98.00
    makeRecord({ date: '2026-12-11', company: 'Hermes', delivered: 90, returned: 7, ratePerParcel: 1.4 }), // 126.00
  ];

  const temuDash = computeDashboardStats(records, '2026-12-11', 'Temu');
  const temuCharts = aggregateRecordsForCharts(records, 'monthly', 'DD.MM.YYYY', 'de', undefined, 'Temu');
  const temuReport = generateReport(records, 'monthly', { year: 2026, month: 12 }, '2026-12-11', 'Temu');

  assert.equal(temuCharts.totalEarnings, temuDash.totalEarnings);
  assert.equal(temuReport.totalEarnings, temuDash.totalEarnings);
  assert.equal(temuReport.totalDelivered, 70);
  assert.equal(temuReport.workDaysCount, 1);

  const fullReport = generateReport(records, 'monthly', { year: 2026, month: 12 }, '2026-12-11', 'all');
  const csv = buildReportCsv(fullReport, DEFAULT_SETTINGS, {
    date: 'Datum',
    company: 'Anbieter',
    delivered: 'Zugestellt',
    returned: 'Retouren',
    processed: 'Gesamt',
    rate: 'Satz',
    earnings: 'Verdienst',
    notes: 'Notizen',
    summaryTitle: 'Bericht',
    workDays: 'Arbeitstage',
    totalDelivered: 'Summe zugestellt',
    totalReturned: 'Summe Retouren',
    totalEarnings: 'Gesamtverdienst',
    avgEarnings: 'Ø Verdienst',
    avgParcels: 'Ø Pakete',
  });
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('Hermes'));
  assert.ok(csv.includes('Temu'));

  const json = JSON.parse(buildReportJson(fullReport, DEFAULT_SETTINGS));
  assert.equal(json.summary.totalEarnings, 224);
  assert.equal(json.records[0].company, 'Hermes');
});

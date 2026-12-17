import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateRecordsForCharts,
  buildOfficialReportHtml,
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
  getRateForCompany,
  isValidIsoDate,
} from './calculations';
import { DEFAULT_SETTINGS, type AppSettings, type WorkDayRecord } from '../types/tracker';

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

test('per-company default and last-saved rates resolve independently', () => {
  const settings: AppSettings = {
    ...DEFAULT_SETTINGS,
    companies: [
      { name: 'Temu', defaultRate: 1.25 },
      { name: 'Hermes', defaultRate: 1.55 },
      { name: 'DHL', defaultRate: 1.8 },
    ],
    lastSavedRatesByCompany: {
      Temu: 1.4,
    },
  };

  assert.deepEqual(getRateForCompany(settings, 'Temu'), { rate: 1.4, isLastSaved: true });
  assert.deepEqual(getRateForCompany(settings, 'Hermes'), { rate: 1.55, isLastSaved: false });
  assert.deepEqual(getRateForCompany(settings, 'DHL'), { rate: 1.8, isLastSaved: false });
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

test('multi-company same-day records and deleted historical company preserve calendar day count and totals', () => {
  const records: WorkDayRecord[] = [
    makeRecord({ date: '2026-12-13', company: 'Temu', delivered: 60, returned: 2, ratePerParcel: 1.5 }), // 90.00
    makeRecord({ date: '2026-12-13', company: 'Hermes', delivered: 40, returned: 2, ratePerParcel: 1.5 }), // 60.00
    makeRecord({ date: '2026-12-12', company: 'Hermes', delivered: 80, returned: 2, ratePerParcel: 1.25 }), // 100.00
    makeRecord({ date: '2026-12-05', company: 'Temu', delivered: 60, returned: 6, ratePerParcel: 1.2 }), // 72.00
    makeRecord({ date: '2026-12-01', company: 'Temu', delivered: 0, returned: 0, ratePerParcel: 1.2 }), // Non-work day
  ];

  // Even if Hermes were deleted from active list ['Temu'], historical Hermes records still appear
  const allStats = computeDashboardStats(records, '2026-12-13', 'all', ['Temu']);
  assert.equal(allStats.workDaysCount, 3);
  assert.equal(allStats.totalDelivered, 240);
  assert.equal(allStats.totalReturned, 12);
  assert.equal(allStats.totalEarnings, 322);
  assert.equal(allStats.todayEarnings, 150);
  assert.deepEqual(allStats.companyOrder, ['Temu', 'Hermes']);

  assert.equal(allStats.companyBreakdown.Temu.delivered, 120);
  assert.equal(allStats.companyBreakdown.Temu.earnings, 162);
  assert.equal(allStats.companyBreakdown.Hermes.delivered, 120);
  assert.equal(allStats.companyBreakdown.Hermes.earnings, 160);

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

test('flexible official CSV, JSON, and HTML exports include person name and honor section toggles', () => {
  const records: WorkDayRecord[] = [
    makeRecord({ date: '2026-12-10', company: 'Temu', delivered: 70, returned: 3, ratePerParcel: 1.4, notes: 'Route A' }),
    makeRecord({ date: '2026-12-11', company: 'Hermes', delivered: 90, returned: 7, ratePerParcel: 1.4, notes: 'Route B' }),
  ];

  const temuDash = computeDashboardStats(records, '2026-12-11', 'Temu');
  const temuCharts = aggregateRecordsForCharts(records, 'monthly', 'DD.MM.YYYY', 'de', undefined, 'Temu');
  const temuReport = generateReport(records, 'monthly', { year: 2026, month: 12 }, '2026-12-11', 'Temu');

  assert.equal(temuCharts.totalEarnings, temuDash.totalEarnings);
  assert.equal(temuReport.totalEarnings, temuDash.totalEarnings);
  assert.equal(temuReport.totalDelivered, 70);
  assert.equal(temuReport.workDaysCount, 1);

  const fullReport = generateReport(records, 'monthly', { year: 2026, month: 12 }, '2026-12-11', 'all');
  const settingsWithDriver: AppSettings = { ...DEFAULT_SETTINGS, driverName: 'Max Mustermann' };

  const csvNoNotes = buildReportCsv(
    fullReport,
    settingsWithDriver,
    {
      date: 'Datum',
      company: 'Anbieter',
      delivered: 'Zugestellt',
      returned: 'Retouren',
      processed: 'Gesamt',
      rate: 'Satz',
      earnings: 'Verdienst',
      notes: 'Notizen',
      summaryTitle: 'Berichtszeitraum',
      workDays: 'Arbeitstage',
      totalDelivered: 'Summe zugestellt',
      totalReturned: 'Summe Retouren',
      totalEarnings: 'Gesamtverdienst',
      avgEarnings: 'Ø Verdienst',
      avgParcels: 'Ø Pakete',
      personLabel: 'Fahrer',
      companyScopeLabel: 'Anbieterfilter',
      companyBreakdownTitle: 'Aufschlüsselung nach Anbieter',
      shareLabel: 'Anteil',
      companyAllLabel: 'Alle Anbieter',
    },
    {
      personName: 'Max Mustermann',
      documentTitle: 'Offizielle Abrechnung',
      includeSummary: true,
      includeCompanyBreakdown: true,
      includeDailyTable: true,
      includeNotes: false,
      includeSignature: true,
    }
  );
  assert.ok(csvNoNotes.startsWith('\uFEFF'));
  assert.ok(csvNoNotes.includes('Max Mustermann'));
  assert.ok(csvNoNotes.includes('Offizielle Abrechnung'));
  assert.ok(!csvNoNotes.includes('Route A'));

  const json = JSON.parse(
    buildReportJson(fullReport, settingsWithDriver, {
      personName: 'Max Mustermann',
      documentTitle: 'Offizielle Abrechnung',
      includeSummary: true,
      includeCompanyBreakdown: false,
      includeDailyTable: true,
      includeNotes: false,
    })
  );
  assert.equal(json.personName, 'Max Mustermann');
  assert.equal(json.summary.totalEarnings, 224);
  assert.equal(json.companyBreakdown, undefined);
  assert.equal(json.records[0].notes, undefined);

  const html = buildOfficialReportHtml(
    fullReport,
    settingsWithDriver,
    {
      brandName: 'PaketTracker',
      statementBadge: 'Offizielle Leistungsabrechnung',
      personLabel: 'Fahrer / Person',
      unspecifiedPerson: '—',
      issueDateLabel: 'Ausstellungsdatum',
      referenceLabel: 'Beleg-Nr.',
      periodLabel: 'Zeitraum',
      companyScopeLabel: 'Anbieter',
      companyAllLabel: 'Alle Anbieter',
      currencyLabel: 'Währung',
      workDays: 'Arbeitstage',
      delivered: 'Zugestellt',
      returned: 'Retouren',
      totalEarnings: 'Gesamtverdienst',
      avgEarnings: 'Ø Verdienst',
      avgParcels: 'Ø Pakete',
      bestIncomeDay: 'Bester Tag',
      bestProdDay: 'Max Pakete',
      companyBreakdownTitle: 'Anbieterübersicht',
      colDate: 'Datum',
      colCompany: 'Anbieter',
      colDelivered: 'Zugestellt',
      colReturned: 'Retouren',
      colProcessed: 'Gesamt',
      colRate: 'Satz',
      colEarnings: 'Verdienst',
      colNotes: 'Notizen',
      shareLabel: 'Anteil',
      signaturePersonLabel: 'Name / Unterschrift',
      signatureDateLabel: 'Datum',
      signatureNote: 'Lokal erstellt',
      emptyRowsText: 'Keine Daten',
    },
    {
      personName: 'Max Mustermann',
      documentTitle: 'Leistungsnachweis Dezember',
      includeSummary: true,
      includeCompanyBreakdown: true,
      includeDailyTable: true,
      includeNotes: true,
      includeSignature: true,
    },
    '2026-12-16'
  );
  assert.ok(html.includes('Max Mustermann'));
  assert.ok(html.includes('Leistungsnachweis Dezember'));
  assert.ok(html.includes('Route B'));
});

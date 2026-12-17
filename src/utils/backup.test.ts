import test from 'node:test';
import assert from 'node:assert/strict';
import { createBackupPayload, validateAndParseBackup } from './backup';
import { DEFAULT_SETTINGS, type WorkDayRecord } from '../types/tracker';

test('backup payload with custom companies, per-company rates, and driverName round-trips cleanly', () => {
  const records: WorkDayRecord[] = [
    {
      id: 'rec_1',
      date: '2026-12-13',
      company: 'Temu',
      delivered: 75,
      returned: 3,
      ratePerParcel: 1.35,
      notes: 'City route',
      createdAt: '2026-12-13T18:00:00.000Z',
      updatedAt: '2026-12-13T18:00:00.000Z',
    },
    {
      id: 'rec_2',
      date: '2026-12-13',
      company: 'DHL',
      delivered: 40,
      returned: 1,
      ratePerParcel: 1.75,
      notes: 'Evening batch',
      createdAt: '2026-12-13T19:00:00.000Z',
      updatedAt: '2026-12-13T19:00:00.000Z',
    },
  ];
  const payload = createBackupPayload(records, {
    ...DEFAULT_SETTINGS,
    language: 'de',
    driverName: 'Aymen B.',
    companies: [
      { name: 'Temu', defaultRate: 1.35 },
      { name: 'DHL', defaultRate: 1.75 },
    ],
    defaultCompany: 'DHL',
    defaultRate: 1.75,
    lastSavedRatesByCompany: { Temu: 1.35, DHL: 1.75 },
  });
  const raw = JSON.stringify(payload);
  const res = validateAndParseBackup(raw);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.records.length, 2);
    assert.equal(res.data.records[0].company, 'Temu');
    assert.equal(res.data.records[1].company, 'DHL');
    assert.equal(res.data.settings.driverName, 'Aymen B.');
    assert.equal(res.data.settings.defaultCompany, 'DHL');
    assert.equal(res.data.settings.companies.length, 2);
    assert.equal(res.data.settings.lastSavedRatesByCompany.DHL, 1.75);
  }
});

test('validator supports v1 backups without company field and rejects empty company or duplicate (date, company)', () => {
  const v1 = validateAndParseBackup(
    JSON.stringify({
      records: [{ date: '2026-12-10', delivered: 50, returned: 2, ratePerParcel: 1.2 }],
    })
  );
  assert.equal(v1.ok, true);
  if (v1.ok) {
    assert.equal(v1.data.records[0].company, 'Temu');
    assert.equal(v1.data.settings.companies.length, 2);
  }

  const badCompany = validateAndParseBackup(
    JSON.stringify({
      records: [{ date: '2026-12-13', company: '   ', delivered: 10, returned: 0, ratePerParcel: 1.2 }],
    })
  );
  assert.equal(badCompany.ok, false);

  const duplicateSameCompany = validateAndParseBackup(
    JSON.stringify({
      records: [
        { date: '2026-12-13', company: 'Hermes', delivered: 10, returned: 0, ratePerParcel: 1.2 },
        { date: '2026-12-13', company: 'Hermes', delivered: 20, returned: 1, ratePerParcel: 1.2 },
      ],
    })
  );
  assert.equal(duplicateSameCompany.ok, false);
  if (!duplicateSameCompany.ok) {
    assert.equal(duplicateSameCompany.errorCode, 'DUPLICATE_DATE');
  }
});

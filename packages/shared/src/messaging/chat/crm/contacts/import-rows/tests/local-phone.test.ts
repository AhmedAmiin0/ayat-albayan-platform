import { describe, expect, it } from 'vitest';
import type { CrmImportCountry } from '../../contracts';
import { localPhone } from '..';

const ok = (e164: string) => ({ ok: true, e164 });
const no = (reason: string) => ({ ok: false, reason });

describe('localPhone: written with a country code', () => {
  it.each([
    ['+966 50 000 0101', '+966500000101'],
    ['00966500000101', '+966500000101'],
    ['+20 100 000 0101', '+201000000101'],
    ['+974 5500 0101', '+97455000101'],
    ['‏+966-50-000-0101', '+966500000101'],
    ['(+966) 50.000.0101', '+966500000101'],
    ['+٩٦٦٥٠٠٠٠٠١٠١', '+966500000101'],
  ])('reads %j in any country', (raw, e164) => {
    for (const country of ['SA', 'QA'] as const) expect(localPhone(raw, country)).toEqual(ok(e164));
  });

  it.each(['+96650000', '+966400000101', '0096', '+abc', '+'])('refuses %j as invalid', (raw) => {
    expect(localPhone(raw, 'SA')).toEqual(no('invalid'));
  });
});

describe('localPhone: a local number takes the chosen country', () => {
  it.each<readonly [string, CrmImportCountry, string]>([
    ['0500000101', 'SA', '+966500000101'],
    ['٠٥٠٠٠٠٠١٠١', 'SA', '+966500000101'],
    ['050 000 0101', 'SA', '+966500000101'],
    ['01000000101', 'EG', '+201000000101'],
    ['0500000101', 'AE', '+971500000101'],
    ['55000101', 'QA', '+97455000101'],
    ['50000101', 'KW', '+96550000101'],
    ['90000101', 'OM', '+96890000101'],
  ])('reads %j in %s', (raw, country, e164) => {
    expect(localPhone(raw, country)).toEqual(ok(e164));
  });

  it.each<readonly [string, CrmImportCountry]>([
    ['05000', 'SA'],
    ['0400000101', 'SA'],
    ['01000000101', 'SA'],
    ['0500000101', 'EG'],
  ])('refuses %j in %s as invalid', (raw, country) => {
    expect(localPhone(raw, country)).toEqual(no('invalid'));
  });

  it('reads the bare forms the platform accepts anywhere (966…, 201…)', () => {
    expect(localPhone('966500000101', 'QA')).toEqual(ok('+966500000101'));
    expect(localPhone('201000000101', 'SA')).toEqual(ok('+201000000101'));
  });
});

describe('localPhone: never guessed', () => {
  it.each<readonly [string, CrmImportCountry]>([
    ['500000101', 'SA'],
    ['971500000101', 'SA'],
    ['0500000101', 'QA'],
    ['9745500010', 'QA'],
    ['055000101', 'KW'],
    ['123456789012345', 'OM'],
  ])('holds %j in %s back as ambiguous', (raw, country) => {
    expect(localPhone(raw, country)).toEqual(no('ambiguous'));
  });

  it.each([
    '9.66551E+11',
    '9,66551E+11',
    '9.66551e11',
    '9.66551E-11',
    '966500000101.0',
    '9.66',
    '966,500,000,101',
    '٩٫٦٦٥٥١E+١١',
    '966٬500٬000٬101',
  ])('holds the spreadsheet damage %j back', (raw) => {
    expect(localPhone(raw, 'SA')).toEqual(no('damaged'));
  });

  it.each(['', '   ', '\t'])('reads %j as empty', (raw) => {
    expect(localPhone(raw, 'SA')).toEqual(no('empty'));
  });

  it.each(['abc', '1234567', '--', 'phone 0500000101', '1234567890123456'])(
    'refuses %j as invalid',
    (raw) => {
      expect(localPhone(raw, 'SA')).toEqual(no('invalid'));
    },
  );
});

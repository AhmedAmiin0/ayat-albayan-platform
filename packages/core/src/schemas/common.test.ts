import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
  instant,
  localDate,
  optionalText,
  personName,
  phoneE164,
  requiredText,
  timeOfDay,
  timeZone,
} from './common';

describe('localDate', () => {
  it('accepts a calendar day', () => {
    expect(localDate.safeParse('2026-02-28').success).toBe(true);
  });

  it('rejects a day that does not exist or carries a time', () => {
    expect(localDate.safeParse('2026-02-30').success).toBe(false);
    expect(localDate.safeParse('2026-02-28T10:00:00Z').success).toBe(false);
  });
});

describe('instant', () => {
  it('accepts an ISO instant with an offset or Z', () => {
    expect(instant.safeParse('2026-11-22T10:30:00+03:00').success).toBe(true);
    expect(instant.safeParse('2026-11-22T07:30:00Z').success).toBe(true);
  });

  it('rejects a wall-clock time without an offset', () => {
    expect(instant.safeParse('2026-11-22T10:30:00').success).toBe(false);
  });
});

const messages = (schema: z.ZodType, value: unknown): string[] =>
  (schema.safeParse(value).error?.issues ?? []).map((i) => i.message);

describe('phoneE164 (R-STU-02)', () => {
  it('turns any typed phone into E.164', () => {
    expect(phoneE164.parse('050 123 4567')).toBe('+966501234567');
  });

  it('says why a phone is refused, once', () => {
    expect(messages(phoneE164, '@someone')).toEqual(['not_a_number']);
  });
});

describe('timeZone and timeOfDay (rule 6)', () => {
  it('takes a zone the engine knows', () => {
    expect(timeZone.parse('Africa/Cairo')).toBe('Africa/Cairo');
    expect(messages(timeZone, 'Mars/Base')).toEqual(['invalid_time_zone']);
  });

  it('takes 00:00 to 23:59, nothing before or after it', () => {
    const accepted = (value: string): boolean => timeOfDay.safeParse(value).success;
    expect(['00:00', '09:30', '19:45', '23:59'].map(accepted)).toEqual([true, true, true, true]);
    expect(['24:00', '9:30', '12:60', '12:5'].map(accepted)).toEqual([false, false, false, false]);
    expect(['112:00', '12:000', '12:00 PM'].map(accepted)).toEqual([false, false, false]);
    expect(messages(timeOfDay, '4pm')).toEqual(['invalid_time']);
  });
});

describe('texts', () => {
  it('a required text is trimmed and not blank', () => {
    expect(requiredText.parse(' a ')).toBe('a');
    expect(requiredText.safeParse('  ').success).toBe(false);
  });

  it('an optional one may be missing or null, not blank', () => {
    expect([undefined, null, ' a '].map((v) => optionalText.parse(v))).toEqual([
      undefined,
      null,
      'a',
    ]);
    expect(optionalText.safeParse('  ').success).toBe(false);
  });
});

describe('personName (docs/65 DATA-9)', () => {
  it('is trimmed and has at least two letters', () => {
    expect(personName.parse(' مي ')).toBe('مي');
    expect(messages(personName, 'م')).toEqual(['unreadable_name']);
  });

  it('a blank name gets one message, not two', () => {
    expect(messages(personName, '   ')).toHaveLength(1);
    expect(messages(personName, '   ')).not.toEqual(['unreadable_name']);
  });
});

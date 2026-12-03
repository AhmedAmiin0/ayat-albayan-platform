import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { configDef, seedEntryOf } from '@/common/configuration/config-store/store/config-defs';
import { assertConfirmed, parsedValue } from './config-entries.checks';

const KEY = 'activity_retention_days';

function defs() {
  const seed = seedEntryOf(KEY);
  const def = configDef(KEY);
  if (!seed || !def) throw new Error(`missing ${KEY}`);
  return { seed, def };
}

function statusOf(run: () => unknown): number {
  try {
    run();
  } catch (e) {
    return e instanceof HttpException ? e.getStatus() : -1;
  }
  return 0;
}

describe('parsedValue', () => {
  it('returns the value the setting schema accepts', () => {
    expect(parsedValue(defs().def, 90)).toBe(90);
  });

  it('answers 422 for a value outside the schema', () => {
    expect(statusOf(() => parsedValue(defs().def, 0))).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
  });
});

describe('assertConfirmed', () => {
  const confirm = (prev: unknown, confirmText: string | undefined) => () =>
    assertConfirmed({ seed: defs().seed, value: 30, prev, confirmText });

  it('passes when the period gets longer, with no text', () => {
    expect(statusOf(confirm(10, undefined))).toBe(0);
  });

  it('passes a shorter period when the typed days match', () => {
    expect(statusOf(confirm(180, ' 30 '))).toBe(0);
  });

  it('answers 428 for a shorter period without the typed days', () => {
    expect(statusOf(confirm(180, undefined))).toBe(HttpStatus.PRECONDITION_REQUIRED);
  });

  it('answers 428 for a shorter period with other typed days', () => {
    expect(statusOf(confirm(180, '31'))).toBe(HttpStatus.PRECONDITION_REQUIRED);
  });
});

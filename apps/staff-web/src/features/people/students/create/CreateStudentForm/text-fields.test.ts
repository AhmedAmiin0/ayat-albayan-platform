import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { TEXT_FIELDS } from './text-fields';

describe('create student text fields (R-STU-02)', () => {
  it('requires the student and guardian names', () => {
    expect(TEXT_FIELDS.name.check('  ')).toBe(t.common.required);
    expect(TEXT_FIELDS.guardianName.check('')).toBe(t.common.required);
    expect(TEXT_FIELDS.name.check('x')).toBeUndefined();
  });

  it('checks the guardian phone and types it left to right', () => {
    expect(TEXT_FIELDS.guardianPhone.check('12345')).toBe(
      t.common.phoneErrors.missing_country_code,
    );
    expect(TEXT_FIELDS.guardianPhone.check('0501234567')).toBeUndefined();
    expect(TEXT_FIELDS.guardianPhone).toMatchObject({ dir: 'ltr', type: 'tel' });
  });

  it('leaves the names as plain text fields', () => {
    expect(TEXT_FIELDS.name.type).toBeUndefined();
    expect(TEXT_FIELDS.guardianName.dir).toBeUndefined();
  });
});

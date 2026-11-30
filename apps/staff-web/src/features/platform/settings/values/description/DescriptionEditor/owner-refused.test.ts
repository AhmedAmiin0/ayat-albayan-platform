import { describe, expect, it } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { saveAlert } from './owner-refused';

const d = t.settingsValues.describe;

const refusal = (status: number, code: string) => new ApiError(status, { code });

describe('saveAlert', () => {
  it('no alert before a save fails', () => {
    expect(saveAlert(false, refusal(403, 'owner_permission'))).toBeUndefined();
  });

  it('the owner right refusal says the description is read-only here', () => {
    expect(saveAlert(true, refusal(403, 'owner_permission'))).toBe(d.readOnlyNote);
  });

  it('any other failure gets the generic error', () => {
    expect(saveAlert(true, refusal(403, 'forbidden'))).toBe(d.error);
    expect(saveAlert(true, new Error('offline'))).toBe(d.error);
  });
});

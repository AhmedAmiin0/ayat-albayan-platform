import { describe, expect, it } from 'vitest';
import { entityOf } from '@/common/telemetry/activity/activity.route';

const ref = (params: unknown) => entityOf('/lessons/:id', params).entityId;

describe('activity entity id from the route params', () => {
  it('keeps a non-empty string id of up to 64 characters', () => {
    expect(ref({ id: 'x'.repeat(64) })).toBe('x'.repeat(64));
    expect(ref({ id: 'l-1', other: 2 })).toBe('l-1');
  });

  it('drops an empty, non-string or missing id', () => {
    expect(ref({ id: '' })).toBeNull();
    expect(ref({ id: 7 })).toBeNull();
    expect(ref({})).toBeNull();
  });

  it('reads nothing from params that are not an object', () => {
    expect(ref(null)).toBeNull();
    expect(ref(undefined)).toBeNull();
    expect(ref('l-1')).toBeNull();
    expect(ref(['l-1'])).toBeNull();
  });
});

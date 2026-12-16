import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { META_APPS } from '@/features/messaging/numbers/meta-apps/testing/meta-apps.fixture';
import { pickerOptions } from './meta-app-picker.helpers';

const m = t.metaApps;

describe('pickerOptions', () => {
  it('«بدون» first with an empty value, then each app; a stopped one says so', () => {
    expect(pickerOptions(META_APPS)).toEqual([
      { value: '', label: m.picker.none },
      { value: META_APPS[0]?.id, label: 'Academy app' },
      { value: META_APPS[1]?.id, label: `Spare app · ${m.fields.disabled}` },
    ]);
  });

  it('only «بدون» while the apps load', () => {
    expect(pickerOptions(undefined)).toEqual([{ value: '', label: m.picker.none }]);
  });
});

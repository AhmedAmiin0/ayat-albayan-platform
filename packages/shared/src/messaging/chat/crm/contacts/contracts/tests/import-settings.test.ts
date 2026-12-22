import { describe, expect, it } from 'vitest';
import { crmImportSettingsSchema } from '..';

const TAG = 'a1000000-0000-4000-8000-000000000001';
const mapping = [{ kind: 'phone' }];

describe('crmImportSettingsSchema: the tag for everyone (docs/77-crm-contacts-review 2.15)', () => {
  it('takes no tag, a tag id or a trimmed tag name', () => {
    expect(crmImportSettingsSchema.parse({ mapping })).toMatchObject({
      tag_id: null,
      tag_name: null,
    });
    expect(crmImportSettingsSchema.parse({ mapping, tag_id: TAG }).tag_id).toBe(TAG);
    expect(crmImportSettingsSchema.parse({ mapping, tag_name: ' مهتم ' }).tag_name).toBe('مهتم');
  });

  it('refuses a tag id and a tag name together', () => {
    expect(crmImportSettingsSchema.safeParse({ mapping, tag_id: TAG, tag_name: 'x' }).success).toBe(
      false,
    );
  });

  it.each(['', '  ', 't'.repeat(61)])('refuses the tag name %j', (tag_name) => {
    expect(crmImportSettingsSchema.safeParse({ mapping, tag_name }).success).toBe(false);
  });
});

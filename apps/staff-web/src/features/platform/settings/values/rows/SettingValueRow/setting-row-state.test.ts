import { describe, expect, it } from 'vitest';
import { settingRowState } from './setting-row-state';

const base = {
  settingKey: 'upload_max_mb',
  group: 'uploads',
  state: 'idle',
  canWrite: true,
} as const;

describe('settingRowState', () => {
  it('an editable key in its own group with settings.write is editable and not busy', () => {
    expect(settingRowState(base)).toEqual({
      owned: null,
      moved: false,
      editable: true,
      busy: undefined,
    });
  });

  it('a module-owned group shows text and names its group', () => {
    const row = settingRowState({ ...base, settingKey: 'messaging_enabled', group: 'sending' });
    expect(row).toMatchObject({ owned: 'sending', editable: false });
  });

  it('a key the API moved to a module page stops being editable', () => {
    expect(settingRowState({ ...base, state: 'moved' })).toMatchObject({
      moved: true,
      editable: false,
    });
  });

  it('without settings.write no key is editable', () => {
    expect(settingRowState({ ...base, canWrite: false }).editable).toBe(false);
  });

  it('a saving row is busy', () => {
    expect(settingRowState({ ...base, state: 'saving' }).busy).toBe(true);
  });
});

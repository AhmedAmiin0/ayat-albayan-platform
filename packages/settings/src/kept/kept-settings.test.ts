import { describe, expect, it } from 'vitest';
import { SETTINGS_LAYOUT, SETTINGS_SECTIONS } from '../layout';
import { SETTING_KEYS, settingDef } from '../registry';

// The definitions, their order and their place on the settings page. The file changes only with a
// PR that adds, removes or redefines a setting.
describe('the settings registry (R-GND-01)', () => {
  it('keeps every key, its definition and the sections of the page', async () => {
    const settings = SETTING_KEYS.map((key) => ({ key, def: settingDef(key) }));
    const kept = { sections: SETTINGS_SECTIONS, layout: SETTINGS_LAYOUT, settings };
    await expect(`${JSON.stringify(kept, null, 1)}\n`).toMatchFileSnapshot(
      './__snapshots__/settings.json',
    );
  });
});

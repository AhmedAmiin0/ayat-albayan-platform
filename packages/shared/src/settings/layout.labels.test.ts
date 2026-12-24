import { SETTINGS_SECTIONS } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import ar from '../../i18n/ar.json' with { type: 'json' };
import en from '../../i18n/en.json' with { type: 'json' };

const at = (dict: unknown, path: string): unknown =>
  path
    .split('.')
    .reduce<unknown>(
      (node, k) =>
        node && typeof node === 'object' ? (node as Record<string, unknown>)[k] : undefined,
      dict,
    );

describe('settings page labels', () => {
  it('every section has a title in ar.json and en.json', () => {
    const missing = SETTINGS_SECTIONS.map((id) => `settings.sections.${id}`).filter(
      (p) => typeof at(ar, p) !== 'string' || typeof at(en, p) !== 'string',
    );
    expect(missing).toEqual([]);
  });
});

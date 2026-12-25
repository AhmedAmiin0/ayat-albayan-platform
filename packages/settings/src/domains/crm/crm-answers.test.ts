import { describe, expect, it } from 'vitest';
import { OWNED_SETTING_KEYS } from '../../ownership';
import { SETTING_DEFAULTS, SETTINGS_REGISTRY } from '../../registry';
import { CRM_ANSWER_SETTING_KEYS } from './index';

describe('the answers settings (docs/77 §8)', () => {
  it('start switched off: drafts off, no families, three per chat, outside hours', () => {
    expect(CRM_ANSWER_SETTING_KEYS.map((k) => [k, SETTING_DEFAULTS[k]])).toEqual([
      ['crm_answers_mode', 'off'],
      ['crm_answers_max_per_chat', 3],
      ['crm_answers_when', 'outside_hours'],
      ['crm_answers_families', false],
      ['crm_answers_provider', 'claude'],
      ['crm_answers_tone', ''],
      ['crm_answers_model', ''],
    ]);
  });

  it.each(CRM_ANSWER_SETTING_KEYS)('%s is written only by the answers route, never public', (k) => {
    expect(SETTINGS_REGISTRY[k]).toMatchObject({
      ownedBy: 'crm_answers',
      patch: false,
      form: false,
    });
    expect(SETTINGS_REGISTRY[k]).not.toHaveProperty('public', true);
    expect(OWNED_SETTING_KEYS[k]).toBe('crm_answers');
  });

  it('caps the tone text at 1,000 characters', () => {
    expect(SETTINGS_REGISTRY.crm_answers_tone).toMatchObject({ maxLength: 1000 });
  });
});

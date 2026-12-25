import { describe, expect, it } from 'vitest';
import { OWNED_SETTING_KEYS } from '../../ownership';
import { SETTING_DEFAULTS, SETTINGS_REGISTRY } from '../../registry';
import { CRM_SECTION_KEY, CRM_SECTIONS, CRM_SETTING_KEYS, crmSectionOn } from './index';

const ALL_OFF = SETTING_DEFAULTS;

describe('the crm section switches (docs/77 §5)', () => {
  it('are exactly the ten keys of the plan, in board order', () => {
    expect(CRM_SETTING_KEYS).toEqual([
      'crm_inbox_enabled',
      'crm_contacts_enabled',
      'crm_pipeline_enabled',
      'crm_broadcasts_enabled',
      'crm_automations_enabled',
      'crm_ai_enabled',
      'crm_dashboard_enabled',
      'crm_instagram_enabled',
      'crm_messenger_enabled',
      'crm_api_enabled',
    ]);
  });

  it.each(CRM_SETTING_KEYS)(
    '%s is a bool, off by default, owned by the crm sections route',
    (key) => {
      expect(SETTINGS_REGISTRY[key]).toMatchObject({
        type: 'bool',
        default: false,
        module: 'crm',
        ownedBy: 'crm_sections',
        form: false,
        patch: false,
        public: true,
      });
      expect(SETTING_DEFAULTS[key]).toBe(false);
      expect(OWNED_SETTING_KEYS[key]).toBe('crm_sections');
    },
  );

  it('maps each section to its own key', () => {
    expect(CRM_SECTIONS.map((s) => CRM_SECTION_KEY[s])).toEqual(CRM_SETTING_KEYS);
  });
});

describe('crmSectionOn: the one question later phases ask', () => {
  it.each(CRM_SECTIONS)('%s is off by default', (section) => {
    expect(crmSectionOn(ALL_OFF, section)).toBe(false);
  });

  it('reads only its own switch', () => {
    const values = { ...ALL_OFF, crm_pipeline_enabled: true };
    expect(crmSectionOn(values, 'pipeline')).toBe(true);
    expect(CRM_SECTIONS.filter((s) => crmSectionOn(values, s))).toEqual(['pipeline']);
  });
});

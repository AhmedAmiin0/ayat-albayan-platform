import { CRM_SECTIONS, SETTING_DEFAULTS } from '@ab/settings';
import { describe, expect, it } from 'vitest';
import { crmSectionLocked, crmSectionsOn, crmSectionsView } from '../crm-sections';

describe('crmSectionLocked (docs/77 §5, §7)', () => {
  it('locks Instagram and Messenger until an enabled account of that channel exists', () => {
    expect(crmSectionLocked('instagram', [])).toBe(true);
    expect(crmSectionLocked('messenger', ['instagram'])).toBe(true);
    expect(crmSectionLocked('instagram', ['instagram'])).toBe(false);
    expect(crmSectionLocked('messenger', ['whatsapp', 'messenger'])).toBe(false);
  });

  it('never locks a section that needs no channel account', () => {
    const others = CRM_SECTIONS.filter((s) => s !== 'instagram' && s !== 'messenger');
    for (const s of others) expect(crmSectionLocked(s, [])).toBe(false);
  });
});

describe('crmSectionsView', () => {
  it('every section, in page order, off, with both channels locked by default', () => {
    const view = crmSectionsView(SETTING_DEFAULTS, ['whatsapp']);
    expect(view.sections.map((s) => s.section)).toEqual([...CRM_SECTIONS]);
    expect(view.sections.every((s) => !s.on)).toBe(true);
    expect(view.sections.filter((s) => s.locked).map((s) => s.section)).toEqual([
      'instagram',
      'messenger',
    ]);
  });

  it('a stored switch shows on; a locked channel that was on still shows on, and locked', () => {
    const values = { ...SETTING_DEFAULTS, crm_ai_enabled: true, crm_instagram_enabled: true };
    const view = crmSectionsView(values, []);
    expect(view.sections.find((s) => s.section === 'ai')).toEqual({
      section: 'ai',
      on: true,
      locked: false,
    });
    expect(view.sections.find((s) => s.section === 'instagram')).toEqual({
      section: 'instagram',
      on: true,
      locked: true,
    });
  });
});

describe('crmSectionsOn', () => {
  it('counts the sections that are on, out of all of them', () => {
    const view = crmSectionsView({ ...SETTING_DEFAULTS, crm_inbox_enabled: true }, []);
    expect(crmSectionsOn(view)).toEqual({ on: 1, total: 10 });
    expect(crmSectionsOn(crmSectionsView(SETTING_DEFAULTS, []))).toEqual({ on: 0, total: 10 });
  });
});

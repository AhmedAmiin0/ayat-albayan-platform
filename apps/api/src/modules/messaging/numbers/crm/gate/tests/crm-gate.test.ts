import { CRM_SECTION_OFF } from '@ab/shared';
import { CRM_SECTIONS, type CrmSection } from '@ab/settings';
import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { readerOf } from '@/common/settings/settings.fakes';
import { CrmSectionGate } from '@/modules/messaging/numbers/crm/gate/crm-gate';
import { CrmSettings } from '@/modules/messaging/numbers/crm/gate/crm.settings';

const gate = (over: object = {}) => new CrmSectionGate(readerOf(CrmSettings, over));

const refusal = async (p: Promise<unknown>) => {
  const e = await p.catch((x: unknown) => x);
  return e instanceof HttpException
    ? [e.getStatus(), (e.getResponse() as { code?: string }).code]
    : e;
};

describe('CrmSectionGate (docs/77 §5): off = the new routes do not exist', () => {
  it.each(CRM_SECTIONS)('%s: off by default, 404 crm_section_off', async (section: CrmSection) => {
    expect(await gate().on(section)).toBe(false);
    expect(await refusal(gate().assertOn(section))).toEqual([404, CRM_SECTION_OFF]);
  });

  it('passes a section whose own switch is on, and only that one', async () => {
    const g = gate({ crm_contacts_enabled: true });
    await expect(g.assertOn('contacts')).resolves.toBeUndefined();
    expect(await refusal(g.assertOn('pipeline'))).toEqual([404, CRM_SECTION_OFF]);
  });
});

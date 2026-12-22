import { describe, expect, it } from 'vitest';
import { t, type Clock } from '@ab/web-kit';
import { contactView } from '@/features/messaging/contacts/contact/ContactPage/ContactView/contact-view.helpers';
import { aDetail } from '@/features/messaging/contacts/testing/contacts-fixture';

const C = t.crm.contacts.web.contact;
const clock: Clock = { cycle: '24', locale: 'ar' };

describe('the contact page head', () => {
  it('shows the type and the stage', () => {
    const view = contactView(aDetail({ type: 'lead', stage: 'lead:new' }), {
      base: 'admin',
      clock,
    });
    expect(view.facts).toEqual([
      C.type.replace('{type}', t.crm.contacts.common.type.lead),
      C.stage.replace('{stage}', t.enums.leadStatus.new),
    ]);
  });

  it('a contact with no stage shows its type alone; no owner reads «بلا مسؤول»', () => {
    const view = contactView(aDetail({ type: 'contact', stage: null, owner: null }), {
      base: 'admin',
      clock,
    });
    expect(view.facts).toEqual([C.type.replace('{type}', t.crm.contacts.common.type.contact)]);
    expect(view.channels.owner).toBe(t.crm.contacts.common.noOwner);
  });
});

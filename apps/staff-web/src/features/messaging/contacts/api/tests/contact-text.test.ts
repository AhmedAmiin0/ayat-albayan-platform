import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import {
  contactLine,
  contactName,
  maskPhone,
  stageLabel,
  STAGE_OPTIONS,
  toneStyle,
} from '@/features/messaging/contacts/api';
import { aRow } from '@/features/messaging/contacts/testing/contacts-fixture';

describe('contact words', () => {
  it('masks a number to its calling code and last four digits', () => {
    expect(maskPhone('+966500000101')).toBe('+966 ••• 0101');
    expect(maskPhone('+201000000101')).toBe('+20 ••• 0101');
  });

  it('labels each stage with today’s lead and student words; none for no stage', () => {
    expect(stageLabel('lead:trial_booked')).toBe(t.enums.leadStatus.trial_booked);
    expect(stageLabel('student:active')).toBe(t.enums.studentStatus.active);
    expect(stageLabel(null)).toBe('');
    expect(STAGE_OPTIONS).toHaveLength(16);
  });

  it('a row’s line: the masked number, else the handle, else «بلا رقم بعد», with the code', () => {
    expect(contactLine(aRow(1, { student_code: 'AB-0007' }))).toBe('+966 ••• 0101 · AB-0007');
    const handle = aRow(2, { phones: [], handles: [{ channel: 'instagram', handle: 'salma.q' }] });
    expect(contactLine(handle)).toBe('@salma.q');
    expect(contactLine(aRow(3, { phones: [] }))).toBe(t.crm.contacts.web.list.noNumber);
  });

  it('no name reads «بلا اسم»; a tag colour is one of the six avatar tones', () => {
    expect(contactName({ name: null })).toBe(t.crm.contacts.common.unnamed);
    expect(toneStyle(0)).toEqual({ backgroundColor: 'var(--avatar-1)' });
    expect(toneStyle(5)).toEqual({ backgroundColor: 'var(--avatar-6)' });
  });
});

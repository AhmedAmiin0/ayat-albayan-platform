import { t, ltr } from '@ab/mobile-kit';
import { chatName, contactName, forwardNotice, selectedLine } from './forward-text';

const names: Record<string, string> = { '+966500000001': 'أم يوسف', '+966500000002': 'أبو سالم' };
const nameOf = (phone: string) => names[phone] ?? phone;

describe('forwardNotice', () => {
  it('all sent: one line, nothing to keep on screen', () => {
    const n = forwardNotice([{ phone: '+966500000001', sent: true, message_id: 'c1' }], nameOf);
    expect(n).toEqual({ text: t.inbox.forward.result.replace('{sent}', '1').replace('{skipped}', '0') });
  });

  it('each skipped chat is named with its reason, in request order', () => {
    const n = forwardNotice(
      [
        { phone: '+966500000002', sent: false, reason: 'not_your_thread' },
        { phone: '+966500000001', sent: true, message_id: 'c1' },
        { phone: '+966500000001', sent: false, reason: 'send_failed' },
      ],
      nameOf,
    );
    expect(n.text).toBe(t.inbox.forward.result.replace('{sent}', '1').replace('{skipped}', '2'));
    expect(n.details).toEqual([
      `أبو سالم: ${t.inbox.forward.skip.not_your_thread}`,
      `أم يوسف: ${t.inbox.forward.skip.send_failed}`,
    ]);
  });
});

const row = { guardian_id: null, teacher_id: null, lead_id: null };
const REF = `t_${'z'.repeat(43)}`;

describe('chatName / contactName / selectedLine', () => {
  it('a chat is its name, else its isolated number', () => {
    const named = { ...row, display_name: 'أم يوسف', phone_e164: '+966500000001' };
    expect(chatName(named, false)).toBe('أم يوسف');
    expect(chatName({ ...named, display_name: null }, false)).toBe(ltr('+966 50 000 0001'));
  });
  it('a teacher never sees the masked name as a title: the kind label instead', () => {
    const guardian = { ...row, guardian_id: 'g1', display_name: '•••', phone_e164: REF };
    expect(chatName(guardian, true)).toBe(t.inbox.kind.guardian);
  });
  it('a teacher: the name, else who it is, never the key (docs/71 §2)', () => {
    const guardian = { ...row, guardian_id: 'g1', display_name: null, phone_e164: REF };
    expect(chatName(guardian, true)).toBe(t.inbox.kind.guardian);
    expect(chatName({ ...guardian, display_name: 'أم يوسف' }, true)).toBe('أم يوسف');
    expect(chatName({ ...row, display_name: null, phone_e164: REF }, true)).not.toContain('z');
  });
  it('a chat not loaded yet: staff see the number, a teacher a label', () => {
    expect(contactName(null, '+966500000001', false)).toBe(ltr('+966 50 000 0001'));
    expect(contactName(null, REF, true)).toBe(t.inbox.unknownNumber);
  });
  it('the counter', () => {
    expect(selectedLine(2, 5)).toBe(
      t.inbox.forward.selected.replace('{count}', '2').replace('{max}', '5'),
    );
  });
});

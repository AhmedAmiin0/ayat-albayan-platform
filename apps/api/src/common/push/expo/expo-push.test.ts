import { PUSH_KINDS } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { expoMessages, pushText, readTickets } from './expo-push';

describe('pushText (ar.json notifications)', () => {
  it('fills the slots of each kind', () => {
    expect(pushText('new_message', { name: 'أم سهيلة', text: 'تمام' })).toEqual({
      title: 'رسالة جديدة من أم سهيلة',
      body: 'تمام',
    });
    expect(pushText('payment_due', { student: 'سهيلة', left: 'بقيت حلقتان' }).body).toBe('باقة سهيلة: بقيت حلقتان');
  });

  it('every kind has text; a missing slot stays visible', () => {
    for (const kind of PUSH_KINDS) expect(pushText(kind, {}).title).toBeTruthy();
    expect(pushText('new_message', {}).title).toContain('{name}');
  });
});

describe('expoMessages / readTickets (R-MOB-01)', () => {
  const tokens = ['ExponentPushToken[a]', 'ExponentPushToken[b]'];

  it('a message push: one per device, the same banner, plus the background wake-up (docs/43 §5)', () => {
    const msgs = expoMessages({ tokens, text: { title: 't', body: 'b' }, data: { kind: 'new_lead', phone: '+966500000001' } });
    expect(msgs).toEqual(
      tokens.map((to) => ({
        to,
        title: 't',
        body: 'b',
        data: { kind: 'new_lead', phone: '+966500000001' },
        sound: 'default',
        channelId: 'default',
        priority: 'high',
        _contentAvailable: true,
      })),
    );
    const [message] = expoMessages({ tokens, text: { title: 't', body: 'b' }, data: { kind: 'new_message', phone: '+1' } });
    expect([message?.priority, message?._contentAvailable]).toEqual(['high', true]);
  });

  it('any other kind (or none): the banner only, no wake-up fields, data untouched', () => {
    const cases: Record<string, string>[] = [{ kind: 'payment_due', student: 's' }, {}];
    for (const data of cases) {
      const [message] = expoMessages({ tokens: ['ExponentPushToken[a]'], text: { title: 't', body: 'b' }, data });
      expect(message).toEqual({ to: 'ExponentPushToken[a]', title: 't', body: 'b', data, sound: 'default', channelId: 'default' });
    }
  });

  it('collects ticket ids and the tokens Expo says are gone', () => {
    const outcome = readTickets(tokens, [
      { status: 'ok', id: 't-1' },
      { status: 'error', message: 'gone', details: { error: 'DeviceNotRegistered' } },
    ]);
    expect(outcome).toEqual({
      ticketIds: ['t-1'],
      ticketTokens: { 't-1': 'ExponentPushToken[a]' },
      deadTokens: ['ExponentPushToken[b]'],
      error: null,
    });
  });

  it('maps each ok ticket to the token its message went to, past an error ticket', () => {
    const three = [...tokens, 'ExponentPushToken[c]'];
    const outcome = readTickets(three, [
      { status: 'error', message: 'too big', details: { error: 'MessageTooBig' } },
      { status: 'ok', id: 't-2' },
      { status: 'ok', id: 't-3' },
    ]);
    expect(outcome.ticketIds).toEqual(['t-2', 't-3']);
    expect(outcome.ticketTokens).toEqual({
      't-2': 'ExponentPushToken[b]',
      't-3': 'ExponentPushToken[c]',
    });
  });

  it('reports the first error when no device took it', () => {
    const outcome = readTickets(tokens, [
      { status: 'error', message: 'rate limited', details: { error: 'MessageRateExceeded' } },
      { status: 'error', message: 'too big' },
    ]);
    expect(outcome).toEqual({ ticketIds: [], ticketTokens: {}, deadTokens: [], error: 'rate limited' });
  });
});

import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { replyFromText } from './reply-from';

const NOTE = t.inbox.line.replyFrom.replace('{line}', t.enums.waLine.notifications);

describe('replyFromText (docs/12 §13.10)', () => {
  it('names the notifications line inside an open window', () => {
    const out = replyFromText(thread({ session_open: true, reply_line: 'notifications' }));
    expect(out).toBe(NOTE);
    expect(out).not.toContain('{line}');
  });

  it('says nothing for the chat line, the usual one', () => {
    expect(replyFromText(thread({ session_open: true, reply_line: 'chat' }))).toBeNull();
  });

  it('follows reply_line, not the newest inbound line', () => {
    const at = { session_open: true, last_inbound_line: 'notifications' } as const;
    expect(replyFromText(thread({ ...at, reply_line: 'chat' }))).toBeNull();
    expect(replyFromText(thread({ ...at, reply_line: null }))).toBeNull();
  });

  it('null for a closed window', () => {
    const closed = thread({ session_open: false, reply_line: 'notifications' });
    expect(replyFromText(closed)).toBeNull();
  });

  it('null when the line is unknown (null or absent)', () => {
    expect(replyFromText(thread({ session_open: true, reply_line: null }))).toBeNull();
    expect(replyFromText(thread({ session_open: true }))).toBeNull();
  });
});

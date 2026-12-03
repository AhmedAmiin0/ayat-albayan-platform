import { describe, expect, it } from 'vitest';
import { t, type Clock } from '@ab/web-kit';
import { thread } from '@/features/messaging/inbox/testing/inbox-fixture';
import { noticeLines } from '@/features/messaging/inbox/composer/components/ComposerPhone/notice-lines';

const clock: Clock = { cycle: '24', locale: 'ar' };

describe('noticeLines', () => {
  it('lists the gate note, then the reply line, then the open window', () => {
    const open = thread({ reply_line: 'chat' });
    const lines = noticeLines({ thread: open, gateNote: 'gate', mode: 'text', clock });
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('gate');
    expect(lines[1]).toBe(t.inbox.line.replyFrom.replace('{line}', t.enums.waLine.chat));
  });

  it('drops the reply line in template mode', () => {
    const open = thread({ reply_line: 'chat' });
    const lines = noticeLines({ thread: open, gateNote: null, mode: 'template', clock });
    expect(lines).toHaveLength(1);
  });

  it('has no window note on a closed chat', () => {
    const closed = thread({ session_open: false });
    expect(noticeLines({ thread: closed, gateNote: null, mode: 'text', clock })).toEqual([]);
  });
});

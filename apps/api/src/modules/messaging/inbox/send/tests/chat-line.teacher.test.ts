import { afterEach, describe, expect, it, vi } from 'vitest';
import { setNumbersOverlay } from '@/common/configuration/integrations/numbers-overlay';
import { PHONE } from '@/modules/messaging/inbox/inbox.fakes';
import type { ThreadWindow } from '@/modules/messaging/inbox/send/send-number';
import type { ChatNumber } from '@/modules/messaging/inbox/send/send-line.types';
import { chatLine } from '@/modules/messaging/inbox/send/text-line';
import type { TeacherScope } from '@/modules/messaging/inbox/teacher-threads/teacher-scope';
import { chatOn, closed, moduleMode, NOW, notifOpen } from './teacher-line.fakes';

// docs/71 Part 2: a teacher's chat send: the chosen number first, else the usual pick, held.
const windows = async (): Promise<ThreadWindow[]> => [];
const NOTIF: ChatNumber = { id: 'num-notif', purpose: 'notifications' };
const scope = (pin: ChatNumber | null): TeacherScope => ({
  teacherId: 'tch-1',
  teacherName: 'أبرار',
  phones: new Set([PHONE]),
  ownPhone: null,
  chatNumber: async () => pin,
});

afterEach(() => {
  setNumbersOverlay(null);
  vi.unstubAllEnvs();
});

describe('chatLine for a teacher', () => {
  it('no chosen number: the usual pick, held after the window (never 409)', async () => {
    chatOn('kapso');
    expect(await chatLine(closed, { now: NOW, windows, teacher: scope(null) })).toEqual({
      line: 'chat',
      error_code: 'awaiting_reply',
    });
  });

  it('a chosen number: its line', async () => {
    chatOn('kapso');
    const line = await chatLine(notifOpen, { now: NOW, windows, teacher: scope(NOTIF) });
    expect(line).toEqual({ line: 'notifications' });
  });

  it('a chosen number that cannot send: the usual pick', async () => {
    moduleMode();
    const teacher = scope({ id: 'num-off', purpose: 'chat' });
    expect(await chatLine(closed, { now: NOW, windows, teacher })).toEqual({
      line: 'chat',
      number_id: 'num-chat',
      error_code: 'awaiting_reply',
    });
  });

  it('a non-default chosen number after its window: the usual pick sends', async () => {
    moduleMode();
    const open = [{ numberId: 'num-chat', line: 'chat' as const, lastInboundAt: NOW.toISOString() }];
    const teacher = scope({ id: 'num-chat-2', purpose: 'chat' });
    const line = await chatLine(closed, { now: NOW, windows: async () => open, teacher });
    expect(line).toEqual({ line: 'chat', number_id: 'num-chat' });
  });

  it('staff (no teacher): unchanged', async () => {
    chatOn('kapso');
    expect(await chatLine(closed, { now: NOW, windows })).toEqual({
      line: 'chat',
      error_code: 'awaiting_reply',
    });
  });
});

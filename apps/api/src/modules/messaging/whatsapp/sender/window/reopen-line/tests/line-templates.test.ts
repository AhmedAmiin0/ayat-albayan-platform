import { describe, expect, it, vi } from 'vitest';
import type { WhatsappLines } from '@/modules/messaging/whatsapp/whatsapp.types';
import { LineTemplates } from '@/modules/messaging/whatsapp/sender/window/reopen-line/line-templates';

const listed = (name: string, status = 'APPROVED', language = 'ar') => ({
  id: `m-${name}`,
  name,
  language,
  status,
  category: 'MARKETING',
  quality: null,
  components: [],
  rejectedReason: null,
});
const WELCOME = { key: 'welcome_greeting', meta_name: 'welcome_greeting', language: 'ar' };

function lineFake(list: unknown[] | Error, configured = true) {
  const getTemplates = vi.fn(async () => {
    if (list instanceof Error) throw list;
    return list;
  });
  const client = { configured: () => configured, getTemplates };
  const lines = { notifications: client, chat: client } as unknown as WhatsappLines;
  return { lines, getTemplates };
}

describe('LineTemplates.approved: the number holds the template approved under its sent name', () => {
  it('listed APPROVED with the same name and language: true', async () => {
    const f = lineFake([listed('welcome_greeting')]);
    await expect(new LineTemplates(f.lines).approved('notifications', WELCOME)).resolves.toBe(true);
  });

  it('pending, another language or absent: false', async () => {
    const t = (list: unknown[]) => new LineTemplates(lineFake(list).lines);
    await expect(
      t([listed('welcome_greeting', 'PENDING')]).approved('notifications', WELCOME),
    ).resolves.toBe(false);
    await expect(
      t([listed('welcome_greeting', 'APPROVED', 'en')]).approved('notifications', WELCOME),
    ).resolves.toBe(false);
    await expect(t([listed('other')]).approved('notifications', WELCOME)).resolves.toBe(false);
  });

  it('reads it under the name the drivers send (crm_name, crm_language)', async () => {
    const f = lineFake([listed('hello_v2', 'APPROVED', 'ar_EG')]);
    const named = { ...WELCOME, crm_name: 'hello_v2', crm_language: 'ar_EG' };
    await expect(new LineTemplates(f.lines).approved('notifications', named)).resolves.toBe(true);
  });

  it('asks for the stored list: a re-sync from Meta is slower than a send may wait', async () => {
    const f = lineFake([]);
    await new LineTemplates(f.lines).approved('notifications', WELCOME);
    expect(f.getTemplates).toHaveBeenCalledWith('stored');
  });

  it('the line is off: false, no read', async () => {
    const f = lineFake([listed('welcome_greeting')], false);
    await expect(new LineTemplates(f.lines).approved('notifications', WELCOME)).resolves.toBe(
      false,
    );
    expect(f.getTemplates).not.toHaveBeenCalled();
  });

  it('an unreadable list (driver error, no template list): false, never throws', async () => {
    const f = lineFake(new Error('crm down'));
    await expect(new LineTemplates(f.lines).approved('notifications', WELCOME)).resolves.toBe(
      false,
    );
  });

  it('one list read per line per copy period, shared by every caller', async () => {
    const f = lineFake([listed('welcome_greeting')]);
    const t = new LineTemplates(f.lines);
    await Promise.all([t.approved('notifications', WELCOME), t.approved('notifications', WELCOME)]);
    await t.approved('notifications', WELCOME);
    expect(f.getTemplates).toHaveBeenCalledTimes(1);
  });

  it('a failed read is not kept: the next ask reads again', async () => {
    const f = lineFake(new Error('blip'));
    const t = new LineTemplates(f.lines);
    await t.approved('notifications', WELCOME);
    f.getTemplates.mockResolvedValueOnce([listed('welcome_greeting')] as never);
    await expect(t.approved('notifications', WELCOME)).resolves.toBe(true);
  });
});

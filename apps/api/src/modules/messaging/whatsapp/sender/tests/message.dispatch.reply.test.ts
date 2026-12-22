import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StorageService } from '@/common/storage/storage.service';
import { crmMediaBody } from '@/modules/messaging/whatsapp/drivers/crm/crm-body';
import { CrmWhatsappClient } from '@/modules/messaging/whatsapp/drivers/crm/crm.client';
import { CRM_ENV, CRM_SENT } from '@/modules/messaging/whatsapp/drivers/crm/crm.fakes';
import { MessageDispatch } from '@/modules/messaging/whatsapp/sender/message.dispatch';
import { lineOf } from '@/modules/messaging/whatsapp/sender/send-line';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { scriptedFetch } from '@/modules/messaging/whatsapp/whatsapp.fakes';
import { mediaMessage } from '@/modules/messaging/whatsapp/messages/wa-components';
import type { WhatsappLines } from '@/modules/messaging/whatsapp/whatsapp.types';

// The quoted wamid rides texts and files; crm sends voice notes and videos as documents.

const client = { sendTemplate: vi.fn(), sendText: vi.fn(), sendDocument: vi.fn() };
const lines = { notifications: client, chat: client } as unknown as WhatsappLines;
const storage = { signedDownload: vi.fn() };
const dispatch = () => new MessageDispatch(lines, storage as unknown as StorageService);
const row = (over: Parameters<typeof dueMessage>[0]) =>
  dueMessage({ template_key: null, template_params: null, lesson_id: null, line: 'chat', ...over });

describe('MessageDispatch — replies and forwarded files', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    storage.signedDownload.mockResolvedValue({ url: 'https://storage.local/s', expires_at: 'x' });
  });

  it('a reply text passes the quoted wamid', async () => {
    await dispatch().send(row({ body: 'نعم', reply_to_wa_id: 'wamid.Q' }), null, 'chat');
    expect(client.sendText).toHaveBeenCalledWith({ to: '+966551234567', text: 'نعم', replyTo: 'wamid.Q' });
  });

  it('a reply file passes it too; a voice note goes as audio, a video as video', async () => {
    await dispatch().send(row({ body: null, media_path: 'out/u/r/fwd-1.ogg', media_mime: 'audio/ogg', reply_to_wa_id: 'wamid.Q' }), null, 'chat');
    expect(client.sendDocument).toHaveBeenCalledWith(expect.objectContaining({ kind: 'audio', replyTo: 'wamid.Q' }));
    await dispatch().send(row({ body: 'شاهد', media_path: 'out/u/r/fwd-2.mp4', media_mime: 'video/mp4' }), null, 'chat');
    expect(client.sendDocument).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'video', caption: 'شاهد' }));
  });
});

describe('MessageDispatch — a staff reply stamped notifications, beside a chat line', () => {
  it('goes through the CRM, text and file, and never through the chat number', async () => {
    vi.resetAllMocks();
    storage.signedDownload.mockResolvedValue({ url: 'https://storage.local/s', expires_at: 'x' });
    const crm = scriptedFetch(CRM_SENT, CRM_SENT);
    const notifications = new CrmWhatsappClient(CRM_ENV, { fetch: crm.fetch, timeoutMs: 1_000 });
    const chat = client as unknown as WhatsappLines['chat'];
    const two = new MessageDispatch({ notifications, chat }, storage as unknown as StorageService);
    const file = { body: 'الإيصال', media_path: 'out/u/r/a.pdf', media_mime: 'application/pdf' };
    for (const over of [{ body: 'نعم' }, file]) {
      const reply = row({ ...over, created_by: 'u1', line: 'notifications' });
      const sent = await two.send(reply, null, lineOf(reply, null, true));
      expect(sent).toEqual({ waMessageId: 'wamid.crm-1' });
    }
    expect(crm.requests.map((r) => r.body)).toMatchObject([
      { type: 'text', text: 'نعم' },
      { type: 'document', media_url: 'https://storage.local/s', text: 'الإيصال' },
    ]);
    expect(client.sendText).not.toHaveBeenCalled();
    expect(client.sendDocument).not.toHaveBeenCalled();
  });
});

describe('media bodies', () => {
  const base = { to: '+966551234567', url: 'https://storage.local/s' };

  it('Meta: context on a reply, no caption on an audio', () => {
    expect(mediaMessage({ ...base, kind: 'audio', caption: 'x', replyTo: 'wamid.Q' })).toEqual({
      messaging_product: 'whatsapp', recipient_type: 'individual', to: '966551234567',
      type: 'audio', audio: { link: base.url }, context: { message_id: 'wamid.Q' },
    });
    expect(mediaMessage({ ...base, kind: 'image', caption: 'x' })).not.toHaveProperty('context');
  });

  it('crm: an audio or video goes as a document, and no context (its own uuid)', () => {
    expect(crmMediaBody({ ...base, kind: 'audio', replyTo: 'wamid.Q', filename: 'fwd.ogg' })).toEqual({
      to: base.to, type: 'document', media_url: base.url, filename: 'fwd.ogg',
    });
    expect(crmMediaBody({ ...base, kind: 'image' }).type).toBe('image');
  });
});

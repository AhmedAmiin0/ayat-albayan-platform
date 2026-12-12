import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sendChatFile } from '@/modules/messaging/whatsapp/sender/media';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { atOf, client, files, LINK_SEND, storage } from './file-dispatch.fakes';

// Chat files that keep today's send by link.

describe('sendChatFile — by link', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    client.sendDocument.mockResolvedValue({ waMessageId: 'wamid.link' });
    client.files.mockReturnValue(files);
  });

  it('a line without an uploader (crm, evolution): the link, nothing read', async () => {
    client.files.mockReturnValue(null);
    await expect(sendChatFile(atOf())).resolves.toEqual({ waMessageId: 'wamid.link' });
    expect(client.sendDocument).toHaveBeenCalledWith(LINK_SEND);
    expect(storage.download).not.toHaveBeenCalled();
  });

  it('a file without a mime: the link as a document, nothing read nor uploaded', async () => {
    const row = dueMessage({ template_key: null, media_path: 'out/u1/r1/x', media_mime: null });
    await expect(sendChatFile(atOf({ row, path: 'out/u1/r1/x' }))).resolves.toEqual({
      waMessageId: 'wamid.link',
    });
    expect(storage.download).not.toHaveBeenCalled();
    expect(files.upload).not.toHaveBeenCalled();
    expect(client.sendDocument).toHaveBeenCalledWith(expect.objectContaining({ kind: 'document' }));
  });

  it('audio and video keep the link even where the line uploads', async () => {
    const m4a = dueMessage({
      template_key: null,
      media_path: 'out/u1/r1/a.m4a',
      media_mime: 'audio/mp4',
    });
    const mp4 = dueMessage({
      template_key: null,
      media_path: 'out/u1/r1/v.mp4',
      media_mime: 'video/mp4',
    });
    await sendChatFile(atOf({ row: m4a, path: 'out/u1/r1/a.m4a' }));
    await sendChatFile(atOf({ row: mp4, path: 'out/u1/r1/v.mp4' }));
    expect(files.upload).not.toHaveBeenCalled();
    const kinds = (client.sendDocument.mock.calls as [{ kind: string }][]).map(([i]) => i.kind);
    expect(kinds).toEqual(['audio', 'video']);
  });
});

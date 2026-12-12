import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sendChatFile } from '@/modules/messaging/whatsapp/sender/media';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { WaError } from '@/modules/messaging/whatsapp/whatsapp.types';
import {
  atOf,
  client,
  files,
  LINK_SEND,
  NAME,
  PATH,
  PDF,
  pdfRow,
  refused,
  storage,
  timedOut,
} from './file-dispatch.fakes';

// A chat document or image on a line that uploads: by media id; a failed upload or a refused send
// → today's link send, once; an uncertain send never (it may have gone out).

describe('sendChatFile — by media id on a line that uploads', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    client.files.mockReturnValue(files);
    storage.download.mockResolvedValue(PDF);
    files.upload.mockResolvedValue('media-9');
    files.send.mockResolvedValue({ waMessageId: 'wamid.id' });
    client.sendDocument.mockResolvedValue({ waMessageId: 'wamid.link' });
  });

  it('the price list PDF: stored bytes uploaded with its mime and name, sent by id, no link', async () => {
    await expect(sendChatFile(atOf())).resolves.toEqual({ waMessageId: 'wamid.id' });
    expect(storage.download).toHaveBeenCalledWith({ bucket: 'wa-media', path: PATH });
    expect(files.upload).toHaveBeenCalledWith({
      bytes: PDF,
      mime: 'application/pdf',
      filename: NAME,
    });
    expect(files.send).toHaveBeenCalledWith({
      to: pdfRow.phone_e164,
      id: 'media-9',
      kind: 'document',
      filename: NAME,
      caption: 'الأسعار',
      replyTo: 'wamid.q',
    });
    expect(client.sendDocument).not.toHaveBeenCalled();
  });

  it('an image goes as image by id; the base mime only, the name from the path when none', async () => {
    const row = dueMessage({
      template_key: null,
      media_path: 'out/u1/r1/a.jpg',
      media_mime: 'image/jpeg; q=1',
    });
    await sendChatFile(atOf({ row, path: 'out/u1/r1/a.jpg' }));
    expect(files.upload).toHaveBeenCalledWith({
      bytes: PDF,
      mime: 'image/jpeg',
      filename: 'a.jpg',
    });
    expect(files.send).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'image', filename: 'a.jpg' }),
    );
  });

  it('a failed upload: the link send once, exactly as before', async () => {
    files.upload.mockRejectedValue(refused());
    await expect(sendChatFile(atOf())).resolves.toEqual({ waMessageId: 'wamid.link' });
    expect(files.send).not.toHaveBeenCalled();
    expect(client.sendDocument).toHaveBeenCalledTimes(1);
    expect(client.sendDocument).toHaveBeenCalledWith(LINK_SEND);
  });

  it('a send by id refused now (4xx): the link send once', async () => {
    files.send.mockRejectedValue(refused());
    await expect(sendChatFile(atOf())).resolves.toEqual({ waMessageId: 'wamid.link' });
    expect(client.sendDocument).toHaveBeenCalledTimes(1);
  });

  it('an uncertain or 5xx send by id is rethrown: never a second copy by link', async () => {
    files.send.mockRejectedValueOnce(timedOut());
    await expect(sendChatFile(atOf())).rejects.toMatchObject({ info: { uncertain: true } });
    files.send.mockRejectedValueOnce(new WaError('down', { code: null, status: 503 }));
    await expect(sendChatFile(atOf())).rejects.toMatchObject({ info: { status: 503 } });
    expect(client.sendDocument).not.toHaveBeenCalled();
  });

  it('the file missing from Storage: nothing uploaded, the link send instead', async () => {
    storage.download.mockResolvedValue(null);
    await expect(sendChatFile(atOf())).resolves.toEqual({ waMessageId: 'wamid.link' });
    expect(files.upload).not.toHaveBeenCalled();
  });

  it('a path outside out/ is never read nor uploaded: the link maker decides, once', async () => {
    const link = vi.fn(async () => {
      throw new WaError('media path in/m1.pdf is not a sent file', { code: 100, status: 0 });
    });
    await expect(sendChatFile(atOf({ path: 'in/m1.pdf', link }))).rejects.toThrow('not a sent');
    expect(storage.download).not.toHaveBeenCalled();
    expect(files.upload).not.toHaveBeenCalled();
    expect(link).toHaveBeenCalledTimes(1);
    expect(client.sendDocument).not.toHaveBeenCalled();
  });

  it('an upload that timed out: nobody was messaged, so the link send once', async () => {
    files.upload.mockRejectedValue(timedOut());
    await expect(sendChatFile(atOf())).resolves.toEqual({ waMessageId: 'wamid.link' });
    expect(files.send).not.toHaveBeenCalled();
    expect(client.sendDocument).toHaveBeenCalledExactlyOnceWith(LINK_SEND);
  });
});

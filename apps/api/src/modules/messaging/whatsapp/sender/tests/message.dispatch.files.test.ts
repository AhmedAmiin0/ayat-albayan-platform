import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StorageService } from '@/common/storage/storage.service';
import { MessageDispatch } from '@/modules/messaging/whatsapp/sender/message.dispatch';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { WaError, type WhatsappLines } from '@/modules/messaging/whatsapp/whatsapp.types';

// The price list PDF from the chat on a line that uploads (meta, kapso): by media id, never a
// signed link Meta may fail to fetch (131053); refused by id → the link once.

const files = { upload: vi.fn(), send: vi.fn() };
const client = { sendText: vi.fn(), sendDocument: vi.fn(), files: () => files };
const lines = { notifications: client, chat: client } as unknown as WhatsappLines;
const storage = { signedDownload: vi.fn(), download: vi.fn() };
const dispatch = () => new MessageDispatch(lines, storage as unknown as StorageService);
const prices = dueMessage({
  template_key: null,
  template_params: null,
  lesson_id: null,
  line: 'chat',
  body: null,
  media_path: 'out/u1/r1/price-list.pdf',
  media_mime: 'application/pdf',
  media_name: 'ayat-albayan-prices-eg.pdf',
});

describe('MessageDispatch — a chat file on a line that uploads', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    storage.download.mockResolvedValue(new Uint8Array([37, 80]));
    storage.signedDownload.mockResolvedValue({ url: 'https://storage.local/x', expires_at: 'x' });
    files.upload.mockResolvedValue('media-9');
    files.send.mockResolvedValue({ waMessageId: 'wamid.id' });
    client.sendDocument.mockResolvedValue({ waMessageId: 'wamid.link' });
  });

  it('the price list goes as a document by media id, never signed nor by link', async () => {
    await expect(dispatch().send(prices, null, 'chat')).resolves.toEqual({
      waMessageId: 'wamid.id',
    });
    expect(files.send).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'media-9',
        kind: 'document',
        filename: 'ayat-albayan-prices-eg.pdf',
      }),
    );
    expect(storage.signedDownload).not.toHaveBeenCalled();
    expect(client.sendDocument).not.toHaveBeenCalled();
  });

  it('refused by id: the signed link once', async () => {
    files.send.mockRejectedValue(new WaError('bad', { code: 131053, status: 400 }));
    await expect(dispatch().send(prices, null, 'chat')).resolves.toEqual({
      waMessageId: 'wamid.link',
    });
    expect(client.sendDocument).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        kind: 'document',
        url: 'https://storage.local/x',
      }),
    );
  });
});

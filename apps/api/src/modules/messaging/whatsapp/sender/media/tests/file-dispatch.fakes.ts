import { vi } from 'vitest';
import type { StorageService } from '@/common/storage/storage.service';
import { dueMessage } from '@/modules/messaging/whatsapp/sender/sender.fakes';
import { WaError, type WhatsappClient } from '@/modules/messaging/whatsapp/whatsapp.types';
import type { MediaAt } from '@/modules/messaging/whatsapp/sender/media';

// The price list PDF staff send from the chat, on a line whose client is a mock.

export const PATH = 'out/u1/r1/price-list.pdf';
export const NAME = 'ayat-albayan-prices-eg.pdf';
export const PDF = new TextEncoder().encode('%PDF');
const URL_OF = (p: string) => `https://s.local/${p}`;
export const refused = () => new WaError('Media upload error', { code: 131053, status: 400 });
export const timedOut = () =>
  new WaError('timed out', { code: null, status: 0, uncertain: true, timedOut: true });

export const files = { upload: vi.fn(), send: vi.fn() };
export const client = { sendDocument: vi.fn(), files: vi.fn() };
export const storage = { download: vi.fn() };
export const pdfRow = dueMessage({
  template_key: null,
  body: 'الأسعار',
  media_path: PATH,
  media_mime: 'application/pdf',
  media_name: NAME,
  reply_to_wa_id: 'wamid.q',
});
export const atOf = (over: Partial<MediaAt> = {}): MediaAt => ({
  row: pdfRow,
  path: PATH,
  client: client as unknown as WhatsappClient,
  storage: storage as unknown as StorageService,
  link: async (p) => URL_OF(p),
  ...over,
});
export const LINK_SEND = {
  to: pdfRow.phone_e164,
  kind: 'document',
  url: URL_OF(PATH),
  filename: NAME,
  caption: 'الأسعار',
  replyTo: 'wamid.q',
  voice: false,
};

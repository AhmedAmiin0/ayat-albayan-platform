import { HttpException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { StorageService } from '@/common/storage/storage.service';
import type {
  InboundMediaRepo,
  MediaMessage,
} from '@/modules/messaging/whatsapp/messages/inbound-media/inbound-media.repo';
import { InboundMedia } from '@/modules/messaging/whatsapp/messages/inbound-media/inbound-media.service';
import type { WhatsappLines } from '@/modules/messaging/whatsapp/whatsapp.types';

const msg = (over: Partial<MediaMessage> = {}): MediaMessage => ({
  id: 'm1',
  phone_e164: '+966552147730',
  direction: 'inbound',
  media_id: 'wamid-media-1',
  media_mime: 'image/jpeg',
  media_path: null,
  body: null,
  created_at: '2026-10-01T10:00:00Z',
  line: null,
  ...over,
});

function setup(rows: MediaMessage[]) {
  const queries = { message: vi.fn(), messages: vi.fn().mockResolvedValue(rows) };
  const media = new InboundMedia(
    queries as unknown as InboundMediaRepo,
    {} as WhatsappLines,
    {} as StorageService,
  );
  return { media, queries };
}
const refusal = (read: () => unknown) => {
  try {
    read();
  } catch (e) {
    if (e instanceof HttpException) return { status: e.getStatus(), body: e.getResponse() };
  }
  throw new Error('expected an HttpException');
};

describe('InboundMedia.loadMany — many receipts in one read, each checked as load (R-MSG-06)', () => {
  it('reads every id at once and never one by one', async () => {
    const two = msg({ id: 'm2', phone_e164: '+201001234567' });
    const { media, queries } = setup([msg(), two]);
    const of = await media.loadMany(['m1', 'm2']);
    expect(queries.messages).toHaveBeenCalledTimes(1);
    expect(queries.messages).toHaveBeenCalledWith(['m1', 'm2']);
    expect(queries.message).not.toHaveBeenCalled();
    expect(of('m2')).toEqual(two);
    expect(of('m1')).toEqual(msg());
  });

  it('an id the read did not return → 404 message_not_found, for that id only', async () => {
    const { media } = setup([msg()]);
    const of = await media.loadMany(['m1', 'gone']);
    expect(refusal(() => of('gone'))).toMatchObject({ status: 404 });
    expect(refusal(() => of('gone')).body).toMatchObject({ code: 'message_not_found' });
    expect(of('m1')).toEqual(msg());
  });

  it("a message load refuses is refused the same way (load's checks)", async () => {
    const rows = [
      msg({ id: 'out', direction: 'outbound' }),
      msg({ id: 'gif', media_mime: 'image/gif' }),
      msg({ id: 'old', media_id: null }),
    ];
    const { media } = setup(rows);
    const of = await media.loadMany(rows.map((r) => r.id));
    expect(refusal(() => of('out')).body).toMatchObject({ code: 'invoice_message' });
    expect(refusal(() => of('gif')).body).toMatchObject({ code: 'invoice_message' });
    expect(refusal(() => of('old'))).toMatchObject({ status: 410 });
  });

  it('a read error rejects the whole read', async () => {
    const { media, queries } = setup([]);
    queries.messages.mockRejectedValue(new Error('denied'));
    await expect(media.loadMany(['m1'])).rejects.toThrow('denied');
  });
});

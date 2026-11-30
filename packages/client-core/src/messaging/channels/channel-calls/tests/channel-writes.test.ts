import { describe, expect, it } from 'vitest';
import { ApiError, type Call } from '../../../../core/http';
import { answeringCall } from '../../../../core/http/testing/answering-call';
import {
  channelWriterOf,
  channelWritesByAudience,
  portalChannelWrites,
  salesChannelWrites,
  teacherChannelWrites,
  type ChannelSlotAsk,
  type ChannelWriteCalls,
} from '..';
import { BEFORE, MESSAGE, message, STUDENT } from './answers.test-util';

const SLOT = { bucket: 'channel-media', path: 'ch/f.jpg', token: 'tk', signed_url: 'https://x/u' };
const FILE: ChannelSlotAsk['file'] = { mime: 'image/jpeg', name: 'page.jpg', size: 2048 };

const WRITERS: readonly [string, (call: Call) => ChannelWriteCalls, string][] = [
  ['teacher', teacherChannelWrites, `/teachers/me/channels/${STUDENT}`],
  ['family', portalChannelWrites, `/portal/students/${STUDENT}/channel`],
  ['assistant', salesChannelWrites, `/sales/students/${STUDENT}/channel`],
];

describe.each(WRITERS)('the %s chat writes (docs/31 §2)', (_who, writesOf, chat) => {
  it('sends a message and answers the stored one', async () => {
    const api = answeringCall(message);
    const post = { body: 'السلام عليكم', client_id: MESSAGE };
    await expect(writesOf(api.call).post({ studentId: STUDENT, post })).resolves.toMatchObject({
      id: MESSAGE,
    });
    expect(api.writes()).toEqual([{ method: 'POST', path: `${chat}/messages`, body: post }]);
  });

  it('marks the chat read up to a message and answers nothing (204)', async () => {
    const api = answeringCall(undefined);
    await expect(
      writesOf(api.call).read({ studentId: STUDENT, at: BEFORE }),
    ).resolves.toBeUndefined();
    expect(api.writes()).toEqual([{ method: 'POST', path: `${chat}/read`, body: { at: BEFORE } }]);
  });

  it('asks a file slot and edits a text', async () => {
    const api = answeringCall(SLOT);
    const writes = writesOf(api.call);
    await expect(writes.upload({ studentId: STUDENT, file: FILE })).resolves.toEqual(SLOT);
    api.answer('PATCH', `${chat}/messages/${MESSAGE}`, { ...message, edited: true });
    await writes.edit({ studentId: STUDENT, messageId: MESSAGE, body: 'نص' });
    expect(api.writes()).toEqual([
      { method: 'POST', path: `${chat}/attachments/upload-url`, body: FILE },
      { method: 'PATCH', path: `${chat}/messages/${MESSAGE}`, body: { body: 'نص' } },
    ]);
  });

  it('throws bad_response on a stored message the schema refuses', async () => {
    const api = answeringCall({ ...message, mine: 'yes' });
    const failure = await writesOf(api.call)
      .post({ studentId: STUDENT, post: { body: 'x' } })
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});

describe('channelWritesByAudience', () => {
  it.each([
    ['teacher', `/teachers/me/channels/${STUDENT}/read`],
    ['portal', `/portal/students/${STUDENT}/channel/read`],
    ['sales', `/sales/students/${STUDENT}/channel/read`],
  ] as const)('marks the %s chat read at its own route', async (audience, path) => {
    const api = answeringCall(undefined);
    const writes = channelWritesByAudience(api.call)[channelWriterOf(audience)];
    await writes.read({ studentId: STUDENT, at: BEFORE });
    expect(api.writes()).toEqual([{ method: 'POST', path, body: { at: BEFORE } }]);
  });

  it('the monitor has no writer routes', () => {
    expect(() => channelWriterOf('admin')).toThrow();
  });
});

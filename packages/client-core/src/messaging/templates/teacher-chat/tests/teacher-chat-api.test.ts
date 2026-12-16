import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { teacherChatCalls } from '../teacher-chat-api';

const NUMBER = '0b5c7c8e-2f1a-4d3b-9c6e-1a2b3c4d5e6f';
const VIEW = {
  mode: 'whatsapp',
  number_id: NUMBER,
  ref_ready: true,
  numbers: [{ id: NUMBER, label: 'المحادثات', purpose: 'chat' }],
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  return { client: callWith({ request }), request };
};

describe('teacher chat calls', () => {
  it('reads the mode, the number and the numbers to pick from', async () => {
    const { client, request } = clientAnswering(VIEW);
    await expect(teacherChatCalls(client).view()).resolves.toEqual(VIEW);
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ path: '/admin/teacher-chat', method: 'GET' })],
    ]);
  });

  it('saves the mode and the number as the body', async () => {
    const { client, request } = clientAnswering(VIEW);
    await teacherChatCalls(client).save({ mode: 'whatsapp', number_id: NUMBER });
    expect(request.mock.calls).toEqual([
      [
        expect.objectContaining({
          path: '/admin/teacher-chat',
          method: 'PUT',
          body: { mode: 'whatsapp', number_id: NUMBER },
        }),
      ],
    ]);
  });
});

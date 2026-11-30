import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../../core/http';
import { chatListCalls } from '../chat-lists-api';

const ID = 'e1111111-1111-4111-8111-111111111111';
const LIST = { id: ID, name: 'عملاء', count: 0, auto_rule: null };

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('chat list calls (docs/22 §3)', () => {
  it('reads every list', async () => {
    const { client, request } = clientAnswering([LIST]);
    await expect(chatListCalls(client).all()).resolves.toEqual([LIST]);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: '/chat-lists' }));
  });

  it('creates and renames by the list name', async () => {
    const { client, request } = clientAnswering(LIST);
    await expect(chatListCalls(client).create('عملاء')).resolves.toEqual(LIST);
    await chatListCalls(client).rename({ id: ID, name: 'عملاء' });
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ method: 'POST', path: '/chat-lists', body: { name: 'عملاء' } })],
      [
        expect.objectContaining({
          method: 'PATCH',
          path: `/chat-lists/${ID}`,
          body: { name: 'عملاء' },
        }),
      ],
    ]);
  });

  it('deletes a list and puts a chat in or out by its encoded number', async () => {
    const { client, request } = clientAnswering(undefined);
    const calls = chatListCalls(client);
    await calls.remove(ID);
    await calls.addThread({ id: ID, phone: '+966501234567' });
    await calls.dropThread({ id: ID, phone: '+966501234567' });
    const member = `/chat-lists/${ID}/threads/%2B966501234567`;
    expect(request.mock.calls).toEqual([
      [expect.objectContaining({ method: 'DELETE', path: `/chat-lists/${ID}` })],
      [expect.objectContaining({ method: 'PUT', path: member })],
      [expect.objectContaining({ method: 'DELETE', path: member })],
    ]);
  });

  it('throws bad_response for a list without its count', async () => {
    const { client } = clientAnswering([{ id: ID, name: 'x', auto_rule: null }]);
    const failure = await chatListCalls(client)
      .all()
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});

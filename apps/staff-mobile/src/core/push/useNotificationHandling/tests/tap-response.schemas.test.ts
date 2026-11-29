import { tapResponseSchema } from '@/core/push/useNotificationHandling/tap-response.schemas';

const dataOf = (input: unknown) =>
  tapResponseSchema.safeParse(input).data?.notification.request.content.data;

describe('tapResponseSchema', () => {
  it('reads the data of a full response', () => {
    const data = { kind: 'chat' };
    expect(dataOf({ notification: { request: { content: { data } } } })).toBe(data);
  });

  it.each([null, {}, { notification: {} }, { notification: { request: null } }])(
    'gives no data for %p',
    (input) => {
      expect(dataOf(input)).toBeUndefined();
    },
  );
});

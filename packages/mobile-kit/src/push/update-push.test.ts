import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import { QueryClient } from '@tanstack/react-query';
import { refreshOnUpdatePush } from './update-push';

const spied = () => {
  const client = new QueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries').mockResolvedValue(undefined);
  return { client, invalidate };
};

test.each(['app_update_required', 'family_app_update'])(
  'an update push (%s) reads the public settings again',
  (kind) => {
    const { client, invalidate } = spied();
    refreshOnUpdatePush(client, { kind });
    expect(invalidate.mock.calls).toEqual([[{ queryKey: PUBLIC_CONFIG_QUERY_KEY }]]);
  },
);

test('any other push, or no data at all, refreshes nothing', () => {
  const { client, invalidate } = spied();
  for (const data of [{ kind: 'lesson_live' }, { kind: 7 }, null, undefined, 'app_update_required'])
    refreshOnUpdatePush(client, data);
  expect(invalidate).not.toHaveBeenCalled();
});

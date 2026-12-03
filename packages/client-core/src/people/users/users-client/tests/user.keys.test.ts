import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { userKeys } from '../user.keys';

describe('userKeys', () => {
  it('keeps the key shapes both staff apps already cache under', () => {
    expect(userKeys.all).toEqual(['users']);
    expect(userKeys.list({ page: 1 })).toEqual(['users', 'list', { page: 1 }]);
    expect(userKeys.roleOptions()).toEqual(['users', 'role-options']);
    expect(userKeys.candidates('teacher', 'ab')).toEqual(['users', 'candidates', 'teacher', 'ab']);
    expect(userKeys.detail('u1')).toEqual(['users', 'detail', 'u1']);
  });

  it('refreshes every user read after a user write, and no other root', async () => {
    const client = new QueryClient();
    const mine = [userKeys.list({}), userKeys.roleOptions(), userKeys.detail('u1')];
    [...mine, ['teachers']].forEach((key) => client.setQueryData(key, 1));
    await client.invalidateQueries({ queryKey: userKeys.all, refetchType: 'none' });
    const stale = [...mine, ['teachers']].map((key) => client.getQueryState(key)?.isInvalidated);
    expect(stale).toEqual([true, true, true, false]);
  });
});

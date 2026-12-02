import { QueryClient } from '@tanstack/react-query';
import { assistantPayKeys, earningsKeys, userKeys } from '@/core/lib/keys';

it('keeps the key shapes the screens already cache under', () => {
  expect(userKeys.all).toEqual(['users']);
  expect(userKeys.roleOptions).toEqual(['users', 'role-options']);
  expect(userKeys.candidates('student', 'a')).toEqual(['users', 'candidates', 'student', 'a']);
  expect(userKeys.detail('u1')).toEqual(['users', 'detail', 'u1']);
  expect(assistantPayKeys.all).toEqual(['assistant-pay']);
  expect(assistantPayKeys.assistants).toEqual(['assistant-pay', 'assistants']);
  expect(assistantPayKeys.commissions({ month: 'm' })).toEqual([
    'assistant-pay',
    'commissions',
    { month: 'm' },
  ]);
  expect(assistantPayKeys.statements({})).toEqual(['assistant-pay', 'statements', {}]);
  expect(earningsKeys.ofTeacher('t1')).toEqual(['teacher-earnings', 't1']);
});

const staleAfter = async (keys: readonly (readonly unknown[])[], root: readonly unknown[]) => {
  const client = new QueryClient();
  keys.forEach((key) => client.setQueryData(key, 1));
  await client.invalidateQueries({ queryKey: root, refetchType: 'none' });
  return keys.filter((key) => client.getQueryState(key)?.isInvalidated);
};

it('refreshes every user read after a user write, and no assistant pay read', async () => {
  const mine = [userKeys.roleOptions, userKeys.candidates('teacher', ''), userKeys.detail('u1')];
  const theirs = assistantPayKeys.assistants;
  expect(await staleAfter([...mine, theirs], userKeys.all)).toEqual(mine);
});

it('refreshes every assistant pay read after a pay write', async () => {
  const keys = [
    assistantPayKeys.assistants,
    assistantPayKeys.commissions({}),
    assistantPayKeys.statements({}),
  ];
  expect(await staleAfter([...keys, userKeys.all], assistantPayKeys.all)).toEqual(keys);
});

it('refreshes one teacher earnings after a payment, and not another teacher', async () => {
  const mine = [...earningsKeys.ofTeacher('t1'), 'balance'];
  const theirs = [...earningsKeys.ofTeacher('t2'), 'balance'];
  expect(await staleAfter([mine, theirs], earningsKeys.ofTeacher('t1'))).toEqual([mine]);
});

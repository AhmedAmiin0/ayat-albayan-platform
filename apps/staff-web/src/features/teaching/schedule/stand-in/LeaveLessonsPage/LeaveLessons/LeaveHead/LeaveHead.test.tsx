import { mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  cover,
  LEAVE,
  leaveList,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { renderLeave } from '@/test/leave-harness';
import { LeaveHead } from './LeaveHead';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

test('a list without lessons: the leave itself names the teacher', async () => {
  mockApi.answer('GET', '/lessons/in-leave', leaveList(1));
  renderLeave(<LeaveHead timeOffId={LEAVE} list={cover()} />);
  const name = t.hr.standIn.web.leaveOf.replace('{name}', 'محمود علي');
  expect(await screen.findByRole('heading', { level: 2, name })).toBeTruthy();
});

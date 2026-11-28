import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../core/http';
import { myStudentsCall } from './teacher-students-api';

const student = {
  id: 's1',
  code: 'AB-0001',
  name: 'Ali',
  status: 'trial',
  program: 'quran',
  level: 'juz 30',
  age: null,
  next_lesson_at: '2026-11-27T15:00:00Z',
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('myStudentsCall', () => {
  it('reads one kind of my students', async () => {
    const { client, request } = clientAnswering([student]);
    await expect(myStudentsCall(client)('trial')).resolves.toEqual([student]);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/teachers/me/students?kind=trial' }),
    );
  });

  it('refuses a row that carries no program', async () => {
    const { program: _program, ...bare } = student;
    const { client } = clientAnswering([bare]);
    const failure = await myStudentsCall(client)('trial').catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response' } });
  });
});

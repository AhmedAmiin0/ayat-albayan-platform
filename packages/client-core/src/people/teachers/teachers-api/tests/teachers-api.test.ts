import type { TeacherCreate } from '@ab/shared';
import { teacherFixture } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, callWith } from '../../../../core/http';
import { teacherCalls } from '../teachers-api';

const ID = '6f1c2b8e-0d0a-4c8e-9a51-2a6b0f6d9e11';
const teacher = teacherFixture({ id: ID });
const create: TeacherCreate = {
  display_name_ar: 'أ. سارة',
  gender: 'female',
  programs: ['quran'],
  status: 'active',
  tz: 'Africa/Cairo',
};

const clientAnswering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  const client = callWith({ request });
  return { client, request };
};

describe('teacher calls (R-TCH-01)', () => {
  it('reads GET /teachers/:id', async () => {
    const { client, request } = clientAnswering(teacher);
    await expect(teacherCalls(client).get(ID)).resolves.toEqual(teacher);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ path: `/teachers/${ID}` }));
  });

  it('sends POST /teachers with the new teacher', async () => {
    const { client, request } = clientAnswering(teacher);
    await expect(teacherCalls(client).create(create)).resolves.toEqual(teacher);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'POST', path: '/teachers', body: create }),
    );
  });

  it('sends PATCH /teachers/:id with only the changed username', async () => {
    const { client, request } = clientAnswering(teacher);
    await teacherCalls(client).update(ID, { username: null });
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'PATCH',
        path: `/teachers/${ID}`,
        body: { username: null },
      }),
    );
  });

  it('throws bad_response for a teacher without her meeting fields', async () => {
    const { client } = clientAnswering({ ...teacher, platform_classroom: undefined });
    const failure = await teacherCalls(client)
      .get(ID)
      .catch((e: unknown) => e);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ body: { code: 'bad_response', path: `/teachers/${ID}` } });
  });
});

import { studentRoutes } from '@ab/shared';
import { teacherOptionFixture } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { teachersForQuery } from '../teachers-for.query-options';

const ID = '11111111-1111-4111-8111-111111111111';
const listed = [teacherOptionFixture()];
const request = vi.fn(async () => listed);
const call = callWith({ request });
const askedAt = async (child?: Parameters<typeof teachersForQuery>[1]) => {
  await expect(teachersForQuery(call, child).queryFn()).resolves.toEqual(listed);
  return request.mock.lastCall;
};

describe('teachersForQuery: one list of teachers for every page of both apps (R-OPEN)', () => {
  it('without a child it is the plain list, kept for a while', async () => {
    const query = teachersForQuery(call);
    expect(query.queryKey).toEqual(['students', 'teacher-options', {}]);
    expect(query.staleTime).toBe(300_000);
    expect(teachersForQuery(call, { gender: '' }).queryKey).toEqual(query.queryKey);
    expect(await askedAt()).toEqual([
      expect.objectContaining({ path: '/students/teacher-options' }),
    ]);
  });

  it('for a child it is a list of its own, which follows the file and is not kept', async () => {
    const query = teachersForQuery(call, { id: ID, gender: 'female' });
    expect(query.queryKey).toEqual(['students', 'teacher-options', { studentId: ID }]);
    expect(query).not.toHaveProperty('staleTime');
    expect(await askedAt({ id: ID })).toEqual([
      expect.objectContaining({ path: `/students/teacher-options?studentId=${ID}` }),
    ]);
    expect(await askedAt({ gender: 'female' })).toEqual([
      expect.objectContaining({ path: '/students/teacher-options?studentGender=female' }),
    ]);
  });

  it('every list lies under one key, which a write to the students reaches', () => {
    const { queryKey } = teachersForQuery(call, { id: ID });
    expect(studentRoutes.teacherOptions.key.all).toEqual(['students', 'teacher-options']);
    expect(queryKey.slice(0, 2)).toEqual(studentRoutes.teacherOptions.key.all);
  });
});

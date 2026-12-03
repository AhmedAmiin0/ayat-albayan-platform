import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { classroomKeys } from './classroom.keys';

describe('classroomKeys', () => {
  it('keeps the key shapes the classroom screens already cache under', () => {
    expect(classroomKeys.assistants).toEqual(['classroom', 'assistants']);
    expect(classroomKeys.student('s1')).toEqual(['classroom', 'student', 's1']);
    expect(classroomKeys.mine('d')).toEqual(['classroom', 'mine', 'd']);
    expect(classroomKeys.recordings('lesson', 'l1')).toEqual([
      'classroom',
      'recordings',
      'lesson',
      'l1',
    ]);
    expect(classroomKeys.recordingStatus).toEqual(['classroom', 'recording-status']);
    expect(classroomKeys.adminDay('d')).toEqual(['lessons', 'classrooms', 'd']);
  });

  it('refreshes the admin day on a lesson write, and the rest on a classroom write', async () => {
    const client = new QueryClient();
    const keys = [classroomKeys.assistants, classroomKeys.mine('d'), classroomKeys.adminDay('d')];
    keys.forEach((key) => client.setQueryData(key, 1));
    await client.invalidateQueries({ queryKey: classroomKeys.all, refetchType: 'none' });
    const stale = keys.map((key) => client.getQueryState(key)?.isInvalidated);
    expect(stale).toEqual([true, true, false]);
    await client.invalidateQueries({ queryKey: ['lessons'], refetchType: 'none' });
    expect(client.getQueryState(classroomKeys.adminDay('d'))?.isInvalidated).toBe(true);
  });
});

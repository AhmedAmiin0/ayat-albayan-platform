import { NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { Db } from '@/common/db/db.module';
import type { GoogleRuntime } from '@/modules/platform/google-sync/google-runtime';
import { TEACHER_ID } from '@/modules/platform/google-sync/google-sync.fakes';
import { TeacherCalendarRepo } from '@/modules/platform/google-sync/map/teacher-calendar.repo';
import { TeacherCalendarService } from '@/modules/platform/google-sync/map/teacher-calendar.service';

interface Result {
  data: unknown;
  error: { message: string } | null;
}

const TEACHER = { id: TEACHER_ID, calendar_owner: 'unknown', calendar_owner_changed_at: null };

function service(read: Result, counts: Result): TeacherCalendarService {
  const db = {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => read }) }) }),
    rpc: async () => counts,
  };
  const repo = new TeacherCalendarRepo(db as unknown as Db);
  return new TeacherCalendarService(repo, {} as GoogleRuntime);
}

describe('TeacherCalendarService.view edges', () => {
  it('no counts row counts as zero, and an unknown owner reads as the script', async () => {
    const view = await service({ data: TEACHER, error: null }, { data: [], error: null }).view(
      TEACHER_ID,
    );
    expect(view).toMatchObject({ owner: 'script', managed: 0, script_event_present: 0 });
  });

  it('a teacher read error fails before the counts error', async () => {
    const s = service(
      { data: null, error: { message: 'a' } },
      { data: null, error: { message: 'b' } },
    );
    await expect(s.view(TEACHER_ID)).rejects.toThrow('google teacher read failed: a');
  });

  it('a counts error fails before the missing teacher', async () => {
    const s = service({ data: null, error: null }, { data: null, error: { message: 'b' } });
    await expect(s.view(TEACHER_ID)).rejects.toThrow('google teacher counts failed: b');
  });

  it('a missing teacher is a 404', async () => {
    const s = service({ data: null, error: null }, { data: [], error: null });
    await expect(s.view(TEACHER_ID)).rejects.toBeInstanceOf(NotFoundException);
  });
});

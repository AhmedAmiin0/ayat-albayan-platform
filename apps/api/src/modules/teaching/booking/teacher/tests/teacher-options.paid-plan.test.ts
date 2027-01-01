import { expect, it, vi } from 'vitest';
import { aFit, aStudentFile } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { TeachersRepo } from '@/modules/people/teachers';
import type { BookingRepo } from '@/modules/teaching/booking/core/booking.repo';
import { fakeQueries, IDS } from '@/modules/teaching/booking/booking.fakes';
import type { TeacherOptionsRepo } from '@/modules/teaching/booking/teacher/teacher-options.repo';
import { TeacherOptionsService } from '@/modules/teaching/booking/teacher/teacher-options.service';

const MAN = IDS.missing;
const HODA = {
  ...{ id: IDS.teacher, display_name_ar: 'هدى', gender: 'female' as const, tz: 'Africa/Cairo' },
  ...{ programs: ['quran' as const], meeting_link: null, meeting_mode: null, max_students: 12 },
};

it('after a clash at the payment the man of a girl’s paid plan is in the list to book from', async () => {
  const man = { ...HODA, id: MAN, gender: 'male' as const };
  const options: Pick<TeacherOptionsRepo, 'active' | 'withAvailability' | 'academyAuto'> = {
    active: vi.fn().mockResolvedValue([man, HODA]),
    withAvailability: vi.fn().mockResolvedValue(new Set([MAN])),
    academyAuto: vi.fn().mockResolvedValue(false),
  };
  const teachers = { loads: vi.fn().mockResolvedValue(new Map()) };
  const service = new TeacherOptionsService(
    options as TeacherOptionsRepo,
    fakeQueries() as unknown as BookingRepo,
    teachers as unknown as TeachersRepo,
    aFit({
      teachers: { [MAN]: 'male', [HODA.id]: 'female' },
      students: [aStudentFile({ id: IDS.s1 })],
      paidPlans: { [IDS.s1]: [MAN] },
    }),
  );
  const [first] = await service.list({ studentId: IDS.s1 });
  expect(first).toMatchObject({ id: MAN, current_man: true, has_availability: true });
});

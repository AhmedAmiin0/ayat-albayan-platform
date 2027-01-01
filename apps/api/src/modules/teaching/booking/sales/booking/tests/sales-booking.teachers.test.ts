import type { Permission } from '@ab/catalog';
import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/common/auth/verify-token';
import { errorCode } from '@/common/http/errors';
import type { SlotsService } from '@/modules/teaching/booking/plan/slots.service';
import type { SalesBookingScope } from '@/modules/teaching/booking/sales/booking/sales-booking.ownership';
import { SalesBookingOptions } from '@/modules/teaching/booking/sales/booking/sales-booking.service';
import type { TeacherOptionsService } from '@/modules/teaching/booking/teacher/teacher-options.service';

const MINE = 'c0000000-0000-4000-8000-000000000001';
const OTHER = 'c0000000-0000-4000-8000-000000000002';

function rig(permissions: Permission[]) {
  const scope = {
    of: vi.fn().mockResolvedValue({ leadIds: [], guardianIds: [], studentIds: [MINE], phones: [] }),
  };
  const teachers = {
    list: vi.fn().mockResolvedValue([{ id: 't1', meeting_link: 'https://meet.example/x' }]),
  };
  const options = new SalesBookingOptions(
    scope as unknown as SalesBookingScope,
    teachers as unknown as TeacherOptionsService,
    {} as SlotsService,
  );
  const user: AuthUser = { id: 'b1', email: null, role: 'sales', permissions };
  const ask = (studentId: string) => options.teacherOptions({ studentId, program: 'quran' }, user);
  return { ask, list: teachers.list };
}

describe('GET /sales/booking/teachers for a student (R-OPEN)', () => {
  it('names the teachers for a student of hers, without their links', async () => {
    const { ask } = rig(['self.sales']);
    expect(await ask(MINE)).toEqual([{ id: 't1', meeting_link: null }]);
  });

  it('refuses the student of a colleague before anything is read', async () => {
    const { ask, list } = rig(['self.sales']);
    const refused = await ask(OTHER).then(
      () => null,
      (e: unknown) => errorCode(e),
    );
    expect(refused).toBe('not_your_student');
    expect(list).not.toHaveBeenCalled();
  });

  it('opens for any student with sales.renew_any, who books that course too', async () => {
    const { ask } = rig(['self.sales', 'sales.renew_any']);
    expect(await ask(OTHER)).toHaveLength(1);
  });
});

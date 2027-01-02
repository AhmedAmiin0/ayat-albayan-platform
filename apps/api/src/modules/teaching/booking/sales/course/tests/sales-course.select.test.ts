import { expect, it } from 'vitest';
import { pickRule } from '@/modules/teaching/booking/sales/course/sales-course.select';

it('pickRule keeps the plan of a rule and drops whose package and students were read with it', () => {
  const plan = {
    ...{
      id: 'r1',
      teacher_id: 't1',
      duration_min: 45,
      start_time_local: '17:00',
      tz: 'Asia/Riyadh',
    },
    ...{ byday: [1], starts_on: '2027-01-01', ends_on: null, status: 'active' as const },
    ...{ first_rule_id: null, teacher: { tz: 'Africa/Cairo' } },
  };
  const read = { ...plan, sub: { package: '8' }, schedule_rule_students: [{ student_id: 's1' }] };
  expect(pickRule(read)).toEqual(plan);
});

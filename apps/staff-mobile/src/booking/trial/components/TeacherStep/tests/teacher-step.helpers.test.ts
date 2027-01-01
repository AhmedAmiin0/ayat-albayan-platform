import { t } from '@ab/mobile-kit';
import { maryam, noAvailability } from '@/booking/testing/fixtures';
import {
  genderFilter,
  teacherLoad,
  teacherRow,
} from '@/booking/trial/components/TeacherStep/teacher-step.helpers';

test('«any» clears the choice of the gender', () => {
  expect(genderFilter('any')).toEqual({ gender: null });
  expect(genderFilter('female')).toEqual({ gender: 'female' });
});

test('the load names the maximum only when the teacher has one', () => {
  expect(teacherLoad({ students_count: 3, max_students: null })).toBe(
    t.booking.teacherStudents.replace('{n}', '3'),
  );
  expect(teacherLoad({ students_count: 3, max_students: 10 })).toBe(
    t.booking.teacherLoad.replace('{n}', '3').replace('{max}', '10'),
  );
});

test('without times the row says why she cannot be booked', () => {
  expect(teacherRow(maryam).subtitle).toBe(teacherLoad(maryam));
  expect(teacherRow(noAvailability).subtitle).toBe(t.booking.noAvailabilityWhy);
});

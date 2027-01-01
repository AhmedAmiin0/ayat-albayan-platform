import type { BookingTeacherOption } from '@ab/schedule';
import { maryam } from '@/booking/testing/fixtures';
import { omar } from '@/booking/testing/girls';
import { asksAnybody, keepState } from '@/booking/shared/KeepTeacher/keep-state';

const answered = (data: BookingTeacherOption[]) => ({ data, isFetched: true, isError: false });
const failed = { data: undefined, isFetched: true, isError: true };
const waiting = { data: undefined, isFetched: false, isError: false };
/** Failed once and asked again: pending, yet it was fetched. */
const again = { data: undefined, isFetched: true, isError: false };

const women: BookingTeacherOption[] = [{ ...maryam, girl_list: 'women_only' }];
const herMan: BookingTeacherOption = { ...omar, girl_list: 'women_only', current_man: true };
const state = (
  hers: Parameters<typeof keepState>[0]['hers'],
  anybody: Parameters<typeof keepState>[0]['anybody'] = [],
) => keepState({ teacherId: omar.id, hers, anybody });

describe('whether the teacher of last time is suggested', () => {
  it('waits for every list of the student', () => {
    expect(state([waiting, waiting])).toBe('loading');
    expect(state([answered(women), waiting])).toBe('loading');
  });

  it('a list that holds the teacher is enough', () => {
    expect(state([waiting, answered([omar])])).toBe('offered');
    expect(state([failed, answered([omar])])).toBe('offered');
  });

  it('while only women teach girls no man is suggested, though he teaches her today', () => {
    expect(state([answered(women), answered([herMan])])).toBe('none');
  });

  it('a woman is suggested for a girl', () => {
    const woman: BookingTeacherOption = { ...omar, gender: 'female', girl_list: 'women_only' };
    expect(state([answered([woman])])).toBe('offered');
  });

  it('left out: a list for anybody holds him and hers of the same program does not', () => {
    expect(state([answered(women)], [answered([omar])])).toBe('none');
    expect(state([answered(women), failed], [answered([omar]), waiting])).toBe('none');
    expect(state([answered(women), again], [answered([omar]), answered([])])).toBe('none');
  });

  it('waits for the lists of anybody before it says he left', () => {
    expect(state([answered(women)], [waiting])).toBe('loading');
    expect(state([answered([maryam])], [answered([maryam])])).toBe('offered');
  });

  it('one who left is not suggested for a girl while only women teach girls', () => {
    expect(state([answered(women)], [answered([maryam])])).toBe('none');
    expect(state([answered([])], [answered([maryam])])).toBe('none');
    expect(state([answered([])], [answered([])])).toBe('offered');
  });

  it('a failed list leaves the question open: it says so', () => {
    expect(state([failed])).toBe('failed');
    expect(state([answered(women), failed], [answered([]), answered([omar])])).toBe('failed');
    expect(state([answered(women)], [failed])).toBe('failed');
  });

  it('one failed list says nothing while another is on its way', () => {
    expect(state([failed, waiting])).toBe('loading');
    expect(state([answered(women), answered(women)], [failed, waiting])).toBe('loading');
  });

  it('waits again while a failed list is asked once more', () => {
    expect(state([again])).toBe('loading');
    expect(state([answered(women)], [again])).toBe('loading');
  });
});

describe('when everybody’s lists are asked for', () => {
  it('only once hers are known and one of them misses the teacher', () => {
    expect(asksAnybody([answered(women), waiting], omar.id)).toBe(false);
    expect(asksAnybody([answered([omar])], omar.id)).toBe(false);
    expect(asksAnybody([failed], omar.id)).toBe(false);
    expect(asksAnybody([answered(women), failed], omar.id)).toBe(true);
  });
});

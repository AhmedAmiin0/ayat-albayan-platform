import { t } from '@ab/web-kit';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TeacherSelect } from './TeacherSelect';
import type { TeacherSelectProps } from './TeacherSelect.types';

const G = t.genderRule;
const MAN = { id: 't-man', name: 'عمر', gender: 'male' } as const;
const WOMAN = { id: 't-woman', name: 'أبرار', gender: 'female' } as const;
const LABEL = t.students.teacher;

function show(over: Partial<TeacherSelectProps>) {
  const onChange = vi.fn();
  const props = { label: LABEL, teachers: [MAN, WOMAN], value: '', none: '—', onChange, ...over };
  render(<TeacherSelect {...props} />);
  const select = screen.getByLabelText<HTMLSelectElement>(props.label);
  return { onChange, select, texts: Array.from(select.options).map((o) => o.textContent) };
}

describe('TeacherSelect: a plain select that says who may teach a girl (R-OPEN)', () => {
  it('stays plain for a list that was not made for a girl', () => {
    const { texts, onChange, select } = show({ hint: 'hint' });
    expect(texts).toEqual(['—', 'عمر', 'أبرار']);
    expect(screen.getByText('hint')).toBeTruthy();
    fireEvent.change(select, { target: { value: MAN.id } });
    expect(onChange).toHaveBeenCalledWith(MAN.id);
  });

  it('women only: the man who teaches her today is named, the note stands under the field', () => {
    const only = { girl_list: 'women_only' } as const;
    const teachers = [
      { ...MAN, ...only, current_man: true },
      { ...WOMAN, ...only },
    ];
    expect(show({ teachers }).texts).toEqual(['—', `عمر · ${G.hers}`, 'أبرار']);
    expect(screen.getByText(`${G.listNote} ${G.hersNote}`)).toBeTruthy();
  });

  it('women first: each name says woman or man', () => {
    const first = { girl_list: 'women_first' } as const;
    const teachers = [
      { ...WOMAN, ...first },
      { ...MAN, ...first },
    ];
    expect(show({ teachers }).texts).toEqual(['—', `أبرار · ${G.woman}`, `عمر · ${G.man}`]);
  });

  it('an empty list for a girl says that no woman is free; while loading nothing is said', () => {
    show({ teachers: [], studentGender: 'female' });
    expect(screen.getByText(G.nobody)).toBeTruthy();
    show({ teachers: undefined, studentGender: 'female', label: 'other' });
    expect(screen.getAllByText(G.nobody)).toHaveLength(1);
  });

  it('a teacher without weekly availability is shown but cannot be picked', () => {
    const { select } = show({ teachers: [{ ...WOMAN, isOff: true }] });
    expect(select.options[1]?.disabled).toBe(true);
  });
});

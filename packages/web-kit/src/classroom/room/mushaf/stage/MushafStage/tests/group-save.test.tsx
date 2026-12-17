import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { drawn, LEAD, openStage, word } from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-stage.fixture';

const STUDENTS = [
  { id: 's-1', name: 'سارة' },
  { id: 's-2', name: 'مريم' },
];
const save = () => screen.getByTestId('mushaf-save-marks');

// The room's marks belong to no one student, so a group lesson saves them to one chosen report.
describe('saving the marks in a group lesson', () => {
  it('asks which student, and saves for that one only', async () => {
    const onSaveMarks = vi.fn(async () => undefined);
    openStage({ me: LEAD, onSaveMarks, students: STUDENTS });
    await drawn();
    fireEvent.click(word('1:1:2'));
    expect(save()).toHaveProperty('disabled', true);
    const group = screen.getByRole('group', { name: t.mushaf.marks.student });
    expect(group.textContent).toContain('سارة');
    fireEvent.click(screen.getByRole('radio', { name: 'مريم' }));
    fireEvent.click(save());
    expect(await screen.findByText(t.mushaf.marks.saved)).toBeTruthy();
    expect(onSaveMarks).toHaveBeenCalledOnce();
    expect(onSaveMarks).toHaveBeenCalledWith({
      marks: [{ word: '1:1:2', kind: 'mistake', ayah: '1:1' }],
      studentId: 's-2',
    });
  });

  it('a saved note belongs to the student it was saved for', async () => {
    openStage({ me: LEAD, onSaveMarks: async () => undefined, students: STUDENTS });
    await drawn();
    fireEvent.click(word('1:1:2'));
    fireEvent.click(screen.getByRole('radio', { name: 'سارة' }));
    fireEvent.click(save());
    expect(await screen.findByText(t.mushaf.marks.saved)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: 'مريم' }));
    expect(screen.queryByText(t.mushaf.marks.saved)).toBeNull();
    expect(save()).toHaveProperty('disabled', false);
  });

  it('a lesson with no student on it has no save', async () => {
    openStage({ me: LEAD, onSaveMarks: async () => undefined, students: [] });
    await drawn();
    expect(screen.queryByTestId('mushaf-save-marks')).toBeNull();
  });
});

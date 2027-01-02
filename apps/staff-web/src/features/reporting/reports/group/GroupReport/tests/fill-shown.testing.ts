import { fireEvent, screen } from '@testing-library/react';
import { t } from '@ab/web-kit';

// Test-only: every required answer of the form on screen (the others are hidden, so by role).
const TEXTS = ['recited', 'newMemorization', 'revision', 'notes', 'homework'] as const;

export function fillShown(text = 'done') {
  fireEvent.click(screen.getByRole('radio', { name: t.enums.attendance.on_time }));
  for (const radio of screen.getAllByRole('radio', { name: t.enums.grade.excellent })) {
    fireEvent.click(radio);
  }
  for (const key of TEXTS) {
    const box = screen.getByRole('textbox', { name: t.reports[key] });
    fireEvent.change(box, { target: { value: text } });
  }
}

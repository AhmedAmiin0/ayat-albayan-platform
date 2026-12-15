import { fireEvent, screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { CHAT_PHONE, row } from './group';

// Test-only steps of the group-lesson screen tests (the jest.mock calls stay in each test file).

/** The child already on file for the chat's number, as 409 duplicate_student names them. */
export const KEPT_ID = 'c1000000-0000-4000-8000-000000000009';

export const duplicate = new ApiError(409, {
  code: 'duplicate_student',
  message: 'duplicate_student',
  guardian_id: 'g1',
  candidates: [{ id: KEPT_ID, code: 'AB-0100', name: 'يوسف', status: 'active' }],
});

/** GET /students for any search: a sibling of the chat's family, then another family's child. */
export function studentsAnswer(chatPhone = CHAT_PHONE) {
  const sibling = row({ id: 'd1000000-0000-4000-8000-000000000001', name: 'سارة', guardian_phone: chatPhone });
  const items = [sibling, row()];
  return { items, total: items.length, page: 1, pageSize: 25 };
}

export const isStudentsRead = (path: string) => path.startsWith('/students?');

/** Searches the group's students and adds Sami (another family) to the lesson. */
export async function addSami() {
  const field = await screen.findByLabelText(t.booking.searchStudents);
  await fireEvent.changeText(field, 'سا');
  await fireEvent(field, 'submitEditing');
  const name = `${t.booking.addToLesson} — سامي`;
  await fireEvent.press(await screen.findByRole('button', { name }));
}

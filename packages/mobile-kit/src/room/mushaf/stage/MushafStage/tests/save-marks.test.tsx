import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { clearStages, LEAD, openStage, word } from '../../../testing/mushaf-stage.fixture';

afterEach(clearStages);

const M = t.mushaf.marks;
const saveButton = () => screen.getByRole('button', { name: M.save });

describe('the teacher saves the marks to the lesson report', () => {
  it('nothing to save before a mark; then one batch for the only student', async () => {
    const onSaveMarks = jest.fn(async () => undefined);
    await openStage({ me: LEAD, onSaveMarks });
    await word('1:1:1');
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(await word('1:2:2'));
    await fireEvent.press(saveButton());
    expect(onSaveMarks).toHaveBeenCalledWith({
      studentId: 's-1',
      marks: [{ word: '1:2:2', kind: 'mistake', ayah: '1:2' }],
    });
    await waitFor(() => expect(screen.getByText(M.saved)).toBeTruthy());
  });

  it('a failed save says so', async () => {
    await openStage({ me: LEAD, onSaveMarks: async () => Promise.reject(new Error('down')) });
    await fireEvent.press(await word('1:2:2'));
    await fireEvent.press(saveButton());
    await waitFor(() => expect(screen.getByText(M.failed)).toBeTruthy());
  });

  it('a group lesson asks whose report first', async () => {
    const onSaveMarks = jest.fn(async () => undefined);
    const students = [
      { id: 's-1', name: 'سارة' },
      { id: 's-2', name: 'مريم' },
    ];
    await openStage({ me: LEAD, onSaveMarks, students });
    await fireEvent.press(await word('1:2:2'));
    expect(saveButton().props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(screen.getByRole('radio', { name: 'مريم' }));
    await fireEvent.press(saveButton());
    expect(onSaveMarks).toHaveBeenCalledWith(expect.objectContaining({ studentId: 's-2' }));
  });

  it('without a save (an admin’s visit) there is no button', async () => {
    await openStage({ me: LEAD });
    await word('1:1:1');
    expect(screen.queryByRole('button', { name: M.save })).toBeNull();
  });
});

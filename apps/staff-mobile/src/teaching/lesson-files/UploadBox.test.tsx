import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { pickFile } from './pick-file';
import { UploadBox } from './UploadBox';

jest.mock('./pick-file', () => ({
  ...jest.requireActual('./pick-file'),
  pickFile: jest.fn(),
}));

const F = t.lessonFiles;

test('a file the phone cannot read says so; backing out of the next pick clears it', async () => {
  jest.mocked(pickFile).mockRejectedValueOnce(new Error('unreadable')).mockResolvedValueOnce(null);
  await renderWithQuery(<UploadBox lessonId="l1" />);
  const document = screen.getByRole('button', { name: F.sources.document });
  await fireEvent.press(document);
  expect(await screen.findByText(F.uploadFailed)).toBeOnTheScreen();
  await fireEvent.press(document);
  await waitFor(() => expect(screen.queryByText(F.uploadFailed)).toBeNull());
});

import { createVideoStore } from '@ab/client-core/video';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { VideoShareButton } from '../VideoShareButton';

const V = t.classroom.video;
const teacher = () => createVideoStore({ identity: 't', role: 'teacher' }, () => 0);

test('hidden while the switch is off, and for a student without permission', async () => {
  await render(<VideoShareButton room={{ video: teacher(), open: false, enabled: false }} />);
  expect(screen.queryByRole('button', { name: V.share })).toBeNull();
  const guest = createVideoStore({ identity: 'g', role: 'guest' }, () => 0);
  await screen.rerender(<VideoShareButton room={{ video: guest, open: false, enabled: true }} />);
  expect(screen.queryByRole('button', { name: V.share })).toBeNull();
});

test('a pasted link with spaces plays for everyone; javascript: is refused', async () => {
  const video = teacher();
  await render(<VideoShareButton room={{ video, open: false, enabled: true }} />);
  await fireEvent.press(screen.getByRole('button', { name: V.share }));
  const box = screen.getByTestId('video-link');
  await fireEvent.changeText(box, 'javascript:alert(1)');
  expect(screen.queryByText(V.unsupported)).toBeNull();
  await fireEvent(box, 'blur');
  expect(screen.getByText(V.unsupported)).toBeTruthy();
  await fireEvent.changeText(box, '  https://cdn.example.com/a.mp4 ');
  expect(screen.getByTestId('video-preview')).toHaveTextContent(
    V.previewDirect.replace('{host}', 'cdn.example.com'),
  );
  await fireEvent.press(screen.getByRole('button', { name: V.start }));
  expect(video.state.getState().source).toEqual({ k: 'url', u: 'https://cdn.example.com/a.mp4' });
});

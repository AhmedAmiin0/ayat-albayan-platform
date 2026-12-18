import { createVideoStore } from '@ab/client-core/video';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { VideoPermSwitch } from '../VideoPermSwitch';

const V = t.classroom.video;

test('the teacher allows the students, «لكل الطلاب» in a group lesson', async () => {
  const video = createVideoStore({ identity: 't', role: 'teacher' }, () => 0);
  await render(<VideoPermSwitch room={{ video, open: false, enabled: true }} group />);
  expect(screen.getByText(V.permAll)).toBeTruthy();
  await fireEvent(screen.getByRole('switch', { name: V.perm }), 'valueChange', true);
  expect(video.state.getState().studentPerm).toBe(true);
});

test('nobody but a leader sees it', async () => {
  const video = createVideoStore({ identity: 'g', role: 'guardian' }, () => 0);
  await render(<VideoPermSwitch room={{ video, open: false, enabled: true }} group={false} />);
  expect(screen.queryByText(V.perm)).toBeNull();
});

import { createVideoStore } from '@ab/client-core/video';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { VideoPermSwitch } from '@ab/web-kit/classroom/room/video/VideoPermSwitch/VideoPermSwitch';

const V = t.classroom.video;

describe('VideoPermSwitch', () => {
  it('lets the teacher allow the students, and says «لكل الطلاب» in a group lesson', () => {
    const video = createVideoStore({ identity: 't', role: 'teacher' }, () => 0);
    render(<VideoPermSwitch room={{ video, open: false, enabled: true }} group />);
    expect(screen.getByText(V.permAll)).toBeTruthy();
    fireEvent.click(screen.getByTestId('video-perm'));
    expect(video.state.getState().studentPerm).toBe(true);
  });

  it('is hidden for anyone but a leader, and while the switch is off', () => {
    const guest = createVideoStore({ identity: 'g', role: 'guest' }, () => 0);
    const { rerender } = render(
      <VideoPermSwitch room={{ video: guest, open: false, enabled: true }} group={false} />,
    );
    expect(screen.queryByTestId('video-perm')).toBeNull();
    const admin = createVideoStore({ identity: 'a', role: 'admin' }, () => 0);
    rerender(
      <VideoPermSwitch room={{ video: admin, open: false, enabled: false }} group={false} />,
    );
    expect(screen.queryByTestId('video-perm')).toBeNull();
  });
});

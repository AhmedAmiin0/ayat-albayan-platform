import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { MediaDevice } from '@ab/web-kit/classroom/room/components/room-types';
import { ClosedByStaff } from '@ab/web-kit/classroom/room/device-trouble';

const C = t.classroom;

function open(staffClosed: readonly MediaDevice[]) {
  const room = {
    staffClosed,
    forgetStaffClosed: vi.fn(),
    toggleMic: vi.fn(),
    toggleCamera: vi.fn(),
  };
  render(<ClosedByStaff room={room} />);
  return room;
}

describe('ClosedByStaff', () => {
  it('draws nothing while the staff closed nothing', () => {
    open([]);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    { device: 'mic', line: C.mute.byStaff, name: C.micOn, press: 'toggleMic' },
    { device: 'cam', line: C.mute.camByStaff, name: C.camOn, press: 'toggleCamera' },
  ] as const)(
    '$device: who closed it, and the press that opens it',
    ({ device, line, name, press }) => {
      const room = open([device]);
      const notice = screen.getByRole('alert');
      expect(notice.textContent).toContain(line);
      fireEvent.click(within(notice).getByRole('button', { name }));
      expect(room[press]).toHaveBeenCalledOnce();
      fireEvent.click(within(notice).getByRole('button', { name: t.common.close }));
      expect(room.forgetStaffClosed).toHaveBeenCalledExactlyOnceWith(device);
    },
  );

  it('keeps its two buttons together beside the line, so none drops to a row of its own', () => {
    open(['mic']);
    const notice = screen.getByRole('alert');
    const [pressed, closed] = within(notice)
      .getAllByRole('button')
      .map((button) => button.parentElement);
    expect(pressed).toBe(closed);
    expect(pressed?.textContent).not.toContain(C.mute.byStaff);
  });
});

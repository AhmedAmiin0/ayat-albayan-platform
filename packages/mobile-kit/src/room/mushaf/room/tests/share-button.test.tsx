import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { fromTeacher, liveRoom, mushafSent } from '../../testing/share-room.fixture';

const S = t.mushaf.share;
const share = () => screen.queryByRole('button', { name: S.start });

describe('the share button of the shared mushaf page on the phone', () => {
  it('the teacher shares the page for everyone, the page takes the videos’ place, and stops', async () => {
    const p = await liveRoom({ role: 'teacher' });
    await fireEvent.press(screen.getByRole('button', { name: S.start }));
    expect(await screen.findByTestId('mushaf-stage')).toBeTruthy();
    const on = screen.getByRole('button', { name: S.on });
    expect(on.props.accessibilityState).toMatchObject({ selected: true });
    await fireEvent.press(on);
    expect(screen.queryByTestId('mushaf-stage')).toBeNull();
    const opens = mushafSent(p).filter((m) => (m as { t: string }).t === 'open');
    expect(opens).toEqual([
      { t: 'open', on: true, p: 1 },
      { t: 'open', on: false, p: 1 },
    ]);
  });

  it('an admin may share too', async () => {
    await liveRoom({ role: 'admin' });
    expect(share()).toBeTruthy();
  });

  it('is hidden while the admin switch is off', async () => {
    await liveRoom({ role: 'teacher', enabled: false });
    expect(screen.getByRole('button', { name: t.mobileRoom.controls.leave })).toBeTruthy();
    expect(share()).toBeNull();
  });

  it('a Google Meet lesson never shows it, switch on', async () => {
    await liveRoom({ role: 'teacher', meet: true });
    expect(share()).toBeNull();
  });

  it('a student, a guardian and an assistant never get it', async () => {
    for (const role of ['guest', 'guardian', 'assistant'] as const) {
      const view = await liveRoom({ role });
      expect(share()).toBeNull();
      expect(view.client.sendData).toHaveBeenCalled();
      await screen.unmount();
    }
  });

  it('a student asks for the page and follows the teacher’s share', async () => {
    const p = await liveRoom({ role: 'guest' });
    expect(mushafSent(p)).toEqual([{ t: 'sync-request' }]);
    await fromTeacher(p, { t: 'open', on: true, p: 2 });
    expect(await screen.findByRole('header', { name: 'سورة البقرة' })).toBeTruthy();
    await fromTeacher(p, { t: 'open', on: false, p: 2 });
    expect(screen.queryByTestId('mushaf-stage')).toBeNull();
  });

  it('a guardian watches the shared page; a student cannot open it for anyone', async () => {
    const p = await liveRoom({ role: 'guardian' });
    const bytes = new TextEncoder().encode(JSON.stringify({ t: 'open', on: true, p: 2 }));
    const student = { identity: 'guest-7', role: 'guest' as const };
    await fromTeacher(p, { t: 'mark', w: '2:2:1', k: 'note' });
    p.client.deliver({ bytes, topic: 'mushaf', from: student });
    expect(screen.queryByTestId('mushaf-stage')).toBeNull();
    await fromTeacher(p, { t: 'open', on: true, p: 2 });
    expect(await screen.findByTestId('mushaf-watch-status')).toBeTruthy();
  });
});

import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ar from '@ab/shared/i18n/ar.json';
import en from '@ab/shared/i18n/en.json';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  mushafFrom,
  mushafSent,
  openMushafRoom,
  TEACHER,
} from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-room.fixture';

const share = () => screen.queryByTestId('mushaf-share');

describe('the share button of the shared mushaf page', () => {
  it('the teacher shares the page for everyone and stops again', async () => {
    const { client } = openMushafRoom({ role: 'teacher' });
    const button = screen.getByRole('button', { name: t.mushaf.share.start });
    expect(button.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(button);
    expect(await screen.findByTestId('mushaf-stage')).toBeTruthy();
    expect(share()?.getAttribute('aria-pressed')).toBe('true');
    expect(share()?.textContent).toContain(t.mushaf.share.on);
    fireEvent.click(screen.getByRole('button', { name: t.mushaf.share.on }));
    expect(screen.queryByTestId('mushaf-stage')).toBeNull();
    const opens = mushafSent(client).filter((x) => x.msg?.t === 'open');
    expect(opens.map((x) => x.msg)).toEqual([
      { t: 'open', on: true, p: 1 },
      { t: 'open', on: false, p: 1 },
    ]);
  });

  it('while shared its words say that a tap stops it', () => {
    expect(ar.mushaf.share.on).toBe('إيقاف مشاركة المصحف');
    expect(en.mushaf.share.on).toBe('Stop sharing the mushaf');
  });

  it('an admin may share too', () => {
    openMushafRoom({ role: 'admin' });
    expect(share()).toBeTruthy();
  });

  it('is hidden while the admin switch is off', () => {
    openMushafRoom({ role: 'teacher', mushaf: { enabled: false } });
    expect(screen.getByRole('toolbar', { name: t.classroom.controls })).toBeTruthy();
    expect(share()).toBeNull();
  });

  it('a Meet lesson never shows it, switch on', () => {
    openMushafRoom({ role: 'teacher', meet: true });
    expect(share()).toBeNull();
  });

  it('a student, an assistant and a salesperson never get it', () => {
    for (const role of ['guest', 'assistant', 'sales'] as const) {
      const { view } = openMushafRoom({ role });
      expect(share()).toBeNull();
      view.unmount();
    }
  });

  it('a student follows the teacher: the page opens and closes with the share', async () => {
    const { client } = openMushafRoom({ role: 'guest' });
    expect(mushafSent(client)).toEqual([{ msg: { t: 'sync-request' } }]);
    act(() => mushafFrom(client, TEACHER)({ t: 'open', on: true, p: 2 }));
    const stage = await screen.findByTestId('mushaf-stage');
    expect(stage.getAttribute('data-page')).toBe('2');
    act(() => mushafFrom(client, TEACHER)({ t: 'open', on: false, p: 2 }));
    expect(screen.queryByTestId('mushaf-stage')).toBeNull();
  });

  it('a student cannot open the page for anyone', () => {
    const { client } = openMushafRoom({ role: 'guest' });
    act(() => mushafFrom(client, { identity: 's-2', role: 'guest' })({ t: 'open', on: true, p: 2 }));
    expect(screen.queryByTestId('mushaf-stage')).toBeNull();
  });
});

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { tile } from '@ab/web-kit/testing';
import { WaitingStage } from './WaitingStage';

const W = t.roomFlow.waiting;
const attach = () => vi.fn(() => () => undefined);

describe('WaitingStage', () => {
  it('says the lesson has not started, with the page countdown', () => {
    render(<WaitingStage me={undefined} attach={attach()} note={<span>in 5 minutes</span>} />);
    expect(screen.getByRole('region', { name: W.title })).toBeTruthy();
    expect(screen.getByText(W.body)).toBeTruthy();
    expect(screen.getByText('in 5 minutes')).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('says only that it is joining until the room is connected', () => {
    const note = <span>in 5 minutes</span>;
    const { rerender } = render(
      <WaitingStage joining me={undefined} attach={attach()} note={note} />,
    );
    expect(screen.getByRole('status').textContent).toBe(t.classroom.joining);
    expect(screen.queryByText(W.title)).toBeNull();
    expect(screen.queryByText(W.body)).toBeNull();
    rerender(<WaitingStage me={undefined} attach={attach()} note={note} />);
    expect(screen.getByRole('status').textContent).toBe(W.title);
  });

  it("shows one's own camera tile once it is there", () => {
    const me = tile({ key: 'me', name: 'Yusuf', isLocal: true });
    render(<WaitingStage me={me} attach={attach()} />);
    expect(screen.getByRole('list')).toBeTruthy();
  });

  it('lets the person turn the camera while they wait', () => {
    const me = tile({ key: 'me', isLocal: true, hasVideo: true });
    const press = vi.fn();
    render(<WaitingStage me={me} attach={attach()} turn={{ state: 'ready', press }} />);
    fireEvent.click(screen.getByRole('button', { name: t.mobileRoom.controls.switchCamera }));
    expect(press).toHaveBeenCalledOnce();
  });
});

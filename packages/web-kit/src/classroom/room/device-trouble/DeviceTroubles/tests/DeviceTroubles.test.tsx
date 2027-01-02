import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { DeviceTroubles } from '@ab/web-kit/classroom/room/device-trouble/DeviceTroubles';
import type { DeviceTroublesProps } from '@ab/web-kit/classroom/room/device-trouble/DeviceTroubles/DeviceTroubles.types';

const C = t.classroom;
const WHATSAPP =
  'Mozilla/5.0 (Linux; Android 14; SM-A155F; wv) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36 WhatsApp/2.26';
const INSTAGRAM =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 345.0.0.0';
const DENIED = [{ device: 'cam', kind: 'denied' }] as const;
const BUSY = [{ device: 'cam', kind: 'busy' }] as const;

const button = (name: string) => screen.queryByRole('button', { name });
const open = (props: Partial<DeviceTroublesProps>) => {
  const onRetry = vi.fn();
  render(<DeviceTroubles troubles={BUSY} onRetry={onRetry} {...props} />);
  return onRetry;
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('DeviceTroubles', () => {
  it('draws nothing while both devices are fine', () => {
    const { container } = render(<DeviceTroubles troubles={[]} onRetry={vi.fn()} />);
    expect(container.childElementCount).toBe(0);
  });

  it('says a held camera in its own words, with a press to try again', () => {
    const onRetry = open({});
    expect(screen.getByRole('alert').textContent).toBe(C.error.cam_busy);
    fireEvent.click(screen.getByRole('button', { name: C.retry }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(button(C.inApp.openChrome)).toBeNull();
  });

  it('a refused camera and the browser’s own steps are announced as one message', () => {
    open({ troubles: DENIED });
    const said = screen.getByRole('alert').textContent;
    expect(said).toBe(`${C.error.cam_denied}${C.deviceHelp.chrome}`);
    expect(button(C.inApp.copyLink)).toBeNull();
  });

  it('both refused is one message too', () => {
    open({ troubles: [{ device: 'mic', kind: 'denied' }, ...DENIED] });
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getByText(C.error.mic_cam_denied)).toBeTruthy();
  });

  it('refused inside WhatsApp: leaves the room, then opens the page in Chrome', () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(WHATSAPP);
    const order: string[] = [];
    const assign = (url: string) => order.push(url.replace(/#.*/, ''));
    vi.stubGlobal('location', { href: 'https://app.test/meeting/m1', assign });
    open({ troubles: DENIED, onLeave: () => order.push('left') });
    expect(screen.getByText(C.deviceHelp.inApp)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: C.inApp.openChrome }));
    expect(order).toEqual(['left', 'intent://app.test/meeting/m1']);
  });

  it('refused inside an app on an iPhone: the link to take to Safari, as Chrome cannot be opened', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { userAgent: INSTAGRAM, clipboard: { writeText } });
    vi.stubGlobal('location', { href: 'https://app.test/meeting/m1' });
    open({ troubles: DENIED });
    expect(button(C.inApp.openChrome)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: C.inApp.copyLink }));
    expect(await screen.findByText(C.inApp.copied)).toBe(screen.getByRole('status'));
    expect(writeText).toHaveBeenCalledWith('https://app.test/meeting/m1');
  });

  it('a held camera inside an app needs no other browser', () => {
    vi.stubGlobal('navigator', { userAgent: INSTAGRAM });
    open({});
    expect(button(C.inApp.copyLink)).toBeNull();
    expect(button(C.retry)).toBeTruthy();
  });

  it('can be closed where the room offers it', () => {
    const onClose = vi.fn();
    open({ onClose });
    fireEvent.click(screen.getByRole('button', { name: t.common.close }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});

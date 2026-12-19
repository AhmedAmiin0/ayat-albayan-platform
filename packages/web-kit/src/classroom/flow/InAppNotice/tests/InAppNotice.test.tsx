import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { InAppNotice } from '@ab/web-kit/classroom/flow/InAppNotice';
import { chromeIntentUrl } from '@ab/web-kit/classroom/flow/InAppNotice/chrome-intent';

// A link opened from WhatsApp lands in its WebView, which holds the room's sound back.
const ANDROID_WA =
  'Mozilla/5.0 (Linux; Android 14; SM-A546E; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 WhatsApp/2.24.25.78';
const IOS_IG =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 345.0.0.0';
const CHROME =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const HREF = 'https://app.ayatalbayan.com/classroom/l-1';
const button = (name: string) => screen.getByRole('button', { name });

function notice(ua: string, closed = false) {
  const onLeave = vi.fn();
  const onClose = vi.fn();
  const props = { ua, href: HREF, onLeave, onClose };
  const view = render(<InAppNotice {...props} closed={closed} />);
  const rerender = (c: boolean) => view.rerender(<InAppNotice {...props} closed={c} />);
  return { onLeave, onClose, rerender };
}

afterEach(() => vi.unstubAllGlobals());

describe('InAppNotice', () => {
  it('shows nothing in a real browser', () => {
    notice(CHROME);
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('is named briefly and described by its body', () => {
    notice(ANDROID_WA);
    const card = screen.getByRole('complementary', { name: t.classroom.inApp.label });
    expect(card.getAttribute('aria-describedby')).toBeTruthy();
    expect(screen.getByRole('complementary', { description: t.classroom.inApp.body })).toBe(card);
  });

  it('«افتح في Chrome» leaves the room first, then opens the page through a Chrome intent', () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { href: HREF, assign });
    const { onLeave } = notice(ANDROID_WA);
    fireEvent.click(button(t.classroom.inApp.openChrome));
    expect(assign).toHaveBeenCalledExactlyOnceWith(chromeIntentUrl(ANDROID_WA, HREF));
    expect(onLeave).toHaveBeenCalledOnce();
    const [left] = onLeave.mock.invocationCallOrder;
    const [opened] = assign.mock.invocationCallOrder;
    expect(left).toBeLessThan(opened ?? 0);
  });

  it('on iOS offers only the copy, and its status line says the link is copied', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { userAgent: IOS_IG, clipboard: { writeText } });
    notice(IOS_IG);
    expect(screen.getByRole('status').textContent).toBe('');
    expect(screen.queryByRole('button', { name: t.classroom.inApp.openChrome })).toBeNull();
    fireEvent.click(button(t.classroom.inApp.copyLink));
    expect(await screen.findByText(t.classroom.inApp.copied)).toBe(screen.getByRole('status'));
    expect(writeText).toHaveBeenCalledWith(HREF);
    expect(screen.queryByText(HREF)).toBeNull();
  });

  it('with no clipboard, says it could not copy and shows the link to copy by hand', async () => {
    vi.stubGlobal('navigator', { userAgent: ANDROID_WA });
    notice(ANDROID_WA);
    fireEvent.click(button(t.classroom.inApp.copyLink));
    expect(await screen.findByText(t.classroom.inApp.copyFailed)).toBe(screen.getByRole('status'));
    expect(screen.getByText(HREF)).toBeTruthy();
  });

  it('«إغلاق» asks the page to keep it closed, and a closed notice shows nothing', () => {
    const { onClose, rerender } = notice(ANDROID_WA);
    fireEvent.click(button(t.common.close));
    expect(onClose).toHaveBeenCalledOnce();
    rerender(true);
    expect(screen.queryByRole('complementary')).toBeNull();
  });
});

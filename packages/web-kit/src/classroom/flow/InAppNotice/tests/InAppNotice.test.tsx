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

afterEach(() => vi.unstubAllGlobals());

describe('InAppNotice', () => {
  it('shows nothing in a real browser', () => {
    const { container } = render(<InAppNotice ua={CHROME} href={HREF} />);
    expect(container.innerHTML).toBe('');
  });

  it('in an Android in-app browser, «افتح في Chrome» opens the page through a Chrome intent', () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    render(<InAppNotice ua={ANDROID_WA} href={HREF} />);
    expect(screen.getByRole('complementary', { name: t.classroom.inApp.body })).toBeTruthy();
    fireEvent.click(button(t.classroom.inApp.openChrome));
    expect(assign).toHaveBeenCalledExactlyOnceWith(chromeIntentUrl(ANDROID_WA, HREF));
  });

  it('on iOS offers only the copy, and says when the link is copied', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { userAgent: IOS_IG, clipboard: { writeText } });
    render(<InAppNotice ua={IOS_IG} href={HREF} />);
    expect(screen.queryByRole('button', { name: t.classroom.inApp.openChrome })).toBeNull();
    fireEvent.click(button(t.classroom.inApp.copyLink));
    expect(await screen.findByText(t.classroom.inApp.copied)).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith(HREF);
  });

  it('with no clipboard, shows the link to copy by hand', async () => {
    vi.stubGlobal('navigator', { userAgent: ANDROID_WA });
    render(<InAppNotice ua={ANDROID_WA} href={HREF} />);
    fireEvent.click(button(t.classroom.inApp.copyLink));
    expect(await screen.findByText(HREF)).toBeTruthy();
    expect(screen.queryByText(t.classroom.inApp.copied)).toBeNull();
  });

  it('«إغلاق» puts it away and leaves the page as it was', () => {
    render(<InAppNotice ua={ANDROID_WA} href={HREF} />);
    fireEvent.click(button(t.common.close));
    expect(screen.queryByText(t.classroom.inApp.body)).toBeNull();
  });
});

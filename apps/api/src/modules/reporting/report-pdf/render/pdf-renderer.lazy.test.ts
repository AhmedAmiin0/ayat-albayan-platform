import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { PdfRenderer } from './pdf-renderer';

// e-lazy-4: playwright-core (≈ 250 ms and ≈ 80 MB to load) is required on the first report PDF,
// not at API boot. The browser behaviour stays as it was: one browser reused across renders, a
// fresh context per report, and a failed launch retried on the next render.

const loaded = vi.hoisted(() => ({ count: 0 }));
const launch = vi.hoisted(() => vi.fn());

vi.mock('playwright-core', () => {
  loaded.count += 1;
  return { chromium: { launch } };
});

function fakeBrowser() {
  const page = {
    setContent: vi.fn(),
    evaluate: vi.fn(),
    pdf: vi.fn(async () => new Uint8Array([37, 80, 68, 70])),
  };
  const context = { newPage: vi.fn(async () => page), close: vi.fn(async () => undefined) };
  return {
    newContext: vi.fn(async () => context),
    on: vi.fn(),
    close: vi.fn(async () => undefined),
    context,
    page,
  };
}

describe('PdfRenderer loads Chromium on the first report', () => {
  beforeEach(() => launch.mockReset());

  it('importing and creating the renderer loads nothing; the first render loads it once and reuses the browser', async () => {
    const renderer = new PdfRenderer();
    expect(loaded.count).toBe(0);
    const browser = fakeBrowser();
    launch.mockResolvedValue(browser);
    await renderer.render('<p>1</p>');
    await renderer.render('<p>2</p>');
    expect(loaded.count).toBe(1);
    expect(launch).toHaveBeenCalledTimes(1);
    // Without the second one Playwright closes the browser at SIGTERM, under the paper in hand.
    expect(launch).toHaveBeenCalledWith({ headless: true, handleSIGTERM: false });
    expect(browser.newContext).toHaveBeenCalledTimes(2);
    expect(browser.context.close).toHaveBeenCalledTimes(2);
    await renderer.close();
    expect(browser.close).toHaveBeenCalledTimes(1);
  });

  it('a new browser after 20 prints, never while another print is in it', async () => {
    const renderer = new PdfRenderer();
    const [first, second] = [fakeBrowser(), fakeBrowser()];
    launch.mockResolvedValueOnce(first).mockResolvedValueOnce(second);
    for (let n = 1; n < 20; n += 1) await renderer.render('<p>1</p>');
    let printed = (_pdf: Uint8Array<ArrayBuffer>): void => undefined;
    first.page.pdf.mockReturnValueOnce(new Promise((resolve) => (printed = resolve)));
    const slow = renderer.render('<p>20</p>');
    await renderer.render('<p>21</p>');
    expect(first.close).not.toHaveBeenCalled();
    printed(new Uint8Array([37]));
    await slow;
    expect(first.close).toHaveBeenCalledTimes(1);
    await renderer.render('<p>22</p>');
    expect(second.newContext).toHaveBeenCalledTimes(1);
    expect(second.close).not.toHaveBeenCalled();
  });

  it('a browser that never closes does not hold back the paper that is ready', async () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    const renderer = new PdfRenderer();
    const stuck = fakeBrowser();
    stuck.close.mockReturnValue(new Promise(() => undefined));
    launch.mockResolvedValueOnce(stuck).mockResolvedValueOnce(fakeBrowser());
    for (let n = 1; n < 20; n += 1) await renderer.render('<p>1</p>');
    const last = renderer.render('<p>20</p>');
    await vi.advanceTimersByTimeAsync(5_000);
    await expect(last).resolves.toBeInstanceOf(Uint8Array);
    await expect(renderer.render('<p>21</p>')).resolves.toBeInstanceOf(Uint8Array);
    expect(launch).toHaveBeenCalledTimes(2);
  });

  it('a browser that broke while it closed does not take the paper that is ready with it', async () => {
    const renderer = new PdfRenderer();
    const broken = fakeBrowser();
    broken.close.mockRejectedValue(new Error('gone'));
    launch.mockResolvedValue(broken);
    for (let n = 1; n < 20; n += 1) await renderer.render('<p>1</p>');
    await expect(renderer.render('<p>20</p>')).resolves.toBeInstanceOf(Uint8Array);
    await renderer.render('<p>21</p>');
    await expect(renderer.close()).resolves.toBeUndefined();
  });

  it('freeing a browser that never closes ends, and the next paper gets a new one', async () => {
    vi.useFakeTimers();
    onTestFinished(() => void vi.useRealTimers());
    const renderer = new PdfRenderer();
    const stuck = fakeBrowser();
    stuck.close.mockReturnValue(new Promise(() => undefined));
    launch.mockResolvedValueOnce(stuck).mockResolvedValueOnce(fakeBrowser());
    await renderer.render('<p>1</p>');
    const freed = vi.fn();
    void renderer.close().then(freed);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(freed).toHaveBeenCalledTimes(1);
    await expect(renderer.render('<p>2</p>')).resolves.toBeInstanceOf(Uint8Array);
    expect(launch).toHaveBeenCalledTimes(2);
  });

  it('a failed launch is retried on the next render', async () => {
    const renderer = new PdfRenderer();
    launch.mockRejectedValueOnce(new Error('no browser')).mockResolvedValueOnce(fakeBrowser());
    await expect(renderer.render('<p>1</p>')).rejects.toThrow('no browser');
    await expect(renderer.render('<p>2</p>')).resolves.toBeInstanceOf(Uint8Array);
    expect(launch).toHaveBeenCalledTimes(2);
  });
});

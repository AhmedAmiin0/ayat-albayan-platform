import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import type { Browser } from 'playwright-core';
import { sleep } from '@/common/infra/cache/sleep';
import { footerTemplate, pageCount } from './pdf-pages';

/** Chromium's memory grows with every print, and a full queue leaves it no idle moment. */
const PRINTS_PER_BROWSER = 20;
/** Nobody waits longer than this for a browser to go: one that hangs would stop all printing. */
const CLOSING_MS = 5_000;
const A4 = { format: 'A4', printBackground: true, preferCSSPageSize: true } as const;

/**
 * playwright-core (≈ 250 ms and ≈ 80 MB to load) is required on the first report, not at boot. Its
 * own SIGTERM handler would close the browser under the paper in hand, which then costs a try:
 * onApplicationShutdown closes it, and the process's exit kills one that is left.
 */
async function launchChromium(): Promise<Browser> {
  const { chromium } = await import('playwright-core');
  return chromium.launch({ headless: true, handleSIGTERM: false });
}

interface PrintJob {
  html: string;
  footer: string | undefined;
}

/**
 * HTML → A4 PDF with headless Chromium (docs/07 §13). playwright-core is pinned to the version
 * whose browser the e2e suite installs; the Docker image installs the same build
 * (PLAYWRIGHT_BROWSERS_PATH). One browser until the queue is empty, a fresh context per report.
 */
@Injectable()
export class PdfRenderer implements OnApplicationShutdown {
  private browser: Promise<Browser> | null = null;
  private printed = 0;
  private printing = 0;

  /**
   * One A4 page as designed; a report that runs longer is printed again with `footer` (ASCII,
   * footerLabel) and «n / total» on every page (pdf-pages.ts).
   */
  async render(html: string, footer?: string): Promise<Uint8Array> {
    this.printing += 1;
    try {
      return await this.print(await this.open(), { html, footer });
    } finally {
      this.printing -= 1;
      this.printed += 1;
      await this.renew();
    }
  }

  private async print(browser: Browser, { html, footer }: PrintJob): Promise<Uint8Array> {
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      await page.setContent(html, { waitUntil: 'load' });
      // Never print with a fallback font: the faces are font-display:block data URIs.
      await page.evaluate('document.fonts.ready.then(() => true)');
      const pdf = await page.pdf(A4);
      if (!footer || pageCount(pdf) <= 1) return pdf;
      return await page.pdf({
        ...A4,
        displayHeaderFooter: true,
        headerTemplate: '<span></span>',
        footerTemplate: footerTemplate(footer),
      });
    } finally {
      await context.close();
    }
  }

  private async renew(): Promise<void> {
    if (this.printing > 0 || this.printed < PRINTS_PER_BROWSER) return;
    await this.close();
  }

  /** Frees the browser when the queue is empty (a few reports a day do not need it resident). */
  async close(): Promise<void> {
    const pending = this.browser;
    this.browser = null;
    this.printed = 0;
    if (!pending) return;
    const gone = pending.then((browser) => browser.close()).catch(() => undefined);
    await Promise.race([gone, sleep(CLOSING_MS)]);
  }

  /** The last hook of a stop: before it, the paper in hand may still end. */
  onApplicationShutdown(): Promise<void> {
    return this.close();
  }

  private open(): Promise<Browser> {
    if (!this.browser) {
      const launching = launchChromium().then((b) => {
        b.on('disconnected', () => {
          if (this.browser === launching) this.browser = null;
        });
        return b;
      });
      launching.catch(() => {
        if (this.browser === launching) this.browser = null;
      });
      this.browser = launching;
    }
    return this.browser;
  }
}

import type { Page, Request } from '@playwright/test';

/** What one page load did, read back by expectVisibleOrDescribe when its target never shows. */
export interface PageWatch {
  page: Page;
  errors: string[];
  console: string[];
  pending: Map<Request, number>;
  /** Requests that failed, with the browser's reason, and answers of 400 or more. */
  failed: string[];
  /** Main frame navigations, load events, crashes and boot requests (asked, answered), in order. */
  timeline: string[];
  stop: () => void;
}

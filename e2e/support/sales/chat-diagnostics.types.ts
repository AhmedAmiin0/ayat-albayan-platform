import type { Page, Request } from '@playwright/test';

/** What one page load did, read back by expectVisibleOrDescribe when its target never shows. */
export interface PageWatch {
  page: Page;
  errors: string[];
  console: string[];
  pending: Map<Request, number>;
  stop: () => void;
}

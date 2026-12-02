import { describe, expect, it } from 'vitest';
import { hasServiceWorker } from '@ab/web-kit/push/web-push-support/web-push-support';

const browser = (nav: object) => ({ navigator: nav }) as unknown as Window;

describe('hasServiceWorker', () => {
  it('is true when the navigator exposes a service worker container', () => {
    expect(hasServiceWorker(browser({ serviceWorker: {} }))).toBe(true);
  });

  it('is false outside a secure context, where the property is missing', () => {
    expect(hasServiceWorker(browser({}))).toBe(false);
  });
});

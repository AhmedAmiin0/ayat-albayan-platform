import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInThisContext } from 'node:vm';
import { afterEach, describe, expect, it } from 'vitest';

// vitest runs from apps/staff-web
const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
const page = new DOMParser().parseFromString(html, 'text/html');
const scripts = [...page.querySelectorAll('script:not([src])')].map((s) => s.textContent);

/** Loads the page shell as a first paint would: the root markup, then its inline scripts. */
function boot(saved: string | null): void {
  localStorage.clear();
  if (saved !== null) localStorage.setItem('ab.locale', saved);
  document.documentElement.lang = 'ar';
  document.documentElement.dir = 'rtl';
  document.body.innerHTML = page.body.innerHTML.replace(/<script[\s\S]*?<\/script>/g, '');
  for (const code of scripts) runInThisContext(code);
}

const splash = () => document.querySelector('#root [role="status"]');

describe('the splash before the app paints (docs/65 UX-2)', () => {
  afterEach(() => localStorage.clear());

  it('follows a saved English choice: English words, left to right', () => {
    boot('en');
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(splash()?.textContent.trim()).toBe('Ayat Al-Bayan Academy · Loading…');
  });

  it('stays Arabic, right to left, with nothing saved', () => {
    boot(null);
    expect(document.documentElement.dir).toBe('rtl');
    expect(splash()?.textContent.trim()).toBe('أكاديمية آيات البيان · جارٍ التحميل…');
  });

  it('treats an unknown saved value as the Arabic default', () => {
    boot('fr');
    expect(document.documentElement.lang).toBe('ar');
    expect(splash()?.textContent.trim()).toBe('أكاديمية آيات البيان · جارٍ التحميل…');
  });
});

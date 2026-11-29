import { describe, expect, it } from 'vitest';
import {
  apiSearchOf,
  withPage,
  withSection,
  withText,
} from '@/features/platform/translations/TranslationsPage/translations-url';

describe('translations URL view (UX-R2-16)', () => {
  it('the API search fills the defaults: every section, page 1', () => {
    expect(apiSearchOf({}, '')).toEqual({ search: '', section: '', page: 1 });
    expect(apiSearchOf({ q: 'typed', section: 'nav', page: 3 }, 'typ')).toEqual({
      search: 'typ',
      section: 'nav',
      page: 3,
    });
  });

  it('a new search or section goes back to page 1; empty leaves the URL', () => {
    expect(withText({ section: 'nav', page: 4 }, 'x')).toEqual({
      section: 'nav',
      q: 'x',
      page: undefined,
    });
    expect(withText({ q: 'x' }, '')).toEqual({ q: undefined, page: undefined });
    expect(withSection({ q: 'x', page: 2 }, 'nav')).toEqual({
      q: 'x',
      section: 'nav',
      page: undefined,
    });
    expect(withSection({ section: 'nav' }, '')).toEqual({ section: undefined, page: undefined });
  });

  it('page 1 has no ?page=; later pages keep it', () => {
    expect(withPage({ q: 'x' }, 1)).toEqual({ q: 'x', page: undefined });
    expect(withPage({}, 3)).toEqual({ page: 3 });
  });
});

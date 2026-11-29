import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { answerHub, renderHub } from './hub-test-utils';
import { SettingsHub } from './SettingsHub';

const apiFetch = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({ ...(await orig<object>()), apiFetch }));

const arbitraryIn = (el: Element) => [...el.classList].filter((c) => c.includes('['));

describe('SettingsHub uses type and size tokens only (UX-R2-93)', () => {
  afterEach(() => apiFetch.mockReset());

  it('the search block has no arbitrary width (the kit input inside is the kit’s own)', () => {
    answerHub(apiFetch, {});
    renderHub(<SettingsHub />);
    expect(arbitraryIn(screen.getByRole('search'))).toEqual([]);
  });

  it('each destination’s description uses the type scale', () => {
    answerHub(apiFetch, {});
    renderHub(<SettingsHub />);
    const desc = screen.getByText(t.settingsHub.desc.values);
    expect(arbitraryIn(desc)).toEqual([]);
    expect(desc.className).toContain('text-xs');
  });
});

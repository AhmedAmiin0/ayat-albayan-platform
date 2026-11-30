import { catalogueViews } from '@ab/shared';
import { SETTING_DEFAULTS } from '@ab/settings';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderCommunications } from '@/features/platform/settings/pages/testing/communications-test-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const p = t.settingsPages;
const s = t.templates.settings;
const tab = (name: string) => screen.getByRole('tab', { name });
const CATALOGUE = {
  entries: catalogueViews({
    settings: SETTING_DEFAULTS,
    gateReason: 'switch_off',
    templates: new Map(),
  }),
  lines: [],
};

afterEach(() => apiFetch.mockReset());

describe('«التواصل» (/admin/settings/communications)', () => {
  it('one title, the way back to «الإعدادات», and the sending state in the head', async () => {
    renderCommunications({ read: apiFetch });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(p.communications);
    const crumbs = screen.getByRole('navigation', { name: p.crumbs });
    expect(
      within(crumbs).getByRole('link', { name: t.settings.title }).getAttribute('href'),
    ).toMatch(/^\/admin\/settings\??$/);
    const state = await screen.findByRole('group', { name: p.sendingNow });
    expect(state.textContent).toBe(p.sendingState.replace('{state}', s.off));
  });

  it('six tabs, «نظرة عامة» first and selected: the switches, nothing of the other tabs', async () => {
    renderCommunications({ read: apiFetch });
    const tabs = within(screen.getByRole('tablist', { name: p.tabs })).getAllByRole('tab');
    const ct = p.communicationsTabs;
    expect(tabs.map((x) => x.textContent)).toEqual([
      ct.overview,
      ct.numbers,
      t.notificationRules.tabLabel,
      ct.templates,
      ct.savedReplies,
      ct.safety,
    ]);
    expect(tab(ct.overview).getAttribute('aria-selected')).toBe('true');
    expect(await screen.findByRole('button', { name: s.enableTitle })).toBeTruthy();
    expect(screen.getByText(s.autoMessages)).toBeTruthy();
    expect(screen.getByRole('tabpanel', { name: ct.overview })).toBeTruthy();
    expect(screen.queryByRole('region', { name: t.notificationRules.title })).toBeNull();
    expect(screen.queryByText(s.feedbackMode)).toBeNull();
    expect(screen.queryByRole('heading', { name: t.templates.title })).toBeNull();
    expect(screen.queryByRole('tab', { name: ct.timing })).toBeNull();
    expect(screen.queryByLabelText(t.settings.reminderLookaheadHours)).toBeNull();
  });

  it('«الإشعارات» (tab value catalogue): the catalogue (guardian first, report_ready in view), no timing form', async () => {
    renderCommunications({ read: apiFetch, catalogue: CATALOGUE });
    fireEvent.click(tab(t.notificationRules.tabLabel));
    const region = await screen.findByRole('region', { name: t.notificationRules.title });
    await within(region).findByText(t.notificationCatalogue.entries.report_ready.name);
    expect(region.querySelector('[data-key="report_ready"]')).toBeTruthy();
    expect(screen.queryByLabelText(s.followUpHours)).toBeNull();
    expect(screen.queryByRole('button', { name: t.common.save })).toBeNull();
  });

  it('?audience= (a «ماذا يُرسل الآن» row) opens «الإشعارات» on that audience', async () => {
    renderCommunications({
      read: apiFetch,
      catalogue: CATALOGUE,
      tab: 'catalogue',
      audience: 'teacher',
    });
    await screen.findByRole('region', { name: t.notificationRules.title });
    const audience = t.notificationCatalogue.audience;
    const selected = await screen.findByRole('tab', {
      name: new RegExp(audience.teacher),
      selected: true,
    });
    expect(selected).toBeTruthy();
    expect(
      screen
        .getByRole('tab', { name: new RegExp(audience.guardian) })
        .getAttribute('aria-selected'),
    ).toBe('false');
  });

  it('«الأرقام»: the numbers and the WhatsApp lines', async () => {
    renderCommunications({ read: apiFetch, tab: 'numbers' });
    expect(await screen.findByRole('heading', { name: t.numbers.title })).toBeTruthy();
    expect(screen.getByRole('heading', { name: s.lines.title })).toBeTruthy();
    expect(screen.getByRole('button', { name: s.lines.check })).toBeTruthy();
    expect(screen.queryByRole('button', { name: s.enableTitle })).toBeNull();
    // Legacy line rows are still read while comms_source is legacy.
    const legacy = screen
      .getByText(t.communicationsHub.linesLegacyTitle, { selector: 'summary' })
      .closest('details');
    expect(legacy?.open).toBe(false);
  });

  it('«القوالب»: the templates per number, and the sending state still in the head', async () => {
    renderCommunications({ read: apiFetch, tab: 'templates' });
    expect(await screen.findByRole('heading', { name: t.templates.title })).toBeTruthy();
    expect(await screen.findAllByTestId('template-line')).toHaveLength(2);
    expect(screen.getByRole('group', { name: p.sendingNow })).toBeTruthy();
  });

  it('no role=status at rest on any tab', async () => {
    renderCommunications({ read: apiFetch });
    await screen.findByRole('button', { name: s.enableTitle });
    for (const name of [
      p.communicationsTabs.numbers,
      t.notificationRules.tabLabel,
      p.communicationsTabs.templates,
      p.communicationsTabs.safety,
    ]) {
      fireEvent.click(tab(name));
      expect(screen.queryAllByRole('status')).toHaveLength(0);
    }
  });
});

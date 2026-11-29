import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { t } from '@ab/web-kit';
import { useIntegrationDrafts } from './drafts';
import { LEGACY_LINE_GROUPS, SAFETY_GROUPS } from './integration-places';
import { integrationItems } from './integrations.fixture';
import { IntegrationsPanel } from './IntegrationsPanel';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const s = t.integrations;

function TwoTabs() {
  const drafts = useIntegrationDrafts();
  return (
    <>
      <IntegrationsPanel
        query=""
        onSaved={vi.fn()}
        groups={LEGACY_LINE_GROUPS}
        title="numbers"
        drafts={drafts}
      />
      <IntegrationsPanel
        query=""
        onSaved={vi.fn()}
        groups={SAFETY_GROUPS}
        title="safety"
        drafts={drafts}
      />
      <output aria-label="held">{drafts.keys.join(',')}</output>
    </>
  );
}

const panel = (title: string) => {
  const section = screen.getByRole('heading', { name: title }).closest('section');
  if (!section) throw new Error(`no section ${title}`);
  return within(section);
};

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

// Panels that share one holder (the communications tabs) save only their own keys, so a save in
// one must keep the other's unsaved edits and the leave guard must still name them.
it('saving one panel keeps the unsaved drafts of another panel on the same holder', async () => {
  routeFetch(apiFetch, [['/settings/integrations', integrationItems()]]);
  renderWithClient(<TwoTabs />);
  await screen.findAllByRole('button', { name: s.saveValues });
  fireEvent.change(panel('numbers').getByLabelText(s.keys.WA_WABA_ID.label), {
    target: { value: 'new-waba' },
  });
  fireEvent.change(panel('safety').getByLabelText(s.keys.KAPSO_API_BASE.label), {
    target: { value: 'https://kapso.example' },
  });
  expect(screen.getByLabelText('held').textContent).toBe('WA_WABA_ID,KAPSO_API_BASE');
  const saved = integrationItems().map((i) =>
    i.key === 'KAPSO_API_BASE'
      ? { ...i, value: 'https://kapso.example', source: 'db' as const, set: true }
      : i,
  );
  apiSend.mockResolvedValue(saved);
  fireEvent.click(panel('safety').getByRole('button', { name: s.saveValues }));
  await waitFor(() => expect(screen.getByLabelText('held').textContent).toBe('WA_WABA_ID'));
  expect(panel('numbers').getByLabelText<HTMLInputElement>(s.keys.WA_WABA_ID.label).value).toBe(
    'new-waba',
  );
});

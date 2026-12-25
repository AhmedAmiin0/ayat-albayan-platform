import { anAutomation } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AutomationEditor } from '@/features/crm/automations/AutomationEditor';
import { renderAutomations } from '@/features/crm/automations/testing/automations-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/crm/automations/testing/fake-link')).FakeLink,
}));

afterEach(() => mockApi.reset());

const w = t.crm.automations;
const text = { kind: 'send' as const, key: 's1', message: { kind: 'text' as const, text: 'أهلًا' } };
const one = anAutomation().withSteps([text]).build();
const URL = `/crm/automations/${one.id}`;

describe('«الأتمتة»: the editor', () => {
  it('stands each problem on its step and in the list, and keeps publish closed', async () => {
    const problems = [{ problem: 'text_outside_window', step_key: 's1', step_kind: 'send' }];
    mockApi.answer('GET', URL, { ...one, problems });
    renderAutomations(<AutomationEditor id={one.id} />);
    expect(await screen.findByText(w.problemsTitle)).toBeTruthy();
    expect(screen.getAllByText(w.problems.text_outside_window)).toHaveLength(2);
    expect(screen.getByRole('button', { name: w.publish }).hasAttribute('disabled')).toBe(true);
  });

  it('never published: no switch and no test', async () => {
    mockApi.answer('GET', URL, one);
    renderAutomations(<AutomationEditor id={one.id} />);
    expect(await screen.findByText(w.neverPublished)).toBeTruthy();
    expect(screen.getByRole('button', { name: w.test }).hasAttribute('disabled')).toBe(true);
  });

  it('opens the chosen step’s form and has three tabs', async () => {
    mockApi.answer('GET', URL, one);
    renderAutomations(<AutomationEditor id={one.id} />);
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(w.steps.send) }));
    expect(screen.getByRole('button', { name: w.removeStep })).toBeTruthy();
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      w.tabs.steps,
      w.tabs.runs,
      w.tabs.settings,
    ]);
  });

  it('with the section off shows not found and asks nothing', async () => {
    renderAutomations(<AutomationEditor id={one.id} />, { on: false });
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(mockApi.requests()).toEqual([]);
  });
});

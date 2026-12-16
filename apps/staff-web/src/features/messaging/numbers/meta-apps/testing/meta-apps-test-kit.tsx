import { fireEvent, screen } from '@testing-library/react';
import type { Mock } from 'vitest';
import { t } from '@ab/web-kit';
import { renderPanel, type PanelRoutes } from '@/features/messaging/numbers/numbers-test-kit';

/** The numbers section opened on its Facebook settings tab. */
export function renderAppsTab(
  apiFetch: Mock,
  routes: PanelRoutes = {},
): ReturnType<typeof renderPanel> {
  const rendered = renderPanel(apiFetch, routes);
  fireEvent.click(screen.getByRole('tab', { name: t.metaApps.tabs.apps }));
  return rendered;
}

export const findAppCard = (label: string): Promise<HTMLElement> =>
  screen.findByRole('article', { name: label });

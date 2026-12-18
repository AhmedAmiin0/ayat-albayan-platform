import type { CrmSectionsView } from '@ab/shared';
import { CRM_SECTIONS } from '@ab/settings';
import type { MockCall } from '@ab/testing/mock-call';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router';
import { render } from '@testing-library/react';
import { t } from '@ab/web-kit';
import { CrmSectionsPage } from '@/features/platform/settings/pages/CrmSectionsPage';

export const C = t.crmSections;

/** Every section off; Instagram and Messenger locked (no channel account yet). */
export const VIEW: CrmSectionsView = {
  sections: CRM_SECTIONS.map((section) => ({
    section,
    on: false,
    locked: section === 'instagram' || section === 'messenger',
  })),
};

export const withOn = (view: CrmSectionsView, section: string): CrmSectionsView => ({
  sections: view.sections.map((s) => (s.section === section ? { ...s, on: true } : s)),
});

interface Show {
  api: MockCall;
  view: CrmSectionsView;
  permissions?: string[];
}

export function showPage({ api, view, permissions = ['settings.read', 'settings.write'] }: Show) {
  api.answer('GET', '/auth/me', { id: 'u1', email: null, role: 'admin', permissions });
  api.answer('GET', '/admin/crm/sections', view);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createRouter({
    routeTree: createRootRoute({ component: CrmSectionsPage }),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

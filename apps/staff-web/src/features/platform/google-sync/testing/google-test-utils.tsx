import type { GoogleStatusView } from '@ab/catalog';
import type { Mock } from 'vitest';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { googleItems, googleStatus, googleStudents, googleTeachers } from '@/features/platform/google-sync/google.fixture';
import { GoogleSection, type GoogleTab } from '@/features/platform/google-sync/GoogleSection';

// Shared by the Google section's component tests (not app code).

export interface RenderGoogle {
  read: Mock;
  status?: GoogleStatusView;
  routes?: readonly (readonly [string, unknown])[];
  onNote?: (message: string) => void;
  /** The open tab; picking another one calls `onTab`. */
  tab?: GoogleTab;
  onTab?: (tab: GoogleTab) => void;
}

/** GoogleSection with every GET answered from the fixture (extra routes first win). */
export function renderGoogle({
  read: apiFetch,
  status = googleStatus(),
  routes = [],
  onNote = () => undefined,
  tab = 'connection',
  onTab = () => undefined,
}: RenderGoogle) {
  routeFetch(apiFetch, [
    ...routes,
    ['/admin/google/status', status],
    ['/admin/google/teachers', googleTeachers()],
    ['/admin/google/students', googleStudents()],
    ['/admin/google/items', googleItems()],
  ]);
  return renderWithClient(<GoogleSection tab={tab} onTab={onTab} onNote={onNote} />);
}

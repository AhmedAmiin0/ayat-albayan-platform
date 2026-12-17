import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { PAGE_ONE } from '@ab/client-core/mushaf/testing';
import { pendingFiles } from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-pages.fixture';
import {
  drawn,
  LEAD,
  openStage,
  stage,
} from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-stage.fixture';

describe('loading the page file', () => {
  it('says it is loading and is not ready while the file is on its way', () => {
    openStage({ me: LEAD, files: pendingFiles() });
    expect(screen.getByText(t.mushaf.loading).getAttribute('role')).toBe('status');
    expect(stage().dataset.ready).toBe('false');
    expect(stage().getAttribute('aria-busy')).toBe('true');
  });

  it('says when the file could not be read and reads it again on retry', async () => {
    const json = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(PAGE_ONE);
    openStage({ me: LEAD, files: { json } });
    fireEvent.click(await screen.findByRole('button', { name: t.mushaf.retry }));
    expect(screen.getByRole('alert').textContent).toContain(t.mushaf.failed);
    await drawn();
    await waitFor(() => expect(screen.queryByRole('button', { name: t.mushaf.retry })).toBeNull());
    const firstPage = json.mock.calls.filter(([path]) => String(path).endsWith('/1.json'));
    expect(firstPage).toHaveLength(2);
  });

  it('records one render measure per page drawn', async () => {
    const measure = vi.spyOn(performance, 'measure');
    openStage({ me: LEAD });
    await drawn();
    const renders = () => measure.mock.calls.filter(([name]) => name === 'mushaf-render');
    await waitFor(() => expect(renders()).toHaveLength(1));
    measure.mockRestore();
  });
});

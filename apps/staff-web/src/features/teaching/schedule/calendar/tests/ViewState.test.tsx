import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { ViewState } from '@/features/teaching/schedule/calendar';

const READ = {
  data: undefined,
  isError: false,
  isPlaceholderData: false,
  fetchStatus: 'idle' as const,
};

describe('ViewState', () => {
  it('shows the load error only with nothing to draw', () => {
    render(<ViewState query={{ ...READ, isError: true }}>view</ViewState>);
    expect(screen.getByText(t.schedule.loadError)).toBeTruthy();
    expect(screen.queryByText('view')).toBeNull();
  });

  it('keeps the last period drawn and says it is updating', () => {
    render(
      <ViewState query={{ ...READ, data: [], isError: true, isPlaceholderData: true }}>
        view
      </ViewState>,
    );
    expect(screen.getByText('view')).toBeTruthy();
    expect(screen.getByText(t.scheduleViews.updating)).toBeTruthy();
  });

  it('says the saved view shows while offline', () => {
    render(<ViewState query={{ ...READ, data: [], fetchStatus: 'paused' }}>view</ViewState>);
    expect(screen.getByText(t.scheduleViews.offline)).toBeTruthy();
  });
});

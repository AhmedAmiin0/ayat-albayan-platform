import { setViewerPersonTz } from '@ab/client-core';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { LessonWhen } from './LessonWhen';

const AT = '2026-10-27T16:00:00.000Z';
const viewerLine = () => screen.queryByText(new RegExp(t.schedule.viewerTime));

describe('LessonWhen: the lesson on the family clock, and on the viewer’s when it differs', () => {
  afterEach(() => setViewerPersonTz(null));

  it('one line when the viewer’s clock reads the same at that instant', () => {
    setViewerPersonTz('Africa/Cairo');
    render(<LessonWhen startsAt={AT} tz="Africa/Cairo" />);
    expect(screen.getAllByRole('paragraph')).toHaveLength(1);
    expect(viewerLine()).toBeNull();
  });

  it('a second line on the viewer’s clock when it reads differently', () => {
    setViewerPersonTz('Asia/Riyadh');
    render(<LessonWhen startsAt={AT} tz="America/New_York" />);
    expect(screen.getAllByRole('paragraph')).toHaveLength(2);
    expect(viewerLine()).toBeTruthy();
  });
});

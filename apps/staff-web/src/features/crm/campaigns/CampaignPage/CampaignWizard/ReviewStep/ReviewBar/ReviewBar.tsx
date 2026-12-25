import { Button, ButtonRow, StickyBar, t } from '@ab/web-kit';
import type { ReviewBarProps } from './ReviewBar.types';

/** Back, a test copy to oneself, then the start (which opens its confirm). */
export function ReviewBar(p: ReviewBarProps) {
  return (
    <StickyBar>
      <ButtonRow>
        <Button variant="secondary" onClick={p.onBack}>
          {t.crm.campaigns.actions.back}
        </Button>
        <Button variant="secondary" onClick={p.onTest} disabled={p.testing}>
          {t.crm.campaigns.test}
        </Button>
        <Button onClick={p.onStart} disabled={!p.canStart}>
          {t.crm.campaigns.actions.start}
        </Button>
      </ButtonRow>
    </StickyBar>
  );
}

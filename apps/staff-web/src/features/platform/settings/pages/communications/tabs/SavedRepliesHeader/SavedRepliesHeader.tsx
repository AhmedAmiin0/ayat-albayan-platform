import { Button, Icon, t } from '@ab/web-kit';
import type { SavedRepliesHeaderProps } from './SavedRepliesHeader.types';

export function SavedRepliesHeader({ headingId, manage, onAdd }: SavedRepliesHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="grid gap-1">
        <h2 id={headingId} className="text-h4 font-bold">
          {t.savedReplies.title}
        </h2>
        <p className="text-sm text-ink-2">{t.savedReplies.manageIntro}</p>
      </div>
      {manage && (
        <Button type="button" onClick={onAdd}>
          <Icon name="plus" />
          {t.savedReplies.add}
        </Button>
      )}
    </div>
  );
}

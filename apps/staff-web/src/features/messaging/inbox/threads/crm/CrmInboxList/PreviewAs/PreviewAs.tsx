import { SegmentedControl, t } from '@ab/web-kit';
import { PreviewBanner } from '@/features/messaging/inbox/threads/crm/PreviewBanner';
import { usePreviewAs } from './use-preview-as';

/** Preview as (inbox.preview_as): the list, the chat and its notes as that role sees them. */
export function PreviewAs() {
  const v = usePreviewAs();
  return (
    <div className="grid gap-1.5">
      <SegmentedControl
        label={t.crm.inbox.preview.label}
        options={v.options}
        value={v.view}
        onChange={v.pick}
      />
      {v.preview && <PreviewBanner as={v.preview} />}
    </div>
  );
}

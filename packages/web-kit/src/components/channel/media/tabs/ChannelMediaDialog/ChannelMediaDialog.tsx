import { MediaGroups } from '@ab/web-kit/components/channel/media/tabs/MediaGroups';
import { EmptyState } from '@ab/web-kit/components/ui/display/EmptyState';
import { ListSkeleton } from '@ab/web-kit/components/ui/display/ListSkeleton';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { SegmentedControl } from '@ab/web-kit/components/ui/form/SegmentedControl';
import { Tabs } from '@ab/web-kit/components/ui/layout/tabs';
import { Dialog } from '@ab/web-kit/components/ui/overlay/Dialog';
import type { ChannelMediaDialogProps } from './ChannelMediaDialog.types';
import { useChannelMediaDialog } from './use-channel-media-dialog';

/**
 * The chat's saved media like WhatsApp (docs/72 Part 7 item 6): four tabs, grouped by lesson or
 * by date, a page at a time; nothing here is copied, every file is a short-lived signed link.
 */
export function ChannelMediaDialog(p: ChannelMediaDialogProps) {
  const v = useChannelMediaDialog(p);
  return (
    <Dialog title={v.words.title} onClose={p.onClose}>
      <div className="grid gap-4">
        <Tabs label={v.words.tabsLabel} tabs={v.tabs} value={v.tab} onChange={v.setTab} />
        <SegmentedControl
          label={v.words.groupLabel}
          options={v.groupings}
          value={v.group}
          onChange={v.setGroup}
        />
        {v.query.isPending && <ListSkeleton />}
        {v.query.isError && (
          <div className="grid justify-items-start gap-2">
            <FormAlert>{v.words.loadFailed}</FormAlert>
            <Button variant="secondary" size="sm" onClick={v.retry}>
              {v.retryLabel}
            </Button>
          </div>
        )}
        {v.empty && <EmptyState title={v.words.empty[v.tab]} />}
        <MediaGroups groups={v.groups} tab={v.tab} tz={p.tz} onStale={v.retry} />
        {v.more.has && (
          <Button variant="secondary" size="sm" disabled={v.more.loading} onClick={v.more.load}>
            {v.words.more}
          </Button>
        )}
      </div>
    </Dialog>
  );
}

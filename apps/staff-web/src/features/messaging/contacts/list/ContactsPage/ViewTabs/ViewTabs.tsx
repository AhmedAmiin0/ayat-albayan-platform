import { Button, RowMenu, Tabs, t } from '@ab/web-kit';
import { DeleteViewDialog } from './DeleteViewDialog';
import type { ViewTabsProps } from './ViewTabs.types';
import { ViewNameDialog } from './ViewNameDialog';
import { useViewTabs } from './use-view-tabs';

/** The built-in views with their counts, the person's saved views, and saving the current one. */
export function ViewTabs(props: ViewTabsProps) {
  const v = useViewTabs(props);
  return (
    <div className="flex flex-wrap items-end gap-2">
      <Tabs
        label={t.crm.contacts.web.list.viewsLabel}
        tabs={v.tabs}
        value={v.value}
        onChange={v.pick}
        className="mb-0"
      />
      {v.active && <RowMenu label={v.menuLabel} items={v.menu} />}
      <Button variant="ghost" size="sm" onClick={v.openSave}>
        {t.crm.contacts.web.list.saveView}
      </Button>
      {v.dialog === 'save' && (
        <ViewNameDialog
          title={t.crm.contacts.web.list.saveViewTitle}
          initial=""
          onSave={v.save}
          onClose={v.close}
        />
      )}
      {v.dialog === 'rename' && v.active && (
        <ViewNameDialog
          title={t.crm.contacts.web.list.renameViewTitle}
          initial={v.active.name}
          onSave={v.rename}
          onClose={v.close}
        />
      )}
      {v.dialog === 'delete' && (
        <DeleteViewDialog
          text={v.deleteText}
          busy={v.busy}
          error={v.removeError}
          onDelete={v.remove}
          onClose={v.close}
        />
      )}
    </div>
  );
}

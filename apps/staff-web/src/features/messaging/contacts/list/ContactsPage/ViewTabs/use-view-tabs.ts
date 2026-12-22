import { crmSavedViewsQuery } from '@ab/client-core';
import type { CrmSavedView } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { catalogCalls, catalogWrites, useCrmWrite } from '@/features/messaging/contacts/api';
import type { ViewDialog, ViewTabsProps } from './ViewTabs.types';
import { activeView, viewPick, viewTabs } from './view-tabs.helpers';

/** Only one's own views are listed, so rename and delete act on the active one alone. */
export function useViewTabs({ filters, savedId, counts, onShow }: ViewTabsProps) {
  const views = useQuery(crmSavedViewsQuery(catalogCalls)).data?.items ?? [];
  const [dialog, setDialog] = useState<ViewDialog>(null);
  const add = useCrmWrite(catalogWrites.addView);
  const rename = useCrmWrite(catalogWrites.renameView);
  const remove = useCrmWrite(catalogWrites.removeView);
  const current = activeView(views, savedId);
  const id = current.active?.id ?? '';
  const close = () => setDialog(null);
  const showSaved = (view: CrmSavedView) => {
    onShow(view.filters, view.id);
    close();
  };
  return {
    ...current,
    tabs: viewTabs(counts, views),
    value: savedId ?? filters.view,
    pick: (value: string) => {
      const next = viewPick(value, views);
      onShow(next.filters, next.savedId);
    },
    menu: [
      {
        id: 'rename',
        label: t.crm.contacts.web.list.renameViewTitle,
        onSelect: () => setDialog('rename'),
      },
      {
        id: 'delete',
        label: t.crm.contacts.web.list.deleteView,
        onSelect: () => setDialog('delete'),
        danger: true,
      },
    ],
    dialog,
    openSave: () => setDialog('save'),
    close,
    save: (name: string) => add.mutateAsync({ name, filters }).then(showSaved),
    rename: (name: string) => rename.mutateAsync({ id, patch: { name } }).then(showSaved),
    remove: () => {
      void remove.mutateAsync(id).then(() => {
        onShow({ view: 'all' }, null);
        close();
      });
    },
    busy: [add, rename, remove].some((write) => write.isPending),
  };
}

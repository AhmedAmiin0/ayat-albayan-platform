import { mappedRouteForm } from '@ab/client-core';
import { crmContactsCatalogRoutes } from '@ab/shared';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { catalogWrites, toneStyle, useCrmWrite } from '@/features/messaging/contacts/api';
import type { TagDialogProps } from './TagDialog.types';
import { MESSAGES } from './tag-dialog.helpers';

const TONES = ['0', '1', '2', '3', '4', '5'] as const;

/** Name and one of the six avatar tones; a new tag and an edit share the patch's checks. */
export function useTagDialog({ tag, onClose }: TagDialogProps) {
  const add = useCrmWrite(catalogWrites.addTag);
  const edit = useCrmWrite(catalogWrites.editTag);
  const form = useAppForm(
    mappedRouteForm({
      route: crmContactsCatalogRoutes.editTag,
      defaultValues: { name: tag?.name ?? '', color: String(tag?.color ?? 0) },
      toBody: (v) => ({ name: v.name, color: Number(v.color) }),
      send: async (patch) => {
        const name = patch.name ?? '';
        const color = patch.color ?? 0;
        await (tag ? edit.mutateAsync({ id: tag.id, patch }) : add.mutateAsync({ name, color }));
        onClose();
      },
    }),
  );
  return {
    form,
    dialog: {
      layout: 'sheet' as const,
      title: tag ? t.crm.contacts.web.tags.editTitle : t.crm.contacts.web.tags.add,
      Submit: form.FormSubmit,
      Frame: form.FormFrame,
      formId: useId(),
      submitLabel: t.common.save,
      messages: MESSAGES,
      onClose,
    },
    tones: TONES.map((value) => ({
      value,
      label: t.crm.contacts.common.tone.replace('{n}', String(Number(value) + 1)),
      style: toneStyle(Number(value)),
    })),
  };
}

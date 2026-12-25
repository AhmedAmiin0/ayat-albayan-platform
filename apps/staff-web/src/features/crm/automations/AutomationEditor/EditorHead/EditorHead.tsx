import { Link } from '@tanstack/react-router';
import { Cartouche, FormAlert, InlineConfirm, PageHead, StatusChip, t } from '@ab/web-kit';
import { STATE_TONE } from '@/features/crm/automations/api';
import type { EditorHeadProps } from './EditorHead.types';
import { HeadActions } from './HeadActions';
import { useEditorHead } from './use-editor-head';

/** The way back, the name and state, and the actions; a self-stop says why. */
export function EditorHead(props: EditorHeadProps) {
  const { detail, writes, ...v } = useEditorHead(props);
  return (
    <>
      <PageHead>
        <div className="grid gap-1">
          <Link
            to="/admin/automations"
            className="inline-flex min-h-11 items-center text-xs text-ink-2 hover:text-lapis"
          >
            {t.crm.automations.back}
          </Link>
          <Cartouche>{detail.name}</Cartouche>
          <p className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
            <StatusChip
              tone={STATE_TONE[detail.state]}
              label={t.crm.automations.states[detail.state]}
              size="sm"
            />
            {v.version}
          </p>
        </div>
        <HeadActions
          {...v}
          on={detail.state === 'on'}
          onTest={v.onTest}
          onSave={writes.onSave}
          onPublish={writes.onPublish}
        />
      </PageHead>
      {v.asking && (
        <InlineConfirm
          message={t.crm.automations.confirmOn}
          confirmLabel={t.crm.automations.turnOn}
          onConfirm={v.confirmOn}
          onCancel={v.cancel}
        />
      )}
      {detail.stop_reason && (
        <FormAlert>{t.crm.automations.stopReasons[detail.stop_reason]}</FormAlert>
      )}
      {writes.error && <FormAlert>{writes.error}</FormAlert>}
      {writes.notice && (
        <p role="status" className="text-xs text-ok">
          {writes.notice}
        </p>
      )}
    </>
  );
}

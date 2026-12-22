import { counted } from '@ab/core';
import type { CrmBulkResult } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { contactErrorText } from '@/features/messaging/contacts/api';
import { bulkActionSchema, type BulkAction } from './bulk-action.schemas';
import type { BulkBarProps, BulkResultView } from './BulkBar.types';
import { mergeView, pickerOf, resultView, shownActions } from './bulk-bar.helpers';
import { useBulkSources } from './use-bulk-sources';
import { useBulkWrites } from './use-bulk-writes';

/** The actions the viewer may take on the picked rows, the one being set up, and its answer. */
export function useBulkBar({ picked, onClear }: BulkBarProps) {
  const sources = useBulkSources();
  const [action, setAction] = useState<BulkAction | null>(null);
  const [value, setValue] = useState('');
  const [result, setResult] = useState<BulkResultView | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const w = useBulkWrites();
  const ids = picked.map((p) => p.id);
  const picker = pickerOf(action, sources);
  const finish = (view: BulkResultView) => {
    setResult(view);
    setAction(null);
    onClear();
  };
  const send = (write: Promise<CrmBulkResult>, view: (r: CrmBulkResult) => BulkResultView) => {
    setFailure(null);
    void write.then((r) => finish(view(r)), setFailure);
  };
  return {
    shown: picked.length > 0 || result !== null,
    count: counted(t.crm.contacts.web.bulk.selected, picked.length),
    hasPicked: picked.length > 0,
    actions: shownActions(sources.can, picked.length),
    choose: (next: string) => {
      setAction(bulkActionSchema.parse(next));
      setValue('');
      setFailure(null);
    },
    action,
    picker,
    value,
    setValue,
    canApply: value !== '' && !w.busy,
    apply: () => picker && send(w.runs[picker.action](ids, value), (r) => resultView(r, picked)),
    merging: action === 'merge' ? picked : null,
    merge: (kept_id: string, merged_id: string) => send(w.merge({ kept_id, merged_id }), mergeView),
    error: contactErrorText(failure),
    barError: action === 'merge' ? null : contactErrorText(failure),
    cancel: () => {
      setAction(null);
      setFailure(null);
    },
    busy: w.busy,
    result,
    dismiss: () => setResult(null),
  };
}

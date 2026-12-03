import { apiErrorCode } from '@ab/client-core';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { downloadCsv, type ExportKind, type ExportRequest } from './api';

const errors: Readonly<Record<string, string>> = t.exports.error;

/** One export at a time; a failure is said in words. */
export function useExportRun() {
  const [busy, setBusy] = useState<ExportKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async (req: ExportRequest) => {
    setBusy(req.kind);
    setError(null);
    try {
      await downloadCsv(req);
    } catch (e) {
      setError(errors[apiErrorCode(e) ?? ''] ?? t.exports.failed);
    } finally {
      setBusy(null);
    }
  };
  return { busy, error, run };
}

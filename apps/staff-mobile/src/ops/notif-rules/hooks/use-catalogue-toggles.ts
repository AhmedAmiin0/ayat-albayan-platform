import type { NotificationEntryView } from '@ab/shared';
import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { askOf } from '@/ops/notif-rules/lib/rule-words';
import { afterFailure, savedLine } from '@/ops/notif-rules/lib/toggle-outcome';
import type { OpenAsk, RuleKey as Key } from '@/ops/notif-rules/lib/toggle-outcome.types';
import { useToggleRule } from './use-toggle-rule';

/** Announced here once (no live region repeats it); the same line also shows above the list. */
function announce(text: string) {
  try {
    AccessibilityInfo.announceForAccessibility(text);
  } catch {
    // never fail a save over an announcement
  }
}

/** The switches: what each asks first, one PATCH per row, per-row errors, the saved line. */
export function useCatalogueToggles() {
  const toggle = useToggleRule();
  const [ask, setAsk] = useState<OpenAsk>(null);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [saved, setSaved] = useState<string | null>(null);
  const setError = (key: Key, message: string | null) =>
    setErrors((all) => ({ ...all, [key]: message ?? undefined }));

  const send = (entry: NotificationEntryView, enabled: boolean, confirmText?: string) => {
    setError(entry.key, null);
    setSaved(null);
    toggle.mutate(
      { key: entry.key, enabled, confirmText },
      {
        onSuccess: () => {
          setAsk(null);
          const line = savedLine(entry.key, enabled);
          setSaved(line);
          announce(line);
        },
        onError: (failure) => {
          const next = afterFailure({ failure, key: entry.key, confirmText, ask });
          setAsk((now) => (next.ask === 'keep' ? now : next.ask));
          setError(entry.key, next.error);
        },
      },
    );
  };

  /** The switch moved: plain rows save now; family ON and essential OFF ask first. */
  const request = (entry: NotificationEntryView, next: boolean) => {
    const kind = askOf(entry, next);
    setError(entry.key, null);
    if (kind === 'plain') {
      send(entry, next);
      return;
    }
    setAsk({ key: entry.key, kind });
  };

  return {
    ask,
    errors,
    saved,
    pendingKey: toggle.isPending ? toggle.variables.key : null,
    request,
    send,
    /** Cancelling clears the question and its error; the switch never moved. */
    cancel: () => {
      if (ask) setError(ask.key, null);
      setAsk(null);
    },
  };
}

export type CatalogueToggles = ReturnType<typeof useCatalogueToggles>;

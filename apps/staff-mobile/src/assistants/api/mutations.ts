import { routePath } from '@ab/core';
import type { AssistantStatementView, AssistantTermsInput } from '@ab/money';
import { assistantStatementRoutes } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';
import { ASSISTANTS_KEY, calls } from './api';

// The admin's writes (web api.ts + the dialogs): each re-reads everything under ['assistant-pay'] on success.

const useRefresh = () => {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: ASSISTANTS_KEY });
};

/** PUT /assistant-pay/terms/:assistantId: both parts replaced; null clears one. */
export function useSaveTerms() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (input: { assistantId: string; body: AssistantTermsInput }) =>
      calls.saveTerms(input.assistantId, input.body),
    onSuccess: refresh,
  });
}

/** POST /assistant-pay/commissions/:id/void {reason}: audited; the money side effects are the database's. */
export function useVoidCommission() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (input: { id: string; reason: string }) =>
      calls.voidCommission(input.id, input.reason),
    onSuccess: refresh,
  });
}

type StatementMove =
  | { id: string; move: 'approve' | 'reopen' }
  | { id: string; move: 'unpay'; reason: string };

/** POST /assistant-pay/statements/:id/{approve|reopen|unpay}; un-paying carries its reason. */
export function useStatementMove() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (m: StatementMove) =>
      call<AssistantStatementView>({
        method: 'POST',
        path: routePath(assistantStatementRoutes[m.move], { id: m.id }),
        body: m.move === 'unpay' ? { reason: m.reason } : undefined,
      }),
    onSuccess: refresh,
  });
}

/** Idempotent: a draft is rebuilt; every request runs and the first refusal is reported. */
export function useGenerateStatements() {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: async (input: { assistantIds: readonly string[]; month: string }) => {
      const results = await Promise.allSettled(
        input.assistantIds.map((assistantId) =>
          call<AssistantStatementView>({
            method: 'POST',
            path: routePath(assistantStatementRoutes.generate),
            body: { assistantId, month: input.month },
          }),
        ),
      );
      const failed = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
      if (failed) throw failed.reason;
    },
    onSettled: refresh,
  });
}

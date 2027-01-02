import { SendProblems } from '@/teacher/report/components/SendProblems';
import { SentPanel } from '@/teacher/report/components/SentPanel';
import type { FooterHeadProps } from './FooterHead.types';

/** Why a report was not sent, what became of a sent one, and the way to correct it. */
export function FooterHead({ s, block, tz, children }: FooterHeadProps) {
  const { report, mode, problem, submit, held } = s;
  return (
    <>
      <SendProblems problem={problem} error={submit.error} block={block} held={held} />
      {children}
      <SentPanel
        report={report}
        mode={mode.mode}
        onEdit={mode.startEdit}
        tz={tz}
        busy={submit.isPending}
      />
    </>
  );
}

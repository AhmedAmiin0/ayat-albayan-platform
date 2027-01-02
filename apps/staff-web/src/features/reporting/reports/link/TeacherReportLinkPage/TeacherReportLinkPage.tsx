import { useQuery } from '@tanstack/react-query';
import { LanguageSwitch, Cartouche, Logo, ListSkeleton, t } from '@ab/web-kit';
import { linkProblem, linkReportFormQuery } from '@/features/reporting/reports/link/link-api';
import { LinkProblemAlert } from '@/features/reporting/reports/link/LinkProblemAlert';
import type { TeacherReportLinkPageProps } from './TeacherReportLinkPage.types';
import { LinkReportEntries } from '@/features/reporting/reports/link/LinkReportEntries';

/** The signed link (no login) uses the same entries and checks as the signed-in page. */
export function TeacherReportLinkPage({ token, openOn, onOpen }: TeacherReportLinkPageProps) {
  const query = useQuery(linkReportFormQuery(token));
  return (
    <main className="min-h-screen bg-page px-4 py-6 sm:py-10">
      <div className="mx-auto grid w-full max-w-3xl gap-5">
        <div className="flex items-center justify-between gap-3">
          <Logo />
          <LanguageSwitch />
        </div>
        <Cartouche>{t.reports.formTitle}</Cartouche>
        <p className="text-sm text-ink-2">{t.reports.teacherLink.subtitle}</p>
        {query.isPending && <ListSkeleton />}
        {query.isError && (
          <LinkProblemAlert
            problem={linkProblem(query.error)}
            onRetry={() => void query.refetch()}
          />
        )}
        {query.data && (
          <LinkReportEntries token={token} form={query.data} openOn={openOn} onOpen={onOpen} />
        )}
      </div>
    </main>
  );
}

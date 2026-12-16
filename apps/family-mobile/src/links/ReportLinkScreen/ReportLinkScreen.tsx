import { InvalidLinkScreen, t } from '@ab/mobile-kit';
import { FamilyHeader, FamilyPage } from '@/nav';
import { ReportBody } from '@/report';
import { LoadState } from '@/ui';
import { useReportLinkScreen } from './use-report-link-screen';

/** app.ayatalbayan.com/report/<public_id>: the page view names no child, so it renders here. */
export function ReportLinkScreen() {
  const { page, invalid, subtitle, linkUrl, goHome } = useReportLinkScreen();
  if (invalid) return <InvalidLinkScreen url={linkUrl} onHome={goHome} />;
  return (
    <FamilyPage
      header={<FamilyHeader title={t.portal.app.report.title} subtitle={subtitle} back />}
      onRefresh={() => page.refetch()}
    >
      <LoadState query={page}>{(data) => <ReportBody view={data} />}</LoadState>
    </FamilyPage>
  );
}

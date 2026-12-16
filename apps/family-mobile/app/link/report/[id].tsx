import { LinkGate, ReportLinkScreen } from '@/links';

/** app.ayatalbayan.com/report/<public_id>, rewritten here by +native-intent. */
export default function ReportLink() {
  return (
    <LinkGate>
      <ReportLinkScreen />
    </LinkGate>
  );
}

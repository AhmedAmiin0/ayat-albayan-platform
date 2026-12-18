import {
  BackButton,
  ErrorLine,
  ErrorState,
  InsetGroup,
  Note,
  Screen,
  ScreenHeader,
  SkeletonCard,
  t,
} from '@ab/mobile-kit';
import { RolesLink } from '@/ops/roles';
import { CrmSectionRow } from './CrmSectionRow';
import { useCrmSectionsScreen } from './use-crm-sections-screen';

/** docs/77 §5, CrmSections board: one switch per CRM section; off hides it and deletes nothing. */
export function CrmSectionsScreen() {
  const v = useCrmSectionsScreen();
  return (
    <Screen scroll>
      <ScreenHeader title={t.crmSections.title} leading={<BackButton onPress={v.back} />} />
      <Note>{t.crmSections.lead}</Note>
      {v.loading ? <SkeletonCard /> : null}
      {v.failed ? <ErrorState message={t.crmSections.loadError} onRetry={v.retry} /> : null}
      {v.summary ? <Note alert>{v.summary}</Note> : null}
      <Note>{`${t.crmSections.rolesNote} ${t.crmSections.rolesLink}.`}</Note>
      <InsetGroup>
        <RolesLink />
      </InsetGroup>
      {v.error ? <ErrorLine message={v.error} /> : null}
      {v.view ? (
        <InsetGroup>
          {v.view.sections.map((state) => (
            <CrmSectionRow
              key={state.section}
              state={state}
              canWrite={v.canWrite}
              onToggle={v.onToggle}
            />
          ))}
        </InsetGroup>
      ) : null}
    </Screen>
  );
}

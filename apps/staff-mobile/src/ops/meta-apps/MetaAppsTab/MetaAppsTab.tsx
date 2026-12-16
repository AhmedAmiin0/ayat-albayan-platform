import { t, Button, Note, Section } from '@ab/mobile-kit';
import { MetaAppForm } from './MetaAppForm';
import { MetaAppsList } from './MetaAppsList';
import { useMetaAppsTab } from './use-meta-apps-tab';

/** docs/71 part 1: the saved Meta apps; numbers.manage holders add, edit and delete them. */
export function MetaAppsTab() {
  const tab = useMetaAppsTab();
  if (tab.form) {
    return (
      <Section title={tab.form.title}>
        <MetaAppForm
          key={tab.form.key}
          app={tab.form.app}
          onClose={tab.close}
          onCreated={tab.edit}
        />
      </Section>
    );
  }
  return (
    <Section title={t.metaApps.title}>
      <Note>{t.metaApps.intro}</Note>
      {tab.canManage ? (
        <Button variant="secondary" label={t.metaApps.actions.add} onPress={tab.add} />
      ) : (
        <Note>{t.metaApps.readOnly}</Note>
      )}
      <MetaAppsList canManage={tab.canManage} onEdit={tab.edit} />
    </Section>
  );
}

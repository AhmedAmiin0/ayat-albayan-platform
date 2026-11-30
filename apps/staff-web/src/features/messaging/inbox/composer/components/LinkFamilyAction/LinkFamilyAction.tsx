import { Button, Icon, t } from '@ab/web-kit';
import { LinkFamilyDialog } from '@/features/messaging/inbox/lead/LinkFamilyDialog';
import type { LinkFamilyActionProps } from './LinkFamilyAction.types';
import { useLinkFamilyAction } from './use-link-family-action';

export function LinkFamilyAction(props: LinkFamilyActionProps) {
  const { linkable, linking, setLinking, finish } = useLinkFamilyAction(props);
  return (
    <>
      {linkable && (
        <Button
          type="button"
          variant="secondary"
          className="justify-self-start"
          onClick={() => setLinking(true)}
        >
          <Icon name="users" />
          {t.inbox.linkFamily.action}
        </Button>
      )}
      {linking && (
        <LinkFamilyDialog
          leadId={props.leadId}
          phone={props.phone}
          onClose={() => setLinking(false)}
          onDone={finish}
        />
      )}
    </>
  );
}

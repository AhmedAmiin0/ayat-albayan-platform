import { Avatar, Button, Cartouche, HeadActions, Icon, PageHead, t } from '@ab/web-kit';
import { metaText } from './staff-file-head.helpers';
import type { StaffFileHeadProps } from './StaffFileHead.types';

/** Photo, name, one line of who this is, and what can be done with the whole file. */
export function StaffFileHead(props: StaffFileHeadProps) {
  const { person, titleRef, onEdit, onEnd, onRemove } = props;
  return (
    <PageHead>
      <Avatar name={person.name} id={person.id} src={person.avatar_url} size="lg" decorative />
      <div ref={titleRef} tabIndex={-1} className="grid min-w-0 flex-1 basis-56 gap-1">
        <Cartouche className="wrap-anywhere">{person.name}</Cartouche>
        <p className="text-sm text-ink-2">{metaText(person)}</p>
      </div>
      {onEdit && (
        <HeadActions
          label={t.hr.parts.staff_file.name}
          more={
            (onEnd ?? onRemove) && (
              <>
                {onEnd && (
                  <Button variant="secondary" onClick={onEnd}>
                    {t.hr.file.ending.open}
                  </Button>
                )}
                {onRemove && (
                  <Button variant="danger-quiet" onClick={onRemove}>
                    {t.hr.file.remove.open}
                  </Button>
                )}
              </>
            )
          }
          primary={
            <Button variant="secondary" onClick={onEdit}>
              <Icon name="pencil" />
              {t.common.edit}
            </Button>
          }
        />
      )}
    </PageHead>
  );
}

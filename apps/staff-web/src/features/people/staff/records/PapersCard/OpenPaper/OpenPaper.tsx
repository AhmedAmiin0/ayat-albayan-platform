import { Button, Icon, IconButton } from '@ab/web-kit';
import type { OpenPaperProps } from './OpenPaper.types';
import { useOpenPaper } from './use-open-paper';

/** Opens the paper in a new tab; a failure is said on a line of its own in the row around it. */
export function OpenPaper(props: OpenPaperProps) {
  const { label, press, isPending, problem } = useOpenPaper(props);
  return (
    <>
      {props.look === 'icon' ? (
        <IconButton label={label} disabled={isPending} onClick={press}>
          <Icon name="external" />
        </IconButton>
      ) : (
        <Button type="button" variant="secondary" size="sm" disabled={isPending} onClick={press}>
          <Icon name="external" />
          {label}
        </Button>
      )}
      {problem !== null && (
        <p role="alert" className="text-xs font-medium text-danger">
          {problem}
        </p>
      )}
    </>
  );
}

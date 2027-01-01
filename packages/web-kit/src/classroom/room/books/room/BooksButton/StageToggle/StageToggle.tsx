import { RoomButton } from '@ab/web-kit/classroom/room/components/RoomButton';
import type { StageToggleProps } from './StageToggle.types';
import { useStageToggle } from './use-stage-toggle';

/** Hides the shared page for everyone, or shows it again; its words name what a press does. */
export function StageToggle(props: StageToggleProps) {
  const toggle = useStageToggle(props);
  if (toggle === null) return null;
  return (
    <RoomButton
      icon={toggle.icon}
      label={toggle.label}
      data-testid="stage-toggle"
      onClick={toggle.press}
    />
  );
}

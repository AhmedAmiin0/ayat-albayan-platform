import { type ChatIconProps, IconLine } from '../IconLine';

/** Never mirrored. */
export const MicIcon = (p: ChatIconProps) => (
  <IconLine
    {...p}
    d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6"
  />
);

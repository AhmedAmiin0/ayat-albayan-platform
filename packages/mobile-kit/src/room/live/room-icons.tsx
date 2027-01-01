import { I18nManager } from 'react-native';
import Svg, { Path } from 'react-native-svg';

// The room's own line icons (24 grid, as the calls' call-icons.tsx): decorative, every button
// names its action.

interface RoomIconProps {
  color: string;
  size?: number;
}

/** `mirror`: the arrow turns with the reading order (undo points to where text begins). */
const draw = (paths: readonly string[], mirror = false) =>
  function RoomIcon({ color, size = 22 }: RoomIconProps) {
    return (
      <Svg
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        viewBox="0 0 24 24"
        style={{ transform: [{ scaleX: mirror && I18nManager.isRTL ? -1 : 1 }] }}
        width={size}
        height={size}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {paths.map((d) => (
          <Path key={d} d={d} />
        ))}
      </Svg>
    );
  };

export const ChatIcon = draw(['M4 5.5h16v10H9l-5 4z']);
/** A wired headset. */
export const HeadsetIcon = draw(['M4 15v-3a8 8 0 0 1 16 0v3', 'M4 15h3v5H4zM17 15h3v5h-3z']);
/** Bluetooth's rune. */
export const BluetoothIcon = draw(['m7 7 10 10-5 4V3l5 4L7 17']);
export const RemoveIcon = draw([
  'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  'M2 21a7 7 0 0 1 14 0M16 11h6',
]);
/** A notice that something went wrong: a circle with «!». */
export const AlertIcon = draw(['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z', 'M12 7.5v5.5M12 16.5v.01']);
export const ExpandIcon = draw(['M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5']);
/** An open book: the shared mushaf page. */
export const LinkIcon = draw([
  'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1',
  'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
]);
export const BookIcon = draw([
  'M12 6.5C10 5 7 4.5 4 5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5Z',
  'M12 6.5v13',
]);
/** A square: stop showing the page on the stage. */
export const StopIcon = draw(['M6 6h12v12H6z']);
/** An eye: show it again. */
export const EyeIcon = draw([
  'M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6Z',
  'M12 14.7a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4Z',
]);
/** A board on its stand: the shared whiteboard. */
export const BoardIcon = draw(['M3 4.5h18v11H3z', 'M12 15.5V20M8 20h8']);
export const UndoIcon = draw(['M9 14 4 9l5-5', 'M4 9h10.5a5.5 5.5 0 0 1 0 11H11'], true);
export const EraserIcon = draw(['m7 21-4-4L14 6l7 7-8 8Z', 'M10 10l7 7M7 21h14']);
export const ClearIcon = draw(['M4 7h16M10 11v6M14 11v6', 'M6 7l1 13h10l1-13M9 7V4h6v3']);
export const MoreIcon = draw(['M4.5 12h1M11.5 12h1M18.5 12h1']);
export const CloseIcon = draw(['M6 6l12 12M18 6 6 18']);
/** A phone screen with an arrow out: share one's screen. */
export const ScreenIcon = draw(['M7 3h10v18H7z', 'M12 14V8M9.5 10.5 12 8l2.5 2.5', 'M11 18h2']);
/** A raised hand: ask the teacher. */
export const HandIcon = draw([
  'M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8',
  'M8 13v-1.5a1.5 1.5 0 0 0-3 0V15a6 6 0 0 0 6 6h1a5 5 0 0 0 5-5v-2',
]);

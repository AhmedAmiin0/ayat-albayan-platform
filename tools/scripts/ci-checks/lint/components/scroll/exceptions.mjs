// The scrollers docs/66 §1 allows, file → reason. Any other vertical overflow class, or an
// import of paneScroll/railThread outside these files, fails guard:scroll.
const SW = 'apps/staff-web/src';
const WK = 'packages/web-kit/src';
const INBOX = `${SW}/features/messaging/inbox`;
const PANE = 'two-pane chat: the thread list pane scrolls beside the log';
const SIDE = 'two-pane chat: the lead or family panel is the third column from @3xl/thread';
const ROOM = 'video room: a live call layout inside a viewport-high room';
const POPOVER = 'transient popover: closes on outside press';

export const EXCEPTIONS = new Map([
  [`${SW}/components/shell/layout/PageFrame.tsx`, 'the page frame, the one page scroller'],
  [`${SW}/components/shell/layout/AdminLayout.tsx`, 'admin side nav: fixed navigation chrome'],
  [`${SW}/components/data-table/TableBox.tsx`, 'the desktop fill box, the one list scroller'],
  [`${INBOX}/threads/list/InboxPage/InboxPage.tsx`, PANE],
  [`${SW}/features/sales/leads/list/LeadStatusTabs.tsx`, PANE],
  [`${INBOX}/lead/LeadPanel/LeadPanel.tsx`, SIDE],
  [`${INBOX}/sales/SubscribePanel.tsx`, SIDE],
  [`${INBOX}/messages/components/MessageLog/MessageLog.tsx`, 'two-pane chat: the message log'],
  [`${INBOX}/composer/components/ComposerPhone.tsx`, 'phone composer: send stays above the keys'],
  [
    `${INBOX}/composer/components/ComposerBox/composer-box.helpers.ts`,
    'reply text row: a long reply scrolls above its tools, so the message log keeps its room',
  ],
  [`${INBOX}/saved-replies/components/ReplyOptions.tsx`, POPOVER],
  [`${SW}/features/messaging/notifications/NotificationPanel/panel-view.ts`, POPOVER],
  [`${SW}/features/teaching/schedule/filters/TeacherPicker.tsx`, `${POPOVER} (dropdown mode)`],
  [`${WK}/components/channel/composer/EmojiPanel/EmojiPanel.tsx`, POPOVER],
  [`${WK}/components/ui/layout/rail.ts`, 'defines paneScroll and railThread'],
  [`${WK}/components/ui/overlay/dialog-classes.ts`, 'modal overlay: the dialog body scrolls'],
  [`${WK}/components/ui/overlay/Drawer/Drawer.tsx`, 'modal overlay: the drawer scrolls'],
  [`${WK}/components/shell/MaintenanceScreen/MaintenanceScreen.tsx`, 'full-screen overlay'],
  [`${WK}/portal/lessons/RoomOverlay/RoomOverlay.tsx`, ROOM],
  [`${WK}/classroom/room/components/ParticipantGrid/ParticipantGrid.tsx`, ROOM],
  [`${WK}/classroom/room/components/RoomStage/RoomStage.tsx`, ROOM],
  [`${WK}/classroom/room/components/RoomStage/StageStrip/StageStrip.tsx`, ROOM],
  [`${WK}/classroom/stage/StageScreen/StageScreen.tsx`, ROOM],
  [`${WK}/classroom/panel/RoomPanel/PanelBody/PanelBody.tsx`, ROOM],
  [`${WK}/classroom/panel/RoomPanel/PanelBody/panel-body.helpers.ts`, ROOM],
  [`${WK}/portal/recordings/viewer/ImageView/ImageView.tsx`, 'image viewer: pans a zoomed image'],
]);

export const SCOPE = [`${SW}/`, `${WK}/`];

const TESTS = /\/(?:tests?|testing)\/|\.(?:test|spec|showcase|testing)\.[jt]sx?$/;

/** A non-test .ts/.tsx file of staff-web or web-kit. */
export const isScanned = (path) =>
  /\.tsx?$/.test(path) && SCOPE.some((s) => path.startsWith(s)) && !TESTS.test(path);

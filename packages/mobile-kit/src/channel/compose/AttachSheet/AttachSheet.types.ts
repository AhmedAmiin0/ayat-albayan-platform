export interface AttachSources {
  photo?: () => void;
  camera?: () => void;
  pdf?: () => void;
}

export interface AttachSheetProps {
  open: boolean;
  sources: AttachSources;
  onClose: () => void;
}

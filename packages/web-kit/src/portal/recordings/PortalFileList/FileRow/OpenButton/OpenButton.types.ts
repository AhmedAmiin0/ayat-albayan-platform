import type { FileActionProps } from '@ab/web-kit/portal/recordings/PortalFileList/FileRow/FileRow.types';

export type OpenButtonProps = Pick<FileActionProps, 'about' | 'onOpen'>;

import { riyadhToday } from '@ab/time';
import { useState } from 'react';
import { t, shape, type, useTheme } from '@ab/mobile-kit';
import { useResumePause } from '@/students/course-pause/course-pause-api';
import {
  bannerLines,
  pauseErrorText,
  resumedText,
} from '@/students/course-pause/course-pause-text';
import { useResumeAsk } from '@/students/course-card/use-resume-ask';
import type { CoursePauseBannerProps } from './CoursePauseBanner.types';

type Color = ReturnType<typeof useTheme>['color'];

const bannerStyles = (color: Color) => ({
  boxStyle: {
    gap: 10,
    padding: 16,
    borderRadius: shape.radius.md,
    borderWidth: 1,
    borderColor: color.rule,
    backgroundColor: color.lapisWash,
  },
  titleStyle: {
    fontFamily: type.ui[600],
    fontSize: type.size.base,
    lineHeight: type.lineHeight(type.size.base),
    color: color.ink,
  },
});

export function useCoursePauseBanner({
  studentId,
  pause,
  canChange,
  onNotice,
}: CoursePauseBannerProps) {
  const { color } = useTheme();
  const [asking, setAsking] = useState(false);
  const [editing, setEditing] = useState(false);
  const resume = useResumePause(studentId);
  const c = t.coursePause;
  const ask = useResumeAsk({ studentId, asking });
  return {
    // academy day (docs/34 b): a pause cuts at the academy's today.
    lines: bannerLines(pause, riyadhToday()),
    error: resume.isError ? pauseErrorText(resume.error) : null,
    showAsk: canChange && asking,
    showButtons: canChange && !asking,
    ask,
    busy: resume.isPending,
    confirmLabel: resume.isPending ? t.common.saving : c.resumeConfirm,
    confirm: () =>
      resume.isPending
        ? undefined
        : resume.mutate(undefined, { onSuccess: (result) => onNotice(resumedText(result)) }),
    cancelAsk: () => setAsking(false),
    buttons: [
      { label: c.resume, onPress: () => setAsking(true) },
      { label: c.changeUntil, onPress: () => setEditing(true) },
    ],
    editingPause: editing ? pause : null,
    closeEdit: () => setEditing(false),
    doneEdit: () => {
      setEditing(false);
      onNotice(c.saved);
    },
    ...bannerStyles(color),
  };
}

import { Button, Dialog, SegmentedControl, t, FormAlert } from '@ab/web-kit';
import type { CreateStudentValues } from '@/features/people/students/create/create-student';
import { DuplicateCompare } from './DuplicateCompare';
import { SiblingsStrip } from './SiblingsStrip';
import { useDuplicateDialog } from './use-duplicate-dialog';
import type { StudentRef } from '@ab/shared';

export interface DuplicateDialogProps {
  typed: CreateStudentValues;
  /** From the 409 body; never empty. */
  candidates: StudentRef[];
  error: string | null;
  focusMerge?: boolean;
  onClose: () => void;
  onMerge: (candidate: StudentRef) => void;
  onCreateAnyway: () => void;
}

/**
 * R-STU-03 duplicate warning (docs/07 §6 Dialog): calm saffron hollow glyph, no red. The typed
 * entry is compared field by field with the existing student, whose profile (guardian, program,
 * teacher, siblings) is fetched; until it arrives those cells stay empty.
 */
export function DuplicateDialog(props: DuplicateDialogProps) {
  const { typed, candidates, error, focusMerge, onClose, onMerge, onCreateAnyway } = props;
  const { candidate, setPickedId, profile, siblings } = useDuplicateDialog(candidates);
  if (!candidate) return null;

  const actions = (
    <>
      <Button variant="ghost" onClick={onClose}>
        {t.common.cancel}
      </Button>
      <Button variant="secondary" onClick={onCreateAnyway}>
        {t.students.createAnyway}
      </Button>
      <Button data-autofocus={focusMerge ? true : undefined} onClick={() => onMerge(candidate)}>
        {t.students.merge}
      </Button>
    </>
  );

  return (
    <Dialog
      title={t.students.duplicateTitle}
      description={t.students.duplicateWarning}
      glyph={{ tone: 'act', shape: 'hollow' }}
      onClose={onClose}
      hint={t.students.duplicateHint}
      actions={actions}
      layout="center"
    >
      {candidates.length > 1 && (
        <SegmentedControl
          label={t.students.duplicateCandidates}
          options={candidates.map((c) => ({ value: c.id, label: `${c.name} ${c.code ?? ''}` }))}
          value={candidate.id}
          onChange={setPickedId}
          className="mb-4"
        />
      )}
      <DuplicateCompare typed={typed} candidate={candidate} profile={profile} />
      {siblings.length > 0 && <SiblingsStrip siblings={siblings} />}
      {error && <FormAlert className="mt-4">{error}</FormAlert>}
    </Dialog>
  );
}

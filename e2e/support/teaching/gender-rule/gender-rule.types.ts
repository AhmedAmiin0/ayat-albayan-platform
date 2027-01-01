/** One family whose six girls each stand in another way to the same man (R-OPEN-01). */
export interface GirlsWorld {
  guardianId: string;
  man: { id: string; name: string };
  womanId: string;
  /** Only her file names him. */
  inFile: string;
  /** Only a running rule with him. */
  inRule: string;
  /** Only a lesson ahead with him. */
  inLesson: string;
  /** Only a rule with him whose last day is past: he is new to her again. */
  before: string;
  /** Only a running rule with the woman. */
  withWoman: string;
  /** Her file still names him, and the woman teaches her in a running rule. */
  passedOn: string;
  /** The lesson ahead of `inLesson`. */
  lessonId: string;
  lessonAt: Date;
}

export interface GirlRule {
  teacherId: string;
  studentId: string;
  from: string;
  /** The last day; null = the rule has none. */
  to: string | null;
}

export interface Trial {
  studentId: string;
  time: string;
}

/** What a saved booking of the man adds to. */
export interface Written {
  rules: number;
  lessons: number;
  files: number;
  messages: number;
}

/** Every colour of the lesson call screen (docs/79 §4), one set per theme. */
export interface CallPalette {
  ground: string;
  title: string;
  body: string;
  /** The live line and the footnote. */
  muted: string;
  /** The academy line above the arch. */
  academy: string;
  /** The arch, the rahl, the lantern's frame and the chevrons' family. */
  gold: string;
  /** The inner arch, drawn fainter than the outer one. */
  goldFaint: string;
  lanternGlow: string;
  lanternBody: string;
  avatarFill: string;
  avatarRing: string;
  avatarHalo: string;
  avatarLetter: string;
  pulse: string;
  /** The faint arcade of arches along the foot of the screen. */
  arcade: string;
  liveDot: string;
  liveGlow: string;
  chipFill: string;
  chipInk: string;
  chipEdge: string;
  track: string;
  trackEdge: string;
  slideInk: string;
  /** The band of light that sweeps across the slider. */
  shine: string;
  chevron: string;
  knob: string;
  knobIcon: string;
  knobHalo: string;
  declineFill: string;
  declineInk: string;
  declineEdge: string;
}

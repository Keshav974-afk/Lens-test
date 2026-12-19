import { BENCH } from './physics';
import { GameMode, LensType, ObjectZone, Question } from './types';

interface CaseBlueprint {
  caseKey: string;
  lensType: LensType;
  objectZone: ObjectZone;
  uRange: [number, number]; // in multiples of f (negative)
  fRange: [number, number]; // in px
  heightRange: [number, number]; // in px
  shortLabel: string;
  promptTitle: string;
  promptSubtitle: string;
  hints: [string, string];
}

export const CASE_BLUEPRINTS: CaseBlueprint[] = [
  // Convex Lens — All 6 textbook cases
  {
    caseKey: 'convex_infinity',
    lensType: 'convex',
    objectZone: 'infinity',
    uRange: [-10, -10],
    fRange: [108, 124],
    heightRange: [54, 54],
    shortLabel: 'Convex · At infinity',
    promptTitle: 'Object at infinity (Convex lens)',
    promptSubtitle:
      'Parallel light rays arrive from a distant object. Refract both rays and place the resulting image.',
    hints: [
      'Rays parallel to the principal axis converge through the right focal point F₂.',
      'The image is real, inverted, point-sized, and located right at F₂.',
    ],
  },
  {
    caseKey: 'convex_beyond_2f',
    lensType: 'convex',
    objectZone: 'beyond_2f',
    uRange: [-2.85, -2.55],
    fRange: [102, 114],
    heightRange: [60, 74],
    shortLabel: 'Convex · Beyond 2F₁',
    promptTitle: 'Object beyond 2F₁ (Convex lens)',
    promptSubtitle:
      'Draw two principal rays from the object tip, then place and classify the refracted image.',
    hints: [
      'Draw Ray 1 horizontally to the lens then through F₂, and Ray 2 straight through O.',
      'The rays cross between F₂ and 2F₂ below the axis (real, inverted, diminished).',
    ],
  },
  {
    caseKey: 'convex_at_2f',
    lensType: 'convex',
    objectZone: 'at_2f',
    uRange: [-2.0, -2.0],
    fRange: [106, 122],
    heightRange: [56, 70],
    shortLabel: 'Convex · At 2F₁',
    promptTitle: 'Object at 2F₁ (Convex lens)',
    promptSubtitle:
      'Construct the ray diagram for an object placed right at twice the focal length.',
    hints: [
      'Draw Ray 1 parallel to the axis then down through F₂; draw Ray 2 straight through O.',
      'Symmetric case: real, inverted, same-size image forms right at 2F₂.',
    ],
  },
  {
    caseKey: 'convex_between_f_2f',
    lensType: 'convex',
    objectZone: 'between_f_2f',
    uRange: [-1.62, -1.48],
    fRange: [94, 102],
    heightRange: [48, 56],
    shortLabel: 'Convex · Between F₁ & 2F₁',
    promptTitle: 'Object between F₁ and 2F₁ (Convex lens)',
    promptSubtitle:
      'Draw the principal rays to locate the enlarged image formed beyond the lens.',
    hints: [
      'Ray 1 refracts down through F₂; Ray 2 passes undeviated through O.',
      'The rays meet beyond 2F₂ below the axis — real, inverted, and magnified.',
    ],
  },
  {
    caseKey: 'convex_at_f',
    lensType: 'convex',
    objectZone: 'at_f',
    uRange: [-1.0, -1.0],
    fRange: [106, 120],
    heightRange: [52, 64],
    shortLabel: 'Convex · At F₁',
    promptTitle: 'Object at F₁ (Convex lens)',
    promptSubtitle:
      'Draw both principal rays from the focal point and decide where the image forms.',
    hints: [
      'Compare the slopes of the refracted Ray 1 (through F₂) and Ray 2 (through O).',
      'They emerge parallel and never intersect — select "Image at infinity" (real, inverted, infinitely large).',
    ],
  },
  {
    caseKey: 'convex_between_f_o',
    lensType: 'convex',
    objectZone: 'between_f_o',
    uRange: [-0.62, -0.54],
    fRange: [110, 124],
    heightRange: [44, 52],
    shortLabel: 'Convex · Between F₁ & O',
    promptTitle: 'Object between F₁ and O (Convex lens)',
    promptSubtitle:
      'Like a magnifying glass: construct the rays, extend them back mentally, and place the virtual image.',
    hints: [
      'Ray 1 (through F₂) and Ray 2 (through O) diverge on the right side — trace them backward behind the object.',
      'Switch the image style to Virtual (dashed): erect and magnified on the same side as the object.',
    ],
  },
  // Concave Lens — All textbook cases
  {
    caseKey: 'concave_infinity',
    lensType: 'concave',
    objectZone: 'infinity',
    uRange: [-10, -10],
    fRange: [108, 124],
    heightRange: [54, 54],
    shortLabel: 'Concave · At infinity',
    promptTitle: 'Object at infinity (Concave lens)',
    promptSubtitle:
      'Parallel rays enter a diverging lens. Draw how they spread out and mark the virtual focal image.',
    hints: [
      'A concave lens diverges parallel rays outward as if they originate from F₁ on the left.',
      'Switch image style to Virtual: a point-sized erect image appears right at F₁.',
    ],
  },
  {
    caseKey: 'concave_beyond_2f',
    lensType: 'concave',
    objectZone: 'beyond_2f',
    uRange: [-2.85, -2.45],
    fRange: [104, 118],
    heightRange: [64, 78],
    shortLabel: 'Concave · Beyond 2F₁',
    promptTitle: 'Object beyond 2F₁ (Concave lens)',
    promptSubtitle:
      'Draw the diverging principal rays and locate the virtual image on the object side.',
    hints: [
      'Ray 1 hits the lens parallel then diverges upward away from F₁. Ray 2 goes straight through O.',
      'Trace Ray 1 backward to F₁ — it meets Ray 2 between F₁ and O (virtual, erect, diminished).',
    ],
  },
  {
    caseKey: 'concave_at_2f',
    lensType: 'concave',
    objectZone: 'at_2f',
    uRange: [-2.0, -2.0],
    fRange: [108, 122],
    heightRange: [62, 74],
    shortLabel: 'Concave · At 2F₁',
    promptTitle: 'Object at 2F₁ (Concave lens)',
    promptSubtitle:
      'Construct both rays for an object at 2F₁ in front of a diverging lens and place the image.',
    hints: [
      'Ray 1 leaves the lens angled upward along the line from F₁; Ray 2 passes straight through O.',
      'The virtual, erect, diminished image always lies between F₁ and O.',
    ],
  },
  {
    caseKey: 'concave_between_f_2f',
    lensType: 'concave',
    objectZone: 'between_f_2f',
    uRange: [-1.55, -1.35],
    fRange: [110, 124],
    heightRange: [60, 74],
    shortLabel: 'Concave · Between F₁ & 2F₁',
    promptTitle: 'Object between F₁ and 2F₁ (Concave lens)',
    promptSubtitle:
      'Draw the diverging rays and determine the position and size of the virtual image.',
    hints: [
      'Connect F₁ to the point where Ray 1 hits the lens to find the exact diverging slope.',
      'Look where Ray 2 crosses that line: between F₁ and O, virtual, erect, and smaller than the object.',
    ],
  },
  {
    caseKey: 'concave_between_f_o',
    lensType: 'concave',
    objectZone: 'between_f_o',
    uRange: [-0.72, -0.58],
    fRange: [114, 128],
    heightRange: [58, 72],
    shortLabel: 'Concave · Between F₁ & O',
    promptTitle: 'Object between F₁ and O (Concave lens)',
    promptSubtitle:
      'Even close to a concave lens, what image forms? Draw the rays and check your answer.',
    hints: [
      'Ray 1 diverges upward away from F₁; Ray 2 goes straight through O.',
      'It forms a virtual, erect, diminished image closer to O than the object.',
    ],
  },
];

function randBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildQuestionFromBlueprint(bp: CaseBlueprint, idx: number): Question {
  const fPx = Math.round(randBetween(bp.fRange[0], bp.fRange[1]));
  const uUnits = randBetween(bp.uRange[0], bp.uRange[1]);
  const objectHeight = Math.round(randBetween(bp.heightRange[0], bp.heightRange[1]));
  const objectX =
    bp.objectZone === 'infinity'
      ? BENCH.AXIS_LEFT
      : Math.round(BENCH.OX + uUnits * fPx);

  // Pick a distinct starting X for Challenge mode where user drags the object too
  const candidateStarts = [
    Math.round(BENCH.OX - 2.9 * fPx),
    Math.round(BENCH.OX - 1.65 * fPx),
    Math.round(BENCH.OX - 0.65 * fPx),
  ].filter((x) => Math.abs(x - objectX) > 48 && x > 65);
  const startingObjectX =
    candidateStarts.length > 0
      ? candidateStarts[Math.floor(Math.random() * candidateStarts.length)]
      : Math.round(BENCH.OX - 2.5 * fPx);

  return {
    id: `${bp.caseKey}-${idx}-${Date.now()}`,
    caseKey: bp.caseKey,
    lensType: bp.lensType,
    fPx,
    objectZone: bp.objectZone,
    objectX,
    objectHeight,
    promptTitle: bp.promptTitle,
    promptSubtitle: bp.promptSubtitle,
    shortLabel: bp.shortLabel,
    hints: bp.hints,
    startingObjectX,
  };
}

export function generateSessionQuestions(mode: GameMode): Question[] {
  if (mode === 'convex') {
    return shuffle(CASE_BLUEPRINTS.filter((c) => c.lensType === 'convex')).map(
      (bp, i) => buildQuestionFromBlueprint(bp, i)
    );
  }
  if (mode === 'concave') {
    return shuffle(CASE_BLUEPRINTS.filter((c) => c.lensType === 'concave')).map(
      (bp, i) => buildQuestionFromBlueprint(bp, i)
    );
  }
  // Mixed: all 6 convex + 4 concave? Let's pick 8 balanced (5 convex + 3 concave)
  const convexPool = shuffle(CASE_BLUEPRINTS.filter((c) => c.lensType === 'convex')).slice(0, 5);
  const concavePool = shuffle(CASE_BLUEPRINTS.filter((c) => c.lensType === 'concave')).slice(0, 3);
  return shuffle([...convexPool, ...concavePool]).map((bp, i) =>
    buildQuestionFromBlueprint(bp, i)
  );
}

export function regenerateFromCaseKeys(caseKeys: string[]): Question[] {
  return caseKeys
    .map((key) => CASE_BLUEPRINTS.find((b) => b.caseKey === key))
    .filter((b): b is CaseBlueprint => Boolean(b))
    .map((bp, i) => buildQuestionFromBlueprint(bp, i));
}

export type LensType = 'convex' | 'concave';

export type ObjectZone =
  | 'infinity'
  | 'beyond_2f'
  | 'at_2f'
  | 'between_f_2f'
  | 'at_f'
  | 'between_f_o';

export type ImageNature = 'real' | 'virtual';
export type ImageOrientation = 'inverted' | 'erect';
export type ImageSize = 'point' | 'diminished' | 'same' | 'magnified' | 'infinite';

export type DrawingTool =
  | 'image'
  | 'object'
  | 'ray_parallel'
  | 'ray_center'
  | 'ray_focus'
  | 'erase';

export type GameMode = 'mixed' | 'convex' | 'concave' | 'sandbox';
export type DifficultyMode = 'standard' | 'challenge';

export type ScreenState = 'title' | 'playing' | 'summary' | 'sandbox';

export interface Point {
  x: number;
  y: number;
}

export interface RaySegment {
  id: string;
  kind: 'parallel' | 'center' | 'focus';
  start: Point;
  end: Point;
  dashed?: boolean;
}

export interface ImagePlacement {
  x: number; // SVG X coordinate
  height: number; // signed height in px (+ erect/up, - inverted/down)
  isPoint?: boolean; // for infinity object cases
  isAtInfinity?: boolean; // for object at F1 convex case
  isVirtual: boolean; // solid vs dashed
}

export interface ImagePropertiesAnswer {
  nature: ImageNature | null;
  orientation: ImageOrientation | null;
  size: ImageSize | null;
}

export interface ExactSolution {
  lensType: LensType;
  fPx: number;
  objectZone: ObjectZone;
  objectX: number; // SVG X (unused if at infinity)
  objectHeight: number; // positive px
  uUnits: number; // u / f (negative)
  vUnits: number | null; // null if at infinity
  vPx: number | null; // SVG offset from OX
  imageX: number | null; // SVG X
  imageHeight: number | null; // signed px (+ up, - down)
  magnification: number | null;
  isAtInfinity: boolean;
  isPointImage: boolean;
  nature: ImageNature;
  orientation: ImageOrientation;
  size: ImageSize;
  zoneLabel: string;
  idealRays: {
    id: string;
    kind: 'parallel' | 'center' | 'focus';
    segments: Array<{
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      dashed?: boolean;
      arrowAtMid?: boolean;
    }>;
  }[];
}

export interface Question {
  id: string;
  caseKey: string;
  lensType: LensType;
  fPx: number;
  objectZone: ObjectZone;
  objectX: number; // exact target X if finite
  objectHeight: number; // positive px
  promptTitle: string;
  promptSubtitle: string;
  shortLabel: string;
  hints: [string, string];
  startingObjectX: number; // used in challenge mode
}

export interface CheckCriterion {
  id: string;
  label: string;
  passed: boolean;
  points: number;
  maxPoints: number;
  feedback: string;
}

export interface DiagramGrade {
  passed: boolean;
  score: number;
  maxScore: number;
  criteria: CheckCriterion[];
  summary: string;
}

export interface RoundRecord {
  question: Question;
  grade: DiagramGrade;
  hintsUsed: number;
  scoreEarned: number;
}

export interface StoredProgress {
  bestScore: number;
  totalGames: number;
  totalCorrect: number;
  masteredCases: string[];
  soundEnabled: boolean;
}

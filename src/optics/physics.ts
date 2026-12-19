import {
  CheckCriterion,
  DiagramGrade,
  DifficultyMode,
  ExactSolution,
  ImagePlacement,
  ImagePropertiesAnswer,
  LensType,
  ObjectZone,
  Point,
  Question,
  RaySegment,
} from './types';

// Optical Bench SVG coordinate constants
export const BENCH = {
  VIEW_W: 1000,
  VIEW_H: 480,
  OX: 500, // Lens center X
  OY: 240, // Principal axis Y
  LENS_HALF_H: 158, // Half height of drawn lens
  AXIS_LEFT: 36,
  AXIS_RIGHT: 964,
} as const;

export function getSignedFocal(lensType: LensType, fPx: number): number {
  return lensType === 'convex' ? Math.abs(fPx) : -Math.abs(fPx);
}

export function classifyObjectZone(uUnits: number): ObjectZone {
  const absU = Math.abs(uUnits);
  if (absU > 4.2) return 'infinity';
  if (absU > 2.12) return 'beyond_2f';
  if (absU >= 1.88) return 'at_2f';
  if (absU > 1.12) return 'between_f_2f';
  if (absU >= 0.88) return 'at_f';
  return 'between_f_o';
}

export function zoneToLabel(zone: ObjectZone): string {
  switch (zone) {
    case 'infinity':
      return 'At infinity';
    case 'beyond_2f':
      return 'Beyond 2F₁';
    case 'at_2f':
      return 'At 2F₁';
    case 'between_f_2f':
      return 'Between F₁ and 2F₁';
    case 'at_f':
      return 'At F₁';
    case 'between_f_o':
      return 'Between F₁ and O';
  }
}

export function imageZoneLabel(
  lensType: LensType,
  objectZone: ObjectZone,
  vUnits: number | null
): string {
  if (objectZone === 'at_f' && lensType === 'convex') return 'At infinity';
  if (objectZone === 'infinity') {
    return lensType === 'convex' ? 'At F₂' : 'At F₁';
  }
  if (vUnits === null) return 'At infinity';
  if (lensType === 'concave') return 'Between F₁ and O';
  if (vUnits < 0) return 'Same side as object';
  if (vUnits < 1.88) return 'Between F₂ and 2F₂';
  if (vUnits <= 2.12) return 'At 2F₂';
  return 'Beyond 2F₂';
}

/**
 * Extend a ray starting at (x0, y0) in direction (dx, dy) until it exits the SVG viewport.
 */
function extendToBounds(
  x0: number,
  y0: number,
  dx: number,
  dy: number,
  minX = 24,
  maxX = BENCH.VIEW_W - 24,
  minY = 20,
  maxY = BENCH.VIEW_H - 20
): Point {
  if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return { x: x0, y: y0 };
  const ts: number[] = [];
  if (dx > 1e-6) ts.push((maxX - x0) / dx);
  if (dx < -1e-6) ts.push((minX - x0) / dx);
  if (dy > 1e-6) ts.push((maxY - y0) / dy);
  if (dy < -1e-6) ts.push((minY - y0) / dy);
  const posTs = ts.filter((t) => t > 0);
  const t = posTs.length ? Math.min(...posTs) : 0;
  return { x: x0 + dx * t, y: y0 + dy * t };
}

/**
 * Pure deterministic thin-lens solver.
 */
export function solveThinLens(
  lensType: LensType,
  fPx: number,
  objectZone: ObjectZone,
  objectX: number,
  objectHeight: number
): ExactSolution {
  const { OX, OY, AXIS_LEFT } = BENCH;
  const fSigned = getSignedFocal(lensType, fPx);

  // Special Case 1: Object at Infinity
  if (objectZone === 'infinity') {
    const beamH = 54;
    const isConvex = lensType === 'convex';
    const focusX = isConvex ? OX + fPx : OX - fPx;

    const upperOutEnd = isConvex
      ? extendToBounds(OX, OY - beamH, fPx, beamH)
      : extendToBounds(OX, OY - beamH, fPx, -beamH);
    const lowerOutEnd = isConvex
      ? extendToBounds(OX, OY + beamH, fPx, -beamH)
      : extendToBounds(OX, OY + beamH, fPx, beamH);

    const idealRays: ExactSolution['idealRays'] = [
      {
        id: 'ideal-parallel-top',
        kind: 'parallel',
        segments: [
          { x1: AXIS_LEFT + 12, y1: OY - beamH, x2: OX, y2: OY - beamH, arrowAtMid: true },
          {
            x1: OX,
            y1: OY - beamH,
            x2: upperOutEnd.x,
            y2: upperOutEnd.y,
            arrowAtMid: true,
          },
          ...(!isConvex
            ? [{ x1: OX, y1: OY - beamH, x2: focusX, y2: OY, dashed: true }]
            : []),
        ],
      },
      {
        id: 'ideal-parallel-bottom',
        kind: 'parallel',
        segments: [
          { x1: AXIS_LEFT + 12, y1: OY + beamH, x2: OX, y2: OY + beamH, arrowAtMid: true },
          {
            x1: OX,
            y1: OY + beamH,
            x2: lowerOutEnd.x,
            y2: lowerOutEnd.y,
            arrowAtMid: true,
          },
          ...(!isConvex
            ? [{ x1: OX, y1: OY + beamH, x2: focusX, y2: OY, dashed: true }]
            : []),
        ],
      },
    ];

    return {
      lensType,
      fPx,
      objectZone: 'infinity',
      objectX: AXIS_LEFT,
      objectHeight: beamH,
      uUnits: -Infinity,
      vUnits: isConvex ? 1 : -1,
      vPx: isConvex ? fPx : -fPx,
      imageX: focusX,
      imageHeight: 0,
      magnification: 0,
      isAtInfinity: false,
      isPointImage: true,
      nature: isConvex ? 'real' : 'virtual',
      orientation: isConvex ? 'inverted' : 'erect',
      size: 'point',
      zoneLabel: isConvex ? 'At F₂' : 'At F₁',
      idealRays,
    };
  }

  // Finite object
  const uPx = objectX - OX; // negative
  const uUnits = uPx / fPx;
  const tipY = OY - objectHeight;
  const denom = uPx + fSigned;
  const isAtInfinity = lensType === 'convex' && Math.abs(denom) < 2;

  const vPx = isAtInfinity ? null : (fSigned * uPx) / denom;
  const vUnits = vPx === null ? null : vPx / fPx;
  const imageX = vPx === null ? null : OX + vPx;
  const magnification = vPx === null ? null : vPx / uPx;
  const imageHeight = magnification === null ? null : objectHeight * magnification;

  // Nature, Orientation, Size classification
  let nature: ExactSolution['nature'] = 'real';
  let orientation: ExactSolution['orientation'] = 'inverted';
  let size: ExactSolution['size'] = 'same';

  if (isAtInfinity) {
    nature = 'real';
    orientation = 'inverted';
    size = 'infinite';
  } else if (vPx !== null && magnification !== null) {
    nature = vPx > 0 ? 'real' : 'virtual';
    orientation = magnification > 0 ? 'erect' : 'inverted';
    const absM = Math.abs(magnification);
    if (absM < 0.88) size = 'diminished';
    else if (absM <= 1.12) size = 'same';
    else size = 'magnified';
  }

  // Ideal Ray 1: Parallel to principal axis -> refracts via F2 (convex) or away from F1 (concave)
  const r1DirX = lensType === 'convex' ? fPx : fPx;
  const r1DirY = lensType === 'convex' ? objectHeight : -objectHeight;
  const r1OutEnd = extendToBounds(OX, tipY, r1DirX, r1DirY);
  const r1Segments: ExactSolution['idealRays'][number]['segments'] = [
    { x1: objectX, y1: tipY, x2: OX, y2: tipY, arrowAtMid: true },
    { x1: OX, y1: tipY, x2: r1OutEnd.x, y2: r1OutEnd.y, arrowAtMid: true },
  ];
  if (lensType === 'concave') {
    r1Segments.push({ x1: OX, y1: tipY, x2: OX - fPx, y2: OY, dashed: true });
  } else if (nature === 'virtual' && imageX !== null && imageHeight !== null) {
    r1Segments.push({ x1: OX, y1: tipY, x2: imageX, y2: OY - imageHeight, dashed: true });
  } else if (isAtInfinity) {
    // Extend backwards slightly to hint parallelism
    const r1Back = extendToBounds(OX, tipY, -r1DirX, -r1DirY);
    r1Segments.push({ x1: OX, y1: tipY, x2: r1Back.x, y2: r1Back.y, dashed: true });
  }

  // Ideal Ray 2: Through Optical Center O (undeviated)
  const r2DirX = OX - objectX;
  const r2DirY = OY - tipY;
  const r2OutEnd = extendToBounds(OX, OY, r2DirX, r2DirY);
  const r2Segments: ExactSolution['idealRays'][number]['segments'] = [
    { x1: objectX, y1: tipY, x2: OX, y2: OY, arrowAtMid: true },
    { x1: OX, y1: OY, x2: r2OutEnd.x, y2: r2OutEnd.y, arrowAtMid: true },
  ];
  if (nature === 'virtual' && imageX !== null && imageHeight !== null) {
    r2Segments.push({ x1: objectX, y1: tipY, x2: imageX, y2: OY - imageHeight, dashed: true });
  }

  const idealRays: ExactSolution['idealRays'] = [
    { id: 'ideal-parallel', kind: 'parallel', segments: r1Segments },
    { id: 'ideal-center', kind: 'center', segments: r2Segments },
  ];

  // Ideal Ray 3: Through F1 (convex) or aimed at F2 (concave) -> exits parallel
  if (objectZone !== 'at_f' && !(lensType === 'convex' && objectZone === 'between_f_o')) {
    const targetFX = lensType === 'convex' ? OX - fPx : OX + fPx;
    const dx = targetFX - objectX;
    if (Math.abs(dx) > 4) {
      const slope = (OY - tipY) / dx;
      const lensHitY = tipY + slope * (OX - objectX);
      if (Math.abs(lensHitY - OY) < BENCH.LENS_HALF_H + 14) {
        const r3OutEnd = extendToBounds(OX, lensHitY, 1, 0);
        const r3Segs: ExactSolution['idealRays'][number]['segments'] = [
          { x1: objectX, y1: tipY, x2: OX, y2: lensHitY, arrowAtMid: true },
          { x1: OX, y1: lensHitY, x2: r3OutEnd.x, y2: lensHitY, arrowAtMid: true },
        ];
        if (lensType === 'concave') {
          r3Segs.push({ x1: OX, y1: lensHitY, x2: targetFX, y2: OY, dashed: true });
          if (imageX !== null) {
            r3Segs.push({ x1: OX, y1: lensHitY, x2: imageX, y2: lensHitY, dashed: true });
          }
        }
        idealRays.push({ id: 'ideal-focus', kind: 'focus', segments: r3Segs });
      }
    }
  }

  return {
    lensType,
    fPx,
    objectZone,
    objectX,
    objectHeight,
    uUnits,
    vUnits,
    vPx,
    imageX,
    imageHeight,
    magnification,
    isAtInfinity,
    isPointImage: false,
    nature,
    orientation,
    size,
    zoneLabel: imageZoneLabel(lensType, objectZone, vUnits),
    idealRays,
  };
}

/**
 * Shortest distance from point P to infinite line through A and B.
 */
function pointToLineDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
  return Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / len;
}

/**
 * Angle error in degrees (0..90) ignoring segment direction flip.
 */
function segmentAngleToTarget(seg: RaySegment, targetSlope: number): number {
  const dx = seg.end.x - seg.start.x;
  const dy = seg.end.y - seg.start.y;
  if (Math.hypot(dx, dy) < 12) return 90;
  const a1 = Math.atan2(dy, dx);
  const a2 = Math.atan(targetSlope);
  let diff = Math.abs(a1 - a2) * (180 / Math.PI);
  diff = diff % 180;
  if (diff > 90) diff = 180 - diff;
  return diff;
}

/**
 * Evaluates a user's drawn rays against pure thin-lens ray rules.
 */
function evaluateRayParallel(
  rays: RaySegment[],
  solution: ExactSolution
): { passed: boolean; feedback: string } {
  const parallelRays = rays.filter((r) => r.kind === 'parallel' && !r.dashed);
  if (parallelRays.length === 0) {
    return {
      passed: false,
      feedback: 'Draw Ray 1 (Parallel) arriving horizontally at the lens, then refracting via the focal point.',
    };
  }

  const { OX, OY } = BENCH;
  const fPx = solution.fPx;

  if (solution.objectZone === 'infinity') {
    const focusPt = { x: solution.lensType === 'convex' ? OX + fPx : OX - fPx, y: OY };
    const refracted = parallelRays.filter(
      (r) => Math.max(r.start.x, r.end.x) > OX + 20 && Math.abs(r.end.y - r.start.y) > 8
    );
    const hitsFocus = refracted.some((r) => pointToLineDistance(focusPt, r.start, r.end) < 26);
    if (refracted.length === 0) {
      return {
        passed: false,
        feedback: `Bend the incoming parallel ray${
          solution.lensType === 'convex' ? ' toward F₂' : ' away from F₁'
        } after it hits the lens.`,
      };
    }
    return hitsFocus
      ? {
          passed: true,
          feedback:
            solution.lensType === 'convex'
              ? 'Parallel rays correctly converge through F₂.'
              : 'Parallel rays correctly diverge as if coming from F₁.',
        }
      : {
          passed: false,
          feedback:
            solution.lensType === 'convex'
              ? 'Aim the refracted ray straight through F₂ on the right.'
              : 'Angle the refracted ray so its dashed backward line passes through F₁.',
        };
  }

  const tipY = OY - solution.objectHeight;
  const objTip = { x: solution.objectX, y: tipY };
  const targetFocus =
    solution.lensType === 'convex' ? { x: OX + fPx, y: OY } : { x: OX - fPx, y: OY };

  // Check incident horizontal segment from left of lens to lens
  const hasIncident = parallelRays.some((r) => {
    const leftX = Math.min(r.start.x, r.end.x);
    const rightX = Math.max(r.start.x, r.end.x);
    const angleErr = segmentAngleToTarget(r, 0);
    const nearTip = pointToLineDistance(objTip, r.start, r.end) < 24;
    return leftX <= OX - 12 && rightX >= OX - 24 && angleErr < 12 && nearTip;
  });

  // Check refracted segment on right of lens directed through/from focus
  const expectedSlope =
    solution.lensType === 'convex'
      ? (OY - tipY) / fPx // slopes downward right
      : (tipY - OY) / fPx; // slopes upward right

  const hasRefracted = parallelRays.some((r) => {
    const leftX = Math.min(r.start.x, r.end.x);
    const rightX = Math.max(r.start.x, r.end.x);
    const angleErr = segmentAngleToTarget(r, expectedSlope);
    const hitsLensPoint = pointToLineDistance({ x: OX, y: tipY }, r.start, r.end) < 24;
    const alignedWithFocus = pointToLineDistance(targetFocus, r.start, r.end) < 26;
    return leftX <= OX + 24 && rightX >= OX + 35 && angleErr < 13 && hitsLensPoint && alignedWithFocus;
  });

  if (hasIncident && hasRefracted) {
    return {
      passed: true,
      feedback:
        solution.lensType === 'convex'
          ? 'Ray 1 enters parallel and refracts through F₂.'
          : 'Ray 1 enters parallel and diverges as if from F₁.',
    };
  }
  if (!hasIncident) {
    return {
      passed: false,
      feedback: 'Start Ray 1 horizontally from the object tip straight to the lens center line.',
    };
  }
  return {
    passed: false,
    feedback:
      solution.lensType === 'convex'
        ? 'After hitting the lens, bend Ray 1 straight through F₂.'
        : 'After hitting the lens, diverge Ray 1 upward aligned with F₁ behind the lens.',
  };
}

function evaluateRayCenter(
  rays: RaySegment[],
  solution: ExactSolution
): { passed: boolean; feedback: string } {
  const { OX, OY } = BENCH;

  if (solution.objectZone === 'infinity') {
    // Require 2 parallel ray pairs instead of optical center ray
    const parallelRays = rays.filter((r) => r.kind === 'parallel' && !r.dashed);
    const hasTop = parallelRays.some(
      (r) => Math.max(r.start.x, r.end.x) > OX + 20 && Math.min(r.start.y, r.end.y) < OY - 15
    );
    const hasBottom = parallelRays.some(
      (r) => Math.max(r.start.x, r.end.x) > OX + 20 && Math.max(r.start.y, r.end.y) > OY + 15
    );
    if (hasTop && hasBottom) {
      return {
        passed: true,
        feedback: 'Both upper and lower parallel rays are drawn through the lens.',
      };
    }
    return {
      passed: false,
      feedback: 'Draw at least two parallel rays — one above and one below the principal axis.',
    };
  }

  const centerRays = rays.filter((r) => r.kind === 'center' && !r.dashed);
  if (centerRays.length === 0) {
    return {
      passed: false,
      feedback: 'Draw Ray 2 (Optical Center) straight from the object tip through O without bending.',
    };
  }

  const objTip = { x: solution.objectX, y: OY - solution.objectHeight };
  const expectedSlope = (OY - objTip.y) / (OX - objTip.x);

  const valid = centerRays.some((r) => {
    const passesO = pointToLineDistance({ x: OX, y: OY }, r.start, r.end) < 22;
    const passesTip = pointToLineDistance(objTip, r.start, r.end) < 22;
    const angleErr = segmentAngleToTarget(r, expectedSlope);
    const crossesRight = Math.max(r.start.x, r.end.x) >= OX + 30;
    return passesO && passesTip && angleErr < 12 && crossesRight;
  });

  if (valid) {
    return {
      passed: true,
      feedback: 'Ray 2 passes cleanly straight through the optical center O.',
    };
  }
  return {
    passed: false,
    feedback: 'Make sure Ray 2 passes straight from the object tip through O and continues past the lens.',
  };
}

/**
 * Complete deterministic rubric grading for a player's diagram.
 */
export function gradeDiagram(
  question: Question,
  difficulty: DifficultyMode,
  userObjectX: number,
  userRays: RaySegment[],
  imagePlacement: ImagePlacement | null,
  properties: ImagePropertiesAnswer
): DiagramGrade {
  const solution = solveThinLens(
    question.lensType,
    question.fPx,
    question.objectZone,
    question.objectX,
    question.objectHeight
  );

  const criteria: CheckCriterion[] = [];

  // 1. Optional Object Placement criterion in Challenge mode (finite objects only)
  if (difficulty === 'challenge' && question.objectZone !== 'infinity') {
    const uUser = (userObjectX - BENCH.OX) / question.fPx;
    const zoneMatch = classifyObjectZone(uUser) === question.objectZone;
    const exactMatch =
      question.objectZone === 'at_2f' || question.objectZone === 'at_f'
        ? Math.abs(userObjectX - question.objectX) <= 22
        : zoneMatch;
    criteria.push({
      id: 'object-pos',
      label: 'Object placement',
      passed: exactMatch,
      points: exactMatch ? 15 : 0,
      maxPoints: 15,
      feedback: exactMatch
        ? `Object correctly placed (${zoneToLabel(question.objectZone).toLowerCase()}).`
        : `Move the blue object arrow to ${zoneToLabel(question.objectZone).toLowerCase()}.`,
    });
  }

  // 2. Ray 1 (Parallel -> Focus)
  const r1 = evaluateRayParallel(userRays, solution);
  criteria.push({
    id: 'ray-1',
    label: question.objectZone === 'infinity' ? 'Parallel ray path' : 'Ray 1 (Parallel → Focus)',
    passed: r1.passed,
    points: r1.passed ? 20 : 0,
    maxPoints: 20,
    feedback: r1.feedback,
  });

  // 3. Ray 2 (Optical Center or Second Parallel Ray)
  const r2 = evaluateRayCenter(userRays, solution);
  criteria.push({
    id: 'ray-2',
    label: question.objectZone === 'infinity' ? 'Both side rays' : 'Ray 2 (Through O)',
    passed: r2.passed,
    points: r2.passed ? 20 : 0,
    maxPoints: 20,
    feedback: r2.feedback,
  });

  // 4. Image placement (position, height, orientation, virtual/point/infinity)
  let imagePassed = false;
  let imageFeedback = '';

  if (solution.isAtInfinity) {
    imagePassed = Boolean(imagePlacement?.isAtInfinity);
    imageFeedback = imagePassed
      ? 'Correct — parallel emerging rays form the image at infinity.'
      : 'Since the object is at F₁, emerging rays are parallel: select "Image at infinity".';
  } else if (!imagePlacement) {
    imagePassed = false;
    imageFeedback = 'Place the image arrow on the optical bench using the Place Image tool.';
  } else if (imagePlacement.isAtInfinity) {
    imagePassed = false;
    imageFeedback = `This case forms a finite image ${solution.zoneLabel.toLowerCase()}, not at infinity.`;
  } else if (solution.isPointImage && solution.imageX !== null) {
    const xErr = Math.abs(imagePlacement.x - solution.imageX);
    const tinyOk = imagePlacement.isPoint || Math.abs(imagePlacement.height) <= 18;
    const virtOk =
      solution.nature === 'virtual' ? imagePlacement.isVirtual : !imagePlacement.isVirtual;
    imagePassed = xErr <= 30 && tinyOk && virtOk;
    if (imagePassed) {
      imageFeedback = `Point-sized image correctly placed ${solution.zoneLabel.toLowerCase()}.`;
    } else if (xErr > 30) {
      imageFeedback = `Place the point image right ${solution.zoneLabel.toLowerCase()}.`;
    } else if (!tinyOk) {
      imageFeedback = 'For an object at infinity, make the image point-sized (very small).';
    } else {
      imageFeedback =
        solution.nature === 'virtual'
          ? 'Mark the image as Virtual (dashed) for a concave lens.'
          : 'Mark the image as Real (solid) for a convex lens.';
    }
  } else if (solution.imageX !== null && solution.imageHeight !== null) {
    const xTolerance =
      solution.objectZone === 'between_f_2f' || solution.objectZone === 'between_f_o'
        ? question.fPx * 0.45
        : question.fPx * 0.34;
    const xErr = Math.abs(imagePlacement.x - solution.imageX);
    const signMatch =
      solution.orientation === 'inverted' ? imagePlacement.height < -6 : imagePlacement.height > 6;
    const virtMatch =
      solution.nature === 'virtual' ? imagePlacement.isVirtual : !imagePlacement.isVirtual;
    const hErr = Math.abs(Math.abs(imagePlacement.height) - Math.abs(solution.imageHeight));
    const sizeTolerance = Math.max(22, Math.abs(solution.imageHeight) * 0.38);

    const posOk = xErr <= xTolerance;
    const heightOk = hErr <= sizeTolerance;

    imagePassed = posOk && signMatch && virtMatch && heightOk;

    if (imagePassed) {
      imageFeedback = `Image accurately placed ${solution.zoneLabel.toLowerCase()} with correct height and style.`;
    } else if (!virtMatch) {
      imageFeedback =
        solution.nature === 'virtual'
          ? 'Switch the image style to Virtual (dashed) since rays only appear to meet.'
          : 'Switch the image style to Real (solid) since refracted rays actually meet.';
    } else if (!signMatch) {
      imageFeedback =
        solution.orientation === 'inverted'
          ? 'Flip the image downward — real images formed by a single lens are inverted.'
          : 'Point the image upward — virtual images formed by a single lens are erect.';
    } else if (!posOk) {
      imageFeedback = `Slide the image horizontally to where the rays intersect (${solution.zoneLabel.toLowerCase()}).`;
    } else {
      imageFeedback =
        Math.abs(imagePlacement.height) < Math.abs(solution.imageHeight)
          ? 'Drag the image tip taller to match where the rays cross.'
          : 'Drag the image tip shorter to match where the rays cross.';
    }
  }

  criteria.push({
    id: 'image-placement',
    label: 'Image position & height',
    passed: imagePassed,
    points: imagePassed ? 35 : 0,
    maxPoints: 35,
    feedback: imageFeedback,
  });

  // 5. Textbook Image Properties (Nature, Orientation, Size)
  const natureOk = properties.nature === solution.nature;
  const orientOk = properties.orientation === solution.orientation;
  const sizeOk = properties.size === solution.size;
  const propsScore = (natureOk ? 8 : 0) + (orientOk ? 8 : 0) + (sizeOk ? 9 : 0);
  const propsPassed = natureOk && orientOk && sizeOk;

  const missingLabels: string[] = [];
  if (!natureOk) missingLabels.push(`nature (${solution.nature})`);
  if (!orientOk) missingLabels.push(`orientation (${solution.orientation})`);
  if (!sizeOk) missingLabels.push(`size (${formatSizeLabel(solution.size)})`);

  criteria.push({
    id: 'image-properties',
    label: 'Image characteristics',
    passed: propsPassed,
    points: propsScore,
    maxPoints: 25,
    feedback: propsPassed
      ? `${capitalize(solution.nature)}, ${solution.orientation}, and ${formatSizeLabel(
          solution.size
        ).toLowerCase()} — exact match.`
      : `Check ${missingLabels.join(', ')}.`,
  });

  const score = criteria.reduce((acc, c) => acc + c.points, 0);
  const maxScore = criteria.reduce((acc, c) => acc + c.maxPoints, 0);
  const passed = criteria.every((c) => c.passed);

  return {
    passed,
    score,
    maxScore,
    criteria,
    summary: passed
      ? 'Exact ray diagram verified.'
      : 'Almost there — review the items marked below and adjust your diagram.',
  };
}

export function formatSizeLabel(size: ExactSolution['size']): string {
  switch (size) {
    case 'point':
      return 'Point-sized';
    case 'diminished':
      return 'Diminished';
    case 'same':
      return 'Same size';
    case 'magnified':
      return 'Magnified';
    case 'infinite':
      return 'Infinitely large';
  }
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Computes exact magnetic snap candidates on the optical bench.
 */
export function getSnapPoints(
  solution: { lensType: LensType; fPx: number; objectX: number; objectHeight: number; objectZone: ObjectZone }
): Array<{ x: number; y: number; label?: string }> {
  const { OX, OY } = BENCH;
  const f = solution.fPx;
  const pts: Array<{ x: number; y: number; label?: string }> = [
    { x: OX, y: OY, label: 'O' },
    { x: OX - f, y: OY, label: 'F₁' },
    { x: OX - 2 * f, y: OY, label: '2F₁' },
    { x: OX + f, y: OY, label: 'F₂' },
    { x: OX + 2 * f, y: OY, label: '2F₂' },
  ];

  if (solution.objectZone !== 'infinity') {
    pts.push({ x: solution.objectX, y: OY - solution.objectHeight, label: 'Object tip' });
    pts.push({ x: OX, y: OY - solution.objectHeight, label: 'Lens (parallel hit)' });
    // Ray 3 lens hit hint
    const targetFX = solution.lensType === 'convex' ? OX - f : OX + f;
    const dx = targetFX - solution.objectX;
    if (Math.abs(dx) > 6 && solution.objectZone !== 'at_f') {
      const slope = solution.objectHeight / dx;
      const hitY = OY - solution.objectHeight + slope * (OX - solution.objectX);
      if (Math.abs(hitY - OY) < BENCH.LENS_HALF_H + 12) {
        pts.push({ x: OX, y: hitY, label: 'Lens (focal hit)' });
      }
    }
  } else {
    pts.push({ x: OX, y: OY - 54, label: 'Lens (upper)' });
    pts.push({ x: OX, y: OY + 54, label: 'Lens (lower)' });
    pts.push({ x: BENCH.AXIS_LEFT + 12, y: OY - 54 });
    pts.push({ x: BENCH.AXIS_LEFT + 12, y: OY + 54 });
  }

  return pts;
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { BENCH, getSnapPoints, solveThinLens } from '../optics/physics';
import {
  DrawingTool,
  ExactSolution,
  ImagePlacement,
  LensType,
  ObjectZone,
  Point,
  RaySegment,
} from '../optics/types';

interface OpticalBenchProps {
  lensType: LensType;
  fPx: number;
  objectZone: ObjectZone;
  objectX: number;
  objectHeight: number;
  objectDraggable?: boolean;
  objectHeightDraggable?: boolean;
  onObjectChange?: (x: number, height: number) => void;

  activeTool: DrawingTool;
  drawDashed: boolean;
  rays: RaySegment[];
  onAddRay: (ray: RaySegment) => void;
  onRemoveRay: (id: string) => void;

  imagePlacement: ImagePlacement | null;
  onImageChange: (next: ImagePlacement) => void;

  showSolution: boolean;
  solution?: ExactSolution;
  verifiedCorrect?: boolean;
  sandboxMode?: boolean;
  onSnap?: () => void;
}

const RAY_COLORS: Record<RaySegment['kind'], string> = {
  parallel: '#d97706', // amber-600
  center: '#059669', // emerald-600
  focus: '#7c3aed', // violet-600
};

const SNAP_RADIUS_MOUSE = 18;
const SNAP_RADIUS_TOUCH = 34;

function renderMidArrow(x1: number, y1: number, x2: number, y2: number, color: string, key: string) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 36) return null;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <g key={key} transform={`translate(${mx}, ${my}) rotate(${angle})`}>
      <path d="M -5 -4 L 4 0 L -5 4" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function LensShape({ lensType, fPx }: { lensType: LensType; fPx: number }) {
  const { OX, OY, LENS_HALF_H } = BENCH;
  const topY = OY - LENS_HALF_H;
  const botY = OY + LENS_HALF_H;
  const edgeW = lensType === 'convex' ? 28 : 22;
  const waistW = lensType === 'convex' ? 0 : 7;

  const d =
    lensType === 'convex'
      ? `M ${OX} ${topY} Q ${OX + edgeW} ${OY} ${OX} ${botY} Q ${OX - edgeW} ${OY} ${OX} ${topY} Z`
      : `M ${OX - edgeW} ${topY} L ${OX + edgeW} ${topY} Q ${OX + waistW} ${OY} ${OX + edgeW} ${botY} L ${OX - edgeW} ${botY} Q ${OX - waistW} ${OY} ${OX - edgeW} ${topY} Z`;

  return (
    <g aria-label={lensType === 'convex' ? 'Convex lens' : 'Concave lens'}>
      {/* Vertical optical plane line (thin lens center) */}
      <line
        x1={OX}
        y1={topY - 24}
        x2={OX}
        y2={botY + 24}
        stroke="#64748b"
        strokeWidth={1}
        strokeDasharray="4 4"
        opacity={0.7}
      />
      {/* Glass body */}
      <path d={d} fill="url(#lensGlass)" stroke="#0284c7" strokeWidth={2} />
      {/* Subtle lens specular highlight */}
      {lensType === 'convex' ? (
        <path
          d={`M ${OX - 5} ${topY + 34} Q ${OX - 13} ${OY} ${OX - 5} ${botY - 34}`}
          fill="none"
          stroke="#ffffff"
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.65}
        />
      ) : (
        <>
          <line
            x1={OX - 12}
            y1={topY + 12}
            x2={OX - 4}
            y2={topY + 46}
            stroke="#ffffff"
            strokeWidth={2}
            strokeLinecap="round"
            opacity={0.6}
          />
          <line
            x1={OX + 12}
            y1={topY + 12}
            x2={OX + 4}
            y2={topY + 46}
            stroke="#ffffff"
            strokeWidth={2}
            strokeLinecap="round"
            opacity={0.45}
          />
        </>
      )}

      {/* Lens type label above */}
      <text
        x={OX}
        y={topY - 30}
        textAnchor="middle"
        className="fill-slate-700 text-[15px] font-semibold select-none"
      >
        {lensType === 'convex' ? 'Convex lens (converging)' : 'Concave lens (diverging)'}
      </text>

      {/* Focal length bracket indicator below bottom */}
      <g transform={`translate(0, ${botY + 26})`} opacity={0.72}>
        <line x1={OX} y1={0} x2={OX + fPx} y2={0} stroke="#64748b" strokeWidth={1} />
        <line x1={OX} y1={-4} x2={OX} y2={4} stroke="#64748b" strokeWidth={1} />
        <line x1={OX + fPx} y1={-4} x2={OX + fPx} y2={4} stroke="#64748b" strokeWidth={1} />
        <text
          x={OX + fPx / 2}
          y={18}
          textAnchor="middle"
          className="fill-slate-600 text-[14px] font-semibold font-mono-tabular select-none"
        >
          f
        </text>
      </g>
    </g>
  );
}

function UprightArrow({
  x,
  height,
  color,
  label,
  dashed = false,
  isPoint = false,
  opacity = 1,
  showHandles = false,
  onBasePointerDown,
  onTipPointerDown,
}: {
  x: number;
  height: number; // + upwards (erect), - downwards (inverted)
  color: string;
  label?: string;
  dashed?: boolean;
  isPoint?: boolean;
  opacity?: number;
  showHandles?: boolean;
  onBasePointerDown?: (e: React.PointerEvent) => void;
  onTipPointerDown?: (e: React.PointerEvent) => void;
}) {
  const { OY } = BENCH;
  const tipY = OY - height;
  const dir = height >= 0 ? -1 : 1; // -1 means pointing up in SVG coords
  const headLen = Math.min(13, Math.max(7, Math.abs(height) * 0.35));

  if (isPoint) {
    return (
      <g opacity={opacity}>
        <circle
          cx={x}
          cy={OY}
          r={6}
          fill={dashed ? '#ffffff' : color}
          stroke={color}
          strokeWidth={2.5}
          strokeDasharray={dashed ? '3 2' : undefined}
        />
        {label && (
          <text
            x={x}
            y={OY - 18}
            textAnchor="middle"
            fill={color}
            className="text-[14px] font-bold select-none"
          >
            {label}
          </text>
        )}
        {showHandles && (
          <circle
            cx={x}
            cy={OY}
            r={28}
            fill="transparent"
            className="cursor-ew-resize"
            onPointerDown={onBasePointerDown}
          />
        )}
      </g>
    );
  }

  const labelY = height >= 0 ? tipY - 14 : tipY + 24;

  return (
    <g opacity={opacity}>
      <line
        x1={x}
        y1={OY}
        x2={x}
        y2={tipY}
        stroke={color}
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeDasharray={dashed ? '6 4' : undefined}
      />
      <path
        d={`M ${x - 7} ${tipY - dir * headLen} L ${x} ${tipY} L ${x + 7} ${tipY - dir * headLen}`}
        fill="none"
        stroke={color}
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {label && (
        <text
          x={x}
          y={labelY}
          textAnchor="middle"
          fill={color}
          className="text-[14px] font-bold select-none"
        >
          {label}
        </text>
      )}
      {showHandles && (
        <>
          <circle
            cx={x}
            cy={OY}
            r={7}
            fill="#ffffff"
            stroke={color}
            strokeWidth={2.5}
          />
          <circle
            cx={x}
            cy={OY}
            r={28}
            fill="transparent"
            className="cursor-ew-resize"
            onPointerDown={onBasePointerDown}
          />
          <circle
            cx={x}
            cy={tipY}
            r={6.5}
            fill={color}
            stroke="#ffffff"
            strokeWidth={2.2}
          />
          <circle
            cx={x}
            cy={tipY}
            r={28}
            fill="transparent"
            className="cursor-ns-resize"
            onPointerDown={onTipPointerDown}
          />
        </>
      )}
    </g>
  );
}

export function OpticalBench({
  lensType,
  fPx,
  objectZone,
  objectX,
  objectHeight,
  objectDraggable = false,
  objectHeightDraggable = false,
  onObjectChange,
  activeTool,
  drawDashed,
  rays,
  onAddRay,
  onRemoveRay,
  imagePlacement,
  onImageChange,
  showSolution,
  solution: externalSolution,
  verifiedCorrect = false,
  sandboxMode = false,
  onSnap,
}: OpticalBenchProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const { VIEW_W, VIEW_H, OX, OY, AXIS_LEFT, AXIS_RIGHT } = BENCH;

  const [cursorPt, setCursorPt] = useState<Point | null>(null);
  const [snappedLabel, setSnappedLabel] = useState<string | null>(null);
  const [draftStart, setDraftStart] = useState<Point | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isTouchPointer, setIsTouchPointer] = useState(false);
  const [dragTarget, setDragTarget] = useState<
    null | 'image-base' | 'image-tip' | 'object-base' | 'object-tip'
  >(null);
  const lastSnapKeyRef = useRef<string | null>(null);

  // Center scroll horizontally around the lens when toggling mobile zoom
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !isZoomed) return;
    requestAnimationFrame(() => {
      el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
    });
  }, [isZoomed]);

  // Cancel unfinished ray if switching away from ray tool
  useEffect(() => {
    if (
      activeTool !== 'ray_parallel' &&
      activeTool !== 'ray_center' &&
      activeTool !== 'ray_focus'
    ) {
      setDraftStart(null);
    }
  }, [activeTool]);

  const computedSolution = useMemo(
    () => externalSolution ?? solveThinLens(lensType, fPx, objectZone, objectX, objectHeight),
    [externalSolution, lensType, fPx, objectZone, objectX, objectHeight]
  );

  const snapPoints = useMemo(
    () => getSnapPoints({ lensType, fPx, objectX, objectHeight, objectZone }),
    [lensType, fPx, objectX, objectHeight, objectZone]
  );

  const clientToSvg = (clientX: number, clientY: number): Point => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIEW_W,
      y: ((clientY - rect.top) / rect.height) * VIEW_H,
    };
  };

  const applySnap = (
    pt: Point,
    isRayStartOrEnd: boolean,
    pointerType = 'mouse'
  ): { point: Point; label: string | null } => {
    const clamped: Point = {
      x: Math.max(24, Math.min(VIEW_W - 24, pt.x)),
      y: Math.max(18, Math.min(VIEW_H - 18, pt.y)),
    };

    if (!isRayStartOrEnd) {
      return { point: clamped, label: null };
    }

    const radius = pointerType === 'touch' ? SNAP_RADIUS_TOUCH : SNAP_RADIUS_MOUSE;
    let best: { x: number; y: number; label?: string; d: number } | null = null;
    for (const sp of snapPoints) {
      const d = Math.hypot(clamped.x - sp.x, clamped.y - sp.y);
      if (d <= radius && (!best || d < best.d)) {
        best = { ...sp, d };
      }
    }

    if (best) {
      const key = `${Math.round(best.x)}_${Math.round(best.y)}`;
      if (lastSnapKeyRef.current !== key) {
        lastSnapKeyRef.current = key;
        onSnap?.();
      }
      return { point: { x: best.x, y: best.y }, label: best.label ?? null };
    }

    // Horizontal lock gently when dragging Ray 1 parallel near start Y
    const hLock = pointerType === 'touch' ? 16 : 10;
    if (draftStart && activeTool === 'ray_parallel' && Math.abs(clamped.y - draftStart.y) < hLock) {
      return {
        point: { x: clamped.x, y: draftStart.y },
        label: 'Horizontal',
      };
    }

    // Snap onto principal axis if very close
    if (Math.abs(clamped.y - OY) < (pointerType === 'touch' ? 15 : 9)) {
      return { point: { x: clamped.x, y: OY }, label: 'Principal axis' };
    }

    // Snap onto lens center plane if very close
    if (Math.abs(clamped.x - OX) < (pointerType === 'touch' ? 15 : 9)) {
      return { point: { x: OX, y: clamped.y }, label: 'Lens plane' };
    }

    lastSnapKeyRef.current = null;
    return { point: clamped, label: null };
  };

  const isRayTool =
    activeTool === 'ray_parallel' || activeTool === 'ray_center' || activeTool === 'ray_focus';

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (sandboxMode || activeTool === 'erase') return;
    if (dragTarget) return;

    const pType = e.pointerType || 'mouse';
    setIsTouchPointer(pType === 'touch');
    const raw = clientToSvg(e.clientX, e.clientY);

    if (isRayTool) {
      const { point } = applySnap(raw, true, pType);
      if (!draftStart) {
        setDraftStart(point);
        setCursorPt(point);
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } else {
        const len = Math.hypot(point.x - draftStart.x, point.y - draftStart.y);
        if (len >= 16) {
          const kind =
            activeTool === 'ray_parallel'
              ? 'parallel'
              : activeTool === 'ray_center'
              ? 'center'
              : 'focus';
          onAddRay({
            id: `ray-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            kind,
            start: draftStart,
            end: point,
            dashed: drawDashed,
          });
        }
        setDraftStart(null);
      }
      return;
    }

    if (activeTool === 'image') {
      // Snap X near focal markers if very close
      const fSnap = pType === 'touch' ? 20 : 12;
      let nextX = Math.max(AXIS_LEFT + 16, Math.min(AXIS_RIGHT - 16, raw.x));
      for (const markX of [OX - 2 * fPx, OX - fPx, OX + fPx, OX + 2 * fPx]) {
        if (Math.abs(nextX - markX) < fSnap) {
          nextX = markX;
          onSnap?.();
        }
      }
      // Keep distance away from lens center plane
      if (Math.abs(nextX - OX) < 16) nextX = nextX < OX ? OX - 20 : OX + 20;

      const rawHeight = OY - raw.y;
      const isPointClick = Math.abs(rawHeight) < (pType === 'touch' ? 18 : 14);
      const height = isPointClick
        ? 0
        : Math.max(-185, Math.min(185, rawHeight));
      onImageChange({
        x: Math.round(nextX),
        height: Math.round(height),
        isPoint: isPointClick,
        isAtInfinity: false,
        isVirtual: imagePlacement ? imagePlacement.isVirtual : lensType === 'concave',
      });
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pType = e.pointerType || 'mouse';
    const raw = clientToSvg(e.clientX, e.clientY);

    if (dragTarget === 'image-base' && imagePlacement) {
      let nextX = Math.max(AXIS_LEFT + 16, Math.min(AXIS_RIGHT - 16, raw.x));
      for (const markX of [OX - 2 * fPx, OX - fPx, OX + fPx, OX + 2 * fPx]) {
        if (Math.abs(nextX - markX) < 14) nextX = markX;
      }
      if (Math.abs(nextX - OX) < 14) nextX = nextX < OX ? OX - 16 : OX + 16;
      onImageChange({
        ...imagePlacement,
        x: Math.round(nextX),
        isAtInfinity: false,
      });
      return;
    }

    if (dragTarget === 'image-tip' && imagePlacement) {
      const rawH = OY - raw.y;
      const isPoint = Math.abs(rawH) < 10;
      onImageChange({
        ...imagePlacement,
        height: isPoint ? 0 : Math.round(Math.max(-185, Math.min(185, rawH))),
        isPoint,
        isAtInfinity: false,
      });
      return;
    }

    if (dragTarget === 'object-base' && onObjectChange) {
      let nextX = Math.max(AXIS_LEFT + 22, Math.min(OX - 28, raw.x));
      for (const markX of [OX - 2 * fPx, OX - fPx]) {
        if (Math.abs(nextX - markX) < 14) nextX = markX;
      }
      onObjectChange(Math.round(nextX), objectHeight);
      return;
    }

    if (dragTarget === 'object-tip' && onObjectChange && objectHeightDraggable) {
      const nextH = Math.round(Math.max(24, Math.min(125, OY - raw.y)));
      onObjectChange(objectX, nextH);
      return;
    }

    if (isRayTool) {
      const { point, label } = applySnap(raw, true, pType);
      setCursorPt(point);
      setSnappedLabel(label);
    } else {
      setCursorPt(null);
      setSnappedLabel(null);
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const pType = e.pointerType || 'mouse';
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (dragTarget) {
      setDragTarget(null);
      return;
    }
    if (isRayTool && draftStart) {
      const raw = clientToSvg(e.clientX, e.clientY);
      const { point } = applySnap(raw, true, pType);
      const len = Math.hypot(point.x - draftStart.x, point.y - draftStart.y);
      // If user dragged far enough, finish segment on pointer up; otherwise stay in click-click mode
      if (len >= 34) {
        const kind =
          activeTool === 'ray_parallel'
            ? 'parallel'
            : activeTool === 'ray_center'
            ? 'center'
            : 'focus';
        onAddRay({
          id: `ray-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind,
          start: draftStart,
          end: point,
          dashed: drawDashed,
        });
        setDraftStart(null);
      }
    }
  };

  const handleSvgPointerLeave = () => {
    setCursorPt(null);
    setSnappedLabel(null);
    if (!isRayTool) setDraftStart(null);
    setDragTarget(null);
  };

  // Focal marker points
  const axisMarks = [
    { x: OX - 2 * fPx, label: '2F₁' },
    { x: OX - fPx, label: 'F₁' },
    { x: OX, label: 'O' },
    { x: OX + fPx, label: 'F₂' },
    { x: OX + 2 * fPx, label: '2F₂' },
  ].filter((m) => m.x > AXIS_LEFT + 6 && m.x < AXIS_RIGHT - 6);

  // Subtle zone shading in Sandbox mode
  const draftColor =
    activeTool === 'ray_parallel'
      ? RAY_COLORS.parallel
      : activeTool === 'ray_center'
      ? RAY_COLORS.center
      : RAY_COLORS.focus;

  const cursorClass = dragTarget
    ? dragTarget.includes('tip')
      ? 'cursor-ns-resize'
      : 'cursor-ew-resize'
    : isRayTool
    ? 'cursor-crosshair'
    : activeTool === 'image' && !sandboxMode
    ? 'cursor-pointer'
    : activeTool === 'erase'
    ? 'cursor-not-allowed'
    : 'cursor-default';

  const imgColor = verifiedCorrect ? '#059669' : '#e11d48';

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-[#fbfcfd] shadow-xs">
      <div
        ref={scrollContainerRef}
        className={`w-full ${isZoomed ? 'overflow-x-auto' : 'overflow-hidden'}`}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className={`block h-auto ${
            isZoomed ? 'w-[760px] max-w-none' : 'w-full'
          } ${isZoomed && !isRayTool && !dragTarget ? 'touch-pan-x' : 'touch-none'} select-none drafting-paper ${cursorClass}`}
          onPointerDown={handleSvgPointerDown}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerLeave={handleSvgPointerLeave}
          onPointerCancel={handleSvgPointerLeave}
        >
        <defs>
          <linearGradient id="lensGlass" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.42" />
          </linearGradient>
        </defs>

        {/* Subtle fine optical axis ruler */}
        <line
          x1={AXIS_LEFT}
          y1={OY}
          x2={AXIS_RIGHT}
          y2={OY}
          stroke="#334155"
          strokeWidth={1.6}
        />
        {/* Left/Right axis end arrowheads */}
        <path d={`M ${AXIS_LEFT + 7} ${OY - 4} L ${AXIS_LEFT} ${OY} L ${AXIS_LEFT + 7} ${OY + 4}`} fill="none" stroke="#334155" strokeWidth={1.4} />
        <path d={`M ${AXIS_RIGHT - 7} ${OY - 4} L ${AXIS_RIGHT} ${OY} L ${AXIS_RIGHT - 7} ${OY + 4}`} fill="none" stroke="#334155" strokeWidth={1.4} />

        {/* Half-f minor ticks */}
        {[-3.5, -3, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3, 3.5].map((mul) => {
          const tx = OX + mul * fPx;
          if (tx < AXIS_LEFT + 18 || tx > AXIS_RIGHT - 18) return null;
          return (
            <line
              key={mul}
              x1={tx}
              y1={OY - 3}
              x2={tx}
              y2={OY + 3}
              stroke="#94a3b8"
              strokeWidth={1}
            />
          );
        })}

        {/* Principal axis label */}
        <text
          x={AXIS_RIGHT - 4}
          y={OY - 10}
          textAnchor="end"
          className="fill-slate-400 text-[10px] font-medium select-none"
        >
          Principal axis
        </text>

        {/* Lens geometry */}
        <LensShape lensType={lensType} fPx={fPx} />

        {/* Focal points F1, 2F1, O, F2, 2F2 */}
        {axisMarks.map((m) => (
          <g key={m.label}>
            <circle
              cx={m.x}
              cy={OY}
              r={m.label === 'O' ? 4.5 : 4.8}
              fill={m.label === 'O' ? '#0f172a' : '#ffffff'}
              stroke={m.label === 'O' ? '#0f172a' : '#0284c7'}
              strokeWidth={2.2}
            />
            <text
              x={m.x}
              y={OY + 27}
              textAnchor="middle"
              className="fill-slate-800 text-[15px] font-bold font-mono-tabular select-none"
            >
              {m.label}
            </text>
          </g>
        ))}

        {/* Infinity object visual cues */}
        {objectZone === 'infinity' && (
          <g opacity={0.85}>
            <text
              x={AXIS_LEFT + 14}
              y={OY - 84}
              className="fill-blue-700 text-[12px] font-semibold select-none"
            >
              Object at infinity (∞)
            </text>
            <text
              x={AXIS_LEFT + 14}
              y={OY - 68}
              className="fill-slate-500 text-[10.5px] select-none"
            >
              Incoming parallel light rays
            </text>
            {/* Reference incoming dashed guide arrows on left */}
            <g opacity={0.55}>
              <line
                x1={AXIS_LEFT + 12}
                y1={OY - 54}
                x2={AXIS_LEFT + 92}
                y2={OY - 54}
                stroke="#1d4ed8"
                strokeWidth={2.2}
              />
              {renderMidArrow(AXIS_LEFT + 12, OY - 54, AXIS_LEFT + 92, OY - 54, '#1d4ed8', 'inf-top')}
              <line
                x1={AXIS_LEFT + 12}
                y1={OY + 54}
                x2={AXIS_LEFT + 92}
                y2={OY + 54}
                stroke="#1d4ed8"
                strokeWidth={2.2}
              />
              {renderMidArrow(AXIS_LEFT + 12, OY + 54, AXIS_LEFT + 92, OY + 54, '#1d4ed8', 'inf-bot')}
            </g>
          </g>
        )}

        {/* Exact Solution Overlay (always active in Sandbox, toggleable after Check) */}
        {showSolution && (
          <g opacity={sandboxMode ? 0.96 : 0.78} pointerEvents="none">
            {computedSolution.idealRays.map((rayGroup) => {
              const color = RAY_COLORS[rayGroup.kind];
              return (
                <g key={rayGroup.id}>
                  {rayGroup.segments.map((seg, i) => (
                    <g key={`${rayGroup.id}-${i}`}>
                      <line
                        x1={seg.x1}
                        y1={seg.y1}
                        x2={seg.x2}
                        y2={seg.y2}
                        stroke={color}
                        strokeWidth={sandboxMode ? 2.2 : 2.1}
                        strokeDasharray={seg.dashed ? '6 5' : sandboxMode ? undefined : '10 4'}
                        strokeLinecap="round"
                        opacity={seg.dashed ? 0.78 : 0.92}
                      />
                      {seg.arrowAtMid &&
                        !seg.dashed &&
                        renderMidArrow(seg.x1, seg.y1, seg.x2, seg.y2, color, `${rayGroup.id}-arr-${i}`)}
                    </g>
                  ))}
                </g>
              );
            })}

            {/* Exact solution image arrow */}
            {!computedSolution.isAtInfinity &&
              computedSolution.imageX !== null &&
              computedSolution.imageHeight !== null && (
                <UprightArrow
                  x={computedSolution.imageX}
                  height={computedSolution.imageHeight}
                  color={sandboxMode ? '#e11d48' : '#0f766e'}
                  label={sandboxMode ? 'Image' : 'Exact image'}
                  dashed={computedSolution.nature === 'virtual'}
                  isPoint={computedSolution.isPointImage}
                  opacity={sandboxMode ? 1 : 0.85}
                />
              )}

            {computedSolution.isAtInfinity && (
              <text
                x={VIEW_W - 36}
                y={OY - 36}
                textAnchor="end"
                className="fill-teal-700 text-[12px] font-semibold select-none"
              >
                Parallel rays → Image at ∞
              </text>
            )}
          </g>
        )}

        {/* User Drawn Rays */}
        {!sandboxMode &&
          rays.map((ray) => {
            const color = RAY_COLORS[ray.kind];
            return (
              <g
                key={ray.id}
                className={activeTool === 'erase' ? 'cursor-pointer group' : undefined}
                onPointerDown={(e) => {
                  if (activeTool === 'erase') {
                    e.stopPropagation();
                    onRemoveRay(ray.id);
                  }
                }}
              >
                {/* Wider invisible hit zone for easier erasing */}
                {activeTool === 'erase' && (
                  <line
                    x1={ray.start.x}
                    y1={ray.start.y}
                    x2={ray.end.x}
                    y2={ray.end.y}
                    stroke="transparent"
                    strokeWidth={16}
                  />
                )}
                <line
                  x1={ray.start.x}
                  y1={ray.start.y}
                  x2={ray.end.x}
                  y2={ray.end.y}
                  stroke={color}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeDasharray={ray.dashed ? '6 5' : undefined}
                  className={activeTool === 'erase' ? 'group-hover:stroke-rose-600' : undefined}
                />
                {!ray.dashed &&
                  renderMidArrow(ray.start.x, ray.start.y, ray.end.x, ray.end.y, color, `u-arr-${ray.id}`)}
                <circle cx={ray.start.x} cy={ray.start.y} r={2.6} fill={color} />
                <circle cx={ray.end.x} cy={ray.end.y} r={2.6} fill={color} />
              </g>
            );
          })}

        {/* Active Ray Draft Preview */}
        {!sandboxMode && isRayTool && draftStart && cursorPt && (
          <g pointerEvents="none">
            <line
              x1={draftStart.x}
              y1={draftStart.y}
              x2={cursorPt.x}
              y2={cursorPt.y}
              stroke={draftColor}
              strokeWidth={2.2}
              strokeDasharray={drawDashed ? '5 4' : '4 3'}
              opacity={0.78}
            />
            <circle cx={draftStart.x} cy={draftStart.y} r={5} fill="#ffffff" stroke={draftColor} strokeWidth={2.2} />
            <circle cx={cursorPt.x} cy={cursorPt.y} r={4.5} fill={draftColor} />
          </g>
        )}

        {/* Snap Hover Reticle */}
        {!sandboxMode && isRayTool && cursorPt && (
          <g pointerEvents="none">
            <circle
              cx={cursorPt.x}
              cy={cursorPt.y}
              r={snappedLabel ? 8.5 : 5}
              fill="none"
              stroke={draftColor}
              strokeWidth={1.6}
              opacity={0.85}
            />
            {snappedLabel && (
              <text
                x={cursorPt.x}
                y={cursorPt.y - (isTouchPointer ? 26 : 16)}
                textAnchor="middle"
                fill="#0f172a"
                className="text-[13px] font-semibold select-none"
              >
                {snappedLabel}
              </text>
            )}
          </g>
        )}

        {/* User Placed Image Arrow */}
        {!sandboxMode && imagePlacement && !imagePlacement.isAtInfinity && (
          <UprightArrow
            x={imagePlacement.x}
            height={imagePlacement.height}
            color={imgColor}
            label={
              verifiedCorrect
                ? 'Your image ✓'
                : imagePlacement.isVirtual
                ? 'Image (virtual)'
                : 'Image (real)'
            }
            dashed={imagePlacement.isVirtual}
            isPoint={imagePlacement.isPoint}
            showHandles={activeTool === 'image'}
            onBasePointerDown={(e) => {
              e.stopPropagation();
              svgRef.current?.setPointerCapture?.(e.pointerId);
              setDragTarget('image-base');
            }}
            onTipPointerDown={(e) => {
              e.stopPropagation();
              svgRef.current?.setPointerCapture?.(e.pointerId);
              setDragTarget('image-tip');
            }}
          />
        )}

        {/* Object Arrow (finite cases) */}
        {objectZone !== 'infinity' && (
          <UprightArrow
            x={objectX}
            height={objectHeight}
            color="#1d4ed8"
            label="Object"
            showHandles={objectDraggable}
            onBasePointerDown={(e) => {
              if (!objectDraggable) return;
              e.stopPropagation();
              svgRef.current?.setPointerCapture?.(e.pointerId);
              setDragTarget('object-base');
            }}
            onTipPointerDown={(e) => {
              if (!objectHeightDraggable) return;
              e.stopPropagation();
              svgRef.current?.setPointerCapture?.(e.pointerId);
              setDragTarget('object-tip');
            }}
          />
        )}

        {/* User selected Image at Infinity indicator */}
        {!sandboxMode && imagePlacement?.isAtInfinity && (
          <g pointerEvents="none">
            <rect
              x={VIEW_W - 224}
              y={24}
              width={200}
              height={32}
              rx={8}
              fill={verifiedCorrect ? '#ecfdf5' : '#fff1f2'}
              stroke={verifiedCorrect ? '#059669' : '#e11d48'}
              strokeWidth={1.5}
            />
            <text
              x={VIEW_W - 124}
              y={45}
              textAnchor="middle"
              fill={verifiedCorrect ? '#047857' : '#be123c'}
              className="text-[12px] font-semibold select-none"
            >
              Image marked at infinity (∞)
            </text>
          </g>
        )}
      </svg>
      </div>

      {/* Subtle bottom instruction strip inside canvas container */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-500 sm:px-4">
        <span className="min-w-0 flex-1 leading-snug">
          {sandboxMode
            ? 'Drag the blue object arrow along the axis or resize its tip.'
            : activeTool === 'image'
            ? 'Tap bench to place image. Drag base or tip handle to adjust.'
            : activeTool === 'erase'
            ? 'Tap any drawn ray on the bench to remove it.'
            : draftStart
            ? 'Tap or release at the end point to finish this ray.'
            : 'Drag (or tap 2 points) to draw a ray. Snaps to O, F₁, F₂ & tip.'}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          {draftStart && (
            <button
              type="button"
              onClick={() => setDraftStart(null)}
              className="whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel ray
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsZoomed((z) => !z)}
            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 whitespace-nowrap rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 sm:hidden"
            aria-label={isZoomed ? 'Fit bench to screen' : 'Zoom in optical bench'}
          >
            {isZoomed ? (
              <>
                <ZoomOut className="h-3.5 w-3.5" />
                Fit
              </>
            ) : (
              <>
                <ZoomIn className="h-3.5 w-3.5" />
                Zoom
              </>
            )}
          </button>
          {!sandboxMode && (
            <span className="font-mono-tabular hidden shrink-0 text-slate-400 sm:inline">
              f = {Math.round(fPx)} px
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

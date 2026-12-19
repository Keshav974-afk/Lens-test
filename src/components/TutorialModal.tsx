import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface TutorialModalProps {
  open: boolean;
  isPlaying: boolean;
  onClose: () => void;
  onStartPlaying: () => void;
}

interface TutorialStep {
  title: string;
  subtitle: string;
  tip: string;
  renderGraphic: () => React.ReactNode;
}

function StepBenchFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#fbfcfd]">
      <svg
        viewBox="0 0 460 220"
        className="mx-auto block h-auto max-h-[34dvh] w-full max-w-[460px] select-none drafting-paper sm:max-h-none"
      >
        <defs>
          <linearGradient id="tutLensGlass" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.45" />
          </linearGradient>
        </defs>
        {/* Principal axis */}
        <line x1="20" y1="115" x2="440" y2="115" stroke="#475569" strokeWidth="1.5" />
        {/* Center line */}
        <line x1="230" y1="22" x2="230" y2="200" stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1.1" />
        {/* Convex lens default */}
        <path
          d="M 230 30 Q 248 115 230 198 Q 212 115 230 30 Z"
          fill="url(#tutLensGlass)"
          stroke="#0284c7"
          strokeWidth="2"
        />
        {/* Focal marks: f = 70 -> 2F1=90, F1=160, O=230, F2=300, 2F2=370 */}
        {[
          { x: 90, label: '2F₁' },
          { x: 160, label: 'F₁' },
          { x: 230, label: 'O' },
          { x: 300, label: 'F₂' },
          { x: 370, label: '2F₂' },
        ].map((m) => (
          <g key={m.label}>
            <circle
              cx={m.x}
              cy={115}
              r={4}
              fill={m.label === 'O' ? '#0f172a' : '#ffffff'}
              stroke={m.label === 'O' ? '#0f172a' : '#0284c7'}
              strokeWidth="2"
            />
            <text
              x={m.x}
              y={137}
              textAnchor="middle"
              className="fill-slate-800 text-[13px] font-mono-tabular font-bold"
            >
              {m.label}
            </text>
          </g>
        ))}
        {children}
      </svg>
    </div>
  );
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: '1. Read the question & spot the lens',
    subtitle:
      'Each round shows either a convex (converging) or concave (diverging) lens with focal marks 2F₁, F₁, O, F₂, and 2F₂. In Standard mode the blue object is already placed for you. In Challenge mode, drag the object to the requested zone first.',
    tip: 'On phones, tap Zoom below the bench to widen the diagram and scroll smoothly.',
    renderGraphic: () => (
      <StepBenchFrame>
        {/* Object at x=62 (beyond 2F1) */}
        <line x1="62" y1="115" x2="62" y2="67" stroke="#1d4ed8" strokeWidth="3" strokeLinecap="round" />
        <path d="M 56 76 L 62 67 L 68 76" fill="none" stroke="#1d4ed8" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <text x="62" y="55" textAnchor="middle" className="fill-blue-700 text-[13px] font-bold">
          Object
        </text>
        {/* Highlight ring around F2 and 2F1 */}
        <circle cx="90" cy="115" r="14" fill="none" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="3 2" />
        <circle cx="300" cy="115" r="14" fill="none" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="3 2" />
        <text x="230" y="21" textAnchor="middle" className="fill-slate-800 text-[13px] font-semibold">
          Convex lens (converging)
        </text>
      </StepBenchFrame>
    ),
  },
  {
    title: '2. Draw Ray 1 — Parallel to Focus',
    subtitle:
      'Select "1. Parallel ray". Drag (or tap start then end) from the object tip horizontally to the lens center line. Then draw the second segment bending through F₂ (for convex) or diverging upward away from F₁ (for concave).',
    tip: 'Endpoints magnetically snap to the object tip, lens plane, O, F₁, and F₂ so your angles stay accurate.',
    renderGraphic: () => (
      <StepBenchFrame>
        {/* Object at x=62, tip y=67 */}
        <line x1="62" y1="115" x2="62" y2="67" stroke="#1d4ed8" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 56 76 L 62 67 L 68 76" fill="none" stroke="#1d4ed8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        {/* Ray 1 horizontal segment */}
        <line x1="62" y1="67" x2="230" y2="67" stroke="#d97706" strokeWidth="2.9" strokeLinecap="round" />
        <path d="M 142 62 L 152 67 L 142 72" fill="none" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Ray 1 refracted through F2(300,115): slope = 48/70 -> at x=400, y=183.6 */}
        <line x1="230" y1="67" x2="400" y2="184" stroke="#d97706" strokeWidth="2.9" strokeLinecap="round" />
        <path d="M 262 84 L 270 95 L 257 93" fill="none" stroke="#d97706" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Snap markers */}
        <circle cx="62" cy="67" r="7.5" fill="none" stroke="#d97706" strokeWidth="2.2" />
        <circle cx="230" cy="67" r="7.5" fill="none" stroke="#d97706" strokeWidth="2.2" />
        <circle cx="300" cy="115" r="7.5" fill="none" stroke="#d97706" strokeWidth="2.2" />
        <text x="146" y="51" textAnchor="middle" className="fill-amber-700 text-[12.5px] font-bold">
          A: Parallel
        </text>
        <text x="346" y="99" textAnchor="middle" className="fill-amber-700 text-[12.5px] font-bold">
          B: Through F₂
        </text>
      </StepBenchFrame>
    ),
  },
  {
    title: '3. Draw Ray 2 — Straight through O',
    subtitle:
      'Switch to "2. Center O". Draw one straight line from the object tip through the optical center O and continue past the lens without bending. Optionally add "3. Focal ray" to double-check the intersection.',
    tip: 'Use the Solid / Dashed toggle for virtual extensions behind the lens, and Erase or Undo anytime.',
    renderGraphic: () => (
      <StepBenchFrame>
        {/* Object at x=62, tip y=67 */}
        <line x1="62" y1="115" x2="62" y2="67" stroke="#1d4ed8" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 56 76 L 62 67 L 68 76" fill="none" stroke="#1d4ed8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        {/* Ray 1 already drawn (slightly muted) */}
        <line x1="62" y1="67" x2="230" y2="67" stroke="#d97706" strokeWidth="2.2" opacity="0.55" />
        <line x1="230" y1="67" x2="400" y2="184" stroke="#d97706" strokeWidth="2.2" opacity="0.55" />
        {/* Ray 2 through O(230,115): slope = 48/168 = 0.2857 -> at x=415, y=167.8 */}
        <line x1="62" y1="67" x2="415" y2="168" stroke="#059669" strokeWidth="2.9" strokeLinecap="round" />
        <circle cx="230" cy="115" r="8.5" fill="none" stroke="#059669" strokeWidth="2.2" />
        {/* Intersection ring: u=-168, f=70 -> v=120 -> x=350, h=-34.3 -> y=149.3 */}
        <circle cx="350" cy="149" r="9.5" fill="none" stroke="#e11d48" strokeWidth="2.2" strokeDasharray="3 2" />
        <text x="348" y="185" textAnchor="middle" className="fill-rose-600 text-[12.5px] font-bold">
          Rays cross here
        </text>
      </StepBenchFrame>
    ),
  },
  {
    title: '4. Place & style the image',
    subtitle:
      'Pick "Place image" and click/tap where the rays intersect. Drag the base dot left or right to position the image, and drag the tip handle up or down to set height and orientation (erect or inverted).',
    tip: 'Switch Real (solid) vs Virtual (dashed) below the bench. Use "Point image" for object at ∞, or "At infinity (∞)" when a convex object sits at F₁.',
    renderGraphic: () => (
      <StepBenchFrame>
        {/* Object */}
        <line x1="62" y1="115" x2="62" y2="67" stroke="#1d4ed8" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 56 76 L 62 67 L 68 76" fill="none" stroke="#1d4ed8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        {/* Muted rays */}
        <line x1="62" y1="67" x2="230" y2="67" stroke="#d97706" strokeWidth="1.9" opacity="0.45" />
        <line x1="230" y1="67" x2="400" y2="184" stroke="#d97706" strokeWidth="1.9" opacity="0.45" />
        <line x1="62" y1="67" x2="415" y2="168" stroke="#059669" strokeWidth="1.9" opacity="0.45" />
        {/* Placed real inverted image at x=350, tip y=149 */}
        <line x1="350" y1="115" x2="350" y2="149" stroke="#e11d48" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M 344 140 L 350 149 L 356 140" fill="none" stroke="#e11d48" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        {/* Base & tip drag handles */}
        <circle cx="350" cy="115" r="6" fill="#ffffff" stroke="#e11d48" strokeWidth="2.4" />
        <circle cx="350" cy="149" r="5.5" fill="#e11d48" stroke="#ffffff" strokeWidth="2" />
        <text x="350" y="96" textAnchor="middle" className="fill-rose-600 text-[12px] font-bold">
          ← Slide base →
        </text>
        <text x="350" y="182" textAnchor="middle" className="fill-rose-600 text-[12px] font-bold">
          ↕ Drag tip
        </text>
      </StepBenchFrame>
    ),
  },
  {
    title: '5. Classify & check your diagram',
    subtitle:
      'Choose the image Nature (Real / Virtual), Orientation (Inverted / Erect), and Size. Tap "Check Diagram" to grade every part instantly using exact thin-lens physics — no AI needed.',
    tip: 'Desktop shortcuts: 1, 2, 3 for rays · M place image · E erase · Z undo · Enter check.',
    renderGraphic: () => (
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
        <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] sm:gap-2 sm:text-xs">
          <div className="truncate rounded-lg border border-slate-900 bg-slate-900 px-1.5 py-2 font-semibold text-white">
            Real
          </div>
          <div className="truncate rounded-lg border border-slate-900 bg-slate-900 px-1.5 py-2 font-semibold text-white">
            Inverted
          </div>
          <div className="truncate rounded-lg border border-slate-900 bg-slate-900 px-1.5 py-2 font-semibold text-white">
            Diminished
          </div>
        </div>
        <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/80 p-3 text-left text-xs text-emerald-900">
          <p className="font-bold">Exact ray diagram verified · 100/100</p>
          <ul className="mt-1.5 grid grid-cols-1 gap-1 text-[11px] text-emerald-800 sm:grid-cols-2">
            <li>✓ Ray 1 (Parallel → Focus)</li>
            <li>✓ Ray 2 (Through O)</li>
            <li>✓ Image position &amp; height</li>
            <li>✓ Image characteristics</li>
          </ul>
        </div>
        <p className="mt-3 text-center text-[11px] leading-snug text-slate-500">
          Toggle <strong>Show solution</strong> anytime to overlay the exact mathematical rays.
        </p>
      </div>
    ),
  },
];

export function TutorialModal({ open, isPlaying, onClose, onStartPlaying }: TutorialModalProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    setStepIdx(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') setStepIdx((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1));
      else if (e.key === 'ArrowLeft') setStepIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const step = TUTORIAL_STEPS[stepIdx];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === TUTORIAL_STEPS.length - 1;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    const dy = e.changedTouches[0].clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    // Ignore vertical scrolling gestures
    if (Math.abs(dy) > Math.abs(dx) || Math.abs(dx) < 48) return;
    if (dx < 0 && !isLast) setStepIdx((i) => i + 1);
    else if (dx > 0 && !isFirst) setStepIdx((i) => i - 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-subtle-pop flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-xl"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-title"
      >
        {/* Header */}
        <div className="shrink-0 border-b border-slate-200 bg-white px-4 pb-3 pt-2 sm:px-6 sm:py-4">
          <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono-tabular text-[11px] font-medium text-slate-500 sm:text-xs">
                How to use · Step {stepIdx + 1} of {TUTORIAL_STEPS.length}
              </p>
              <h2
                id="tutorial-title"
                className="font-display mt-0.5 text-base font-bold leading-snug text-slate-900 sm:text-xl"
              >
                {step.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mr-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:mr-0 sm:h-9 sm:w-9"
              aria-label="Close tutorial"
            >
              <X className="h-5 w-5 sm:h-4 sm:w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable step content */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-6 sm:py-5">
          {step.renderGraphic()}

          <p className="mt-3.5 text-sm leading-relaxed text-slate-700 sm:mt-4">{step.subtitle}</p>
          <p className="mt-2.5 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 sm:mt-3 sm:px-3.5 sm:py-2.5">
            <strong className="text-slate-800">Tip:</strong> {step.tip}
          </p>
          <p className="mt-2 text-center text-[11px] text-slate-400 sm:hidden">
            Swipe left or right to switch steps
          </p>
        </div>

        {/* Footer navigation */}
        <div className="shrink-0 border-t border-slate-200 bg-slate-50/70 px-4 pt-2 pb-safe sm:px-6 sm:py-3.5">
          {/* Clickable step dots with generous touch padding */}
          <div className="mb-1.5 flex items-center justify-center gap-0.5 sm:mb-3 sm:gap-1">
            {TUTORIAL_STEPS.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStepIdx(i)}
                aria-label={`Go to step ${i + 1}`}
                className="flex min-h-[32px] items-center justify-center px-1.5 sm:min-h-0 sm:p-1"
              >
                <span
                  className={`block h-2 rounded-full transition-all ${
                    i === stepIdx ? 'w-6 bg-slate-900' : 'w-2 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              disabled={isFirst}
              className="inline-flex min-h-[44px] whitespace-nowrap shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40 sm:min-h-[40px]"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>

            {isLast ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (!isPlaying) onStartPlaying();
                }}
                className="inline-flex min-h-[44px] flex-1 whitespace-nowrap shrink-0 items-center justify-center rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 sm:min-h-[40px] sm:flex-none"
              >
                {isPlaying ? 'Back to diagram' : 'Start playing'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIdx((i) => Math.min(TUTORIAL_STEPS.length - 1, i + 1))}
                className="inline-flex min-h-[44px] flex-1 whitespace-nowrap shrink-0 items-center justify-center gap-1 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 sm:min-h-[40px] sm:flex-none"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

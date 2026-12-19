import React, { useState } from 'react';
import { ArrowRight, Compass, Layers, Ruler, SlidersHorizontal } from 'lucide-react';
import { DifficultyMode, GameMode, StoredProgress } from '../optics/types';

interface TitleScreenProps {
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  difficulty: DifficultyMode;
  onSelectDifficulty: (diff: DifficultyMode) => void;
  progress: StoredProgress;
  onStart: () => void;
  onOpenRules: () => void;
  onOpenTutorial: () => void;
}

const MODE_OPTIONS: Array<{
  id: GameMode;
  title: string;
  meta: string;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'mixed',
    title: 'Mixed Challenge',
    meta: '8 questions',
    description: 'Random mix of converging and diverging lens image cases.',
    icon: <Layers className="h-5 w-5 text-sky-700" />,
  },
  {
    id: 'convex',
    title: 'Convex Lens',
    meta: '6 cases',
    description: 'All classic converging cases from infinity to inside F₁.',
    icon: <Compass className="h-5 w-5 text-amber-700" />,
  },
  {
    id: 'concave',
    title: 'Concave Lens',
    meta: '5 cases',
    description: 'Diverging lens diagrams producing virtual, diminished images.',
    icon: <Ruler className="h-5 w-5 text-emerald-700" />,
  },
  {
    id: 'sandbox',
    title: 'Sandbox Lab',
    meta: 'Free explore',
    description: 'Drag any object and focal length to inspect live exact rays.',
    icon: <SlidersHorizontal className="h-5 w-5 text-slate-700" />,
  },
];

export function TitleScreen({
  selectedMode,
  onSelectMode,
  difficulty,
  onSelectDifficulty,
  progress,
  onStart,
  onOpenRules,
  onOpenTutorial,
}: TitleScreenProps) {
  const [previewLens, setPreviewLens] = useState<'convex' | 'concave'>('convex');

  return (
    <main className="mx-auto flex w-full max-w-[1160px] flex-1 flex-col justify-center px-4 py-6 sm:px-6 sm:py-10">
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left: Editorial headline + action */}
        <div className="flex flex-col justify-center lg:col-span-7">
          <p className="mb-2.5 text-xs font-medium text-slate-500 sm:mb-3 sm:text-sm">
            Thin-lens ray construction · Deterministic physics check
          </p>
          <h1
            className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl"
            style={{ textWrap: 'balance' }}
          >
            Build ray diagrams. Check every image by exact optics.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:mt-4 sm:text-base">
            Draw principal rays on a drafting grid, place the formed image, and classify its nature,
            orientation, and size for both convex and concave lenses. Graded purely by geometric
            thin-lens equations.
          </p>

          {/* Saved stats as unboxed typographic metadata */}
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 font-mono-tabular sm:mt-6 sm:text-sm">
            <span>Best score: {progress.bestScore}</span>
            <span aria-hidden="true">·</span>
            <span>Mastered: {progress.masteredCases.length} / 11</span>
            <span aria-hidden="true">·</span>
            <span>Played: {progress.totalGames}</span>
          </div>

          {/* Difficulty selector (only shown for game modes) */}
          {selectedMode !== 'sandbox' && (
            <div className="mt-6 flex flex-col gap-2 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <span className="text-xs font-medium text-slate-500">Difficulty:</span>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 p-1 sm:inline-flex">
                <button
                  type="button"
                  onClick={() => onSelectDifficulty('standard')}
                  className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:min-h-0 ${
                    difficulty === 'standard'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Standard
                </button>
                <button
                  type="button"
                  onClick={() => onSelectDifficulty('challenge')}
                  className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors sm:min-h-0 ${
                    difficulty === 'challenge'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Place object too
                </button>
              </div>
            </div>
          )}

          {/* Primary CTA row */}
          <div className="mt-6 flex flex-col items-stretch gap-3 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <button
              type="button"
              onClick={onStart}
              className="inline-flex min-h-[48px] w-full whitespace-nowrap shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 sm:w-auto"
            >
              {selectedMode === 'sandbox' ? 'Open Sandbox Lab' : 'Start Game'}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenTutorial}
              className="min-h-[44px] whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 sm:min-h-[48px]"
            >
              How to use
            </button>
            <button
              type="button"
              onClick={onOpenRules}
              className="min-h-[44px] whitespace-nowrap shrink-0 text-center text-sm font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-900 hover:decoration-slate-500 sm:min-h-0 sm:text-left"
            >
              Ray rules
            </button>
          </div>
        </div>

        {/* Right: Crisp interactive lens preview SVG */}
        <div className="flex flex-col justify-center lg:col-span-5">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
              <span className="text-xs font-medium text-slate-500">Live preview</span>
              <div className="inline-flex items-center gap-1 rounded-md bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewLens('convex')}
                  className={`whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    previewLens === 'convex'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Convex
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLens('concave')}
                  className={`whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                    previewLens === 'concave'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Concave
                </button>
              </div>
            </div>

            <svg viewBox="0 0 420 230" className="block h-auto w-full drafting-paper">
              <defs>
                <linearGradient id="previewGlass" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.45" />
                  <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.45" />
                </linearGradient>
              </defs>
              {/* Principal axis */}
              <line x1="18" y1="115" x2="402" y2="115" stroke="#475569" strokeWidth="1.2" />
              {/* Vertical optical center line */}
              <line x1="210" y1="24" x2="210" y2="206" stroke="#94a3b8" strokeDasharray="3 3" strokeWidth="1" />

              {previewLens === 'convex' ? (
                <g>
                  <path
                    d="M 210 34 Q 228 115 210 196 Q 192 115 210 34 Z"
                    fill="url(#previewGlass)"
                    stroke="#0284c7"
                    strokeWidth="1.8"
                  />
                  {/* Object beyond 2F1: u = -138, h = 44, f = 65 -> v = +122.9, x = 333, h = -39.2 (tip y = 154.2) */}
                  <line x1="72" y1="115" x2="72" y2="71" stroke="#1d4ed8" strokeWidth="2.8" strokeLinecap="round" />
                  <path d="M 67 79 L 72 71 L 77 79" fill="none" stroke="#1d4ed8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  {/* Ray 1: parallel -> F2 (275,115) -> slope 44/65 = 0.677 -> at x=365, y=176 */}
                  <line x1="72" y1="71" x2="210" y2="71" stroke="#d97706" strokeWidth="1.9" />
                  <line x1="210" y1="71" x2="365" y2="176" stroke="#d97706" strokeWidth="1.9" />
                  {/* Ray 2: through O (210,115) -> slope 44/138 = 0.319 -> at x=365, y=164.4 */}
                  <line x1="72" y1="71" x2="365" y2="164" stroke="#059669" strokeWidth="1.9" />
                  {/* Real inverted image */}
                  <line x1="333" y1="115" x2="333" y2="154" stroke="#e11d48" strokeWidth="2.8" strokeLinecap="round" />
                  <path d="M 328 146 L 333 154 L 338 146" fill="none" stroke="#e11d48" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  <text x="333" y="172" textAnchor="middle" className="fill-rose-600 text-[10px] font-semibold">
                    Real · Inverted
                  </text>
                </g>
              ) : (
                <g>
                  <path
                    d="M 196 34 L 224 34 Q 214 115 224 196 L 196 196 Q 206 115 196 34 Z"
                    fill="url(#previewGlass)"
                    stroke="#0284c7"
                    strokeWidth="1.8"
                  />
                  {/* Object at x=92, h=48; f=-65 (F1=145) -> v=-41.9 -> x=168, h=+17 (tip y=98) */}
                  <line x1="92" y1="115" x2="92" y2="67" stroke="#1d4ed8" strokeWidth="2.8" strokeLinecap="round" />
                  <path d="M 87 75 L 92 67 L 97 75" fill="none" stroke="#1d4ed8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  {/* Ray 1 parallel then diverges from F1(145,115) -> slope -48/65 -> at x=318, y=-13 */}
                  <line x1="92" y1="67" x2="210" y2="67" stroke="#d97706" strokeWidth="1.9" />
                  <line x1="210" y1="67" x2="318" y2="-13" stroke="#d97706" strokeWidth="1.9" />
                  <line x1="210" y1="67" x2="145" y2="115" stroke="#d97706" strokeWidth="1.7" strokeDasharray="5 4" />
                  {/* Ray 2 through O (210,115) -> slope 48/118 = 0.407 -> at x=365, y=178 */}
                  <line x1="92" y1="67" x2="365" y2="178" stroke="#059669" strokeWidth="1.9" />
                  {/* Virtual erect image at (168, 98) */}
                  <line x1="168" y1="115" x2="168" y2="98" stroke="#e11d48" strokeWidth="2.8" strokeDasharray="4 3" strokeLinecap="round" />
                  <path d="M 163 104 L 168 98 L 173 104" fill="none" stroke="#e11d48" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  <text x="168" y="88" textAnchor="middle" className="fill-rose-600 text-[10px] font-semibold">
                    Virtual · Erect
                  </text>
                </g>
              )}

              {/* Focal markers */}
              {[80, 145, 210, 275, 340].map((mx, i) => {
                const labels = ['2F₁', 'F₁', 'O', 'F₂', '2F₂'];
                return (
                  <g key={labels[i]}>
                    <circle
                      cx={mx}
                      cy={115}
                      r={mx === 210 ? 3 : 3}
                      fill={mx === 210 ? '#0f172a' : '#ffffff'}
                      stroke={mx === 210 ? '#0f172a' : '#0284c7'}
                      strokeWidth={1.6}
                    />
                    <text
                      x={mx}
                      y={132}
                      textAnchor="middle"
                      className="fill-slate-600 text-[10px] font-mono-tabular font-semibold"
                    >
                      {labels[i]}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Mode Selection Strip */}
      <section className="mt-8 grid grid-cols-1 gap-3 sm:mt-12 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {MODE_OPTIONS.map((opt) => {
          const active = selectedMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onSelectMode(opt.id)}
              className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all sm:p-5 ${
                active
                  ? 'border-slate-900 bg-white shadow-xs ring-1 ring-slate-900'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="mb-3 flex w-full items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100">
                  {opt.icon}
                </div>
                <span className="text-xs font-medium text-slate-500">{opt.meta}</span>
              </div>
              <h2 className="font-display text-base font-semibold text-slate-900">{opt.title}</h2>
              <p className="mt-1 text-sm leading-snug text-slate-600">{opt.description}</p>
            </button>
          );
        })}
      </section>

      {/* Quiet 3-step quick overview */}
      <section className="mt-8 border-t border-slate-200 pt-6 sm:mt-10 sm:pt-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-900">How it works</h2>
          <button
            type="button"
            onClick={onOpenTutorial}
            className="text-xs font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-slate-900"
          >
            Open step-by-step tutorial
          </button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-3 sm:gap-6">
          <div>
            <p className="font-semibold text-slate-900">01. Draw two rays</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Drag or tap from the object tip using Parallel → Focus and Center O tools. Snap guides keep lines accurate.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-900">02. Place the image</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Tap where rays meet, drag the base or tip to match size and orientation, and pick Real (solid) or Virtual (dashed).
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-900">03. Check by exact math</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Select nature, orientation, and size, then tap Check Diagram for instant thin-lens grading and solution overlay.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

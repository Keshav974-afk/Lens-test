import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface RayRulesGuideProps {
  open: boolean;
  onClose: () => void;
}

export function RayRulesGuide({ open, onClose }: RayRulesGuideProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-subtle-pop max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl border border-slate-200 bg-white shadow-xl sm:rounded-xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ray-guide-title"
      >
        <div className="sticky top-0 z-10 border-b border-slate-200 bg-white px-4 pb-3 pt-2 sm:px-6 sm:py-4">
          <div className="mx-auto mb-2.5 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <h2 id="ray-guide-title" className="font-display text-lg font-bold text-slate-900 sm:text-xl">
              Thin-Lens Ray Diagram Rules
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:h-8 sm:w-8"
              aria-label="Close guide"
            >
              <X className="h-5 w-5 sm:h-4 sm:w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-5 p-4 pb-safe sm:space-y-6 sm:p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-sm font-semibold text-amber-700">Ray 1 · Parallel rule</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Enter parallel to the principal axis. In a <strong>convex</strong> lens it bends
                through <strong>F₂</strong>. In a <strong>concave</strong> lens it diverges away as
                if coming from <strong>F₁</strong>.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-sm font-semibold text-emerald-700">Ray 2 · Optical center</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                A ray aimed straight at the optical center <strong>O</strong> passes straight
                through <strong>undeviated</strong> in both convex and concave lenses.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-sm font-semibold text-violet-700">Ray 3 · Focal rule (optional)</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                A ray through <strong>F₁</strong> (convex) or aimed toward <strong>F₂</strong>{' '}
                (concave) exits <strong>parallel</strong> to the principal axis.
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Quick reference — Image cases
            </h3>
            <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Lens</th>
                    <th className="px-4 py-2.5">Object position</th>
                    <th className="px-4 py-2.5">Image position</th>
                    <th className="px-4 py-2.5">Nature &amp; size</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-4 py-2 font-medium">Convex</td>
                    <td className="px-4 py-2">At infinity</td>
                    <td className="px-4 py-2 font-mono-tabular">At F₂</td>
                    <td className="px-4 py-2">Real, inverted, point-sized</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-medium">Convex</td>
                    <td className="px-4 py-2">Beyond 2F₁</td>
                    <td className="px-4 py-2 font-mono-tabular">Between F₂ and 2F₂</td>
                    <td className="px-4 py-2">Real, inverted, diminished</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-medium">Convex</td>
                    <td className="px-4 py-2 font-mono-tabular">At 2F₁</td>
                    <td className="px-4 py-2 font-mono-tabular">At 2F₂</td>
                    <td className="px-4 py-2">Real, inverted, same size</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-medium">Convex</td>
                    <td className="px-4 py-2 font-mono-tabular">Between F₁ and 2F₁</td>
                    <td className="px-4 py-2 font-mono-tabular">Beyond 2F₂</td>
                    <td className="px-4 py-2">Real, inverted, magnified</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-medium">Convex</td>
                    <td className="px-4 py-2 font-mono-tabular">At F₁</td>
                    <td className="px-4 py-2">At infinity</td>
                    <td className="px-4 py-2">Real, inverted, infinitely large</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-medium">Convex</td>
                    <td className="px-4 py-2 font-mono-tabular">Between F₁ and O</td>
                    <td className="px-4 py-2">Same side as object</td>
                    <td className="px-4 py-2">Virtual, erect, magnified</td>
                  </tr>
                  <tr className="bg-slate-50/40">
                    <td className="px-4 py-2 font-medium">Concave</td>
                    <td className="px-4 py-2">At infinity</td>
                    <td className="px-4 py-2 font-mono-tabular">At F₁</td>
                    <td className="px-4 py-2">Virtual, erect, point-sized</td>
                  </tr>
                  <tr className="bg-slate-50/40">
                    <td className="px-4 py-2 font-medium">Concave</td>
                    <td className="px-4 py-2">Anywhere finite</td>
                    <td className="px-4 py-2 font-mono-tabular">Between F₁ and O</td>
                    <td className="px-4 py-2">Virtual, erect, diminished</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span className="font-mono-tabular">Thin-lens equation: 1/f = 1/v − 1/u · m = v/u</span>
            <button
              type="button"
              onClick={onClose}
              className="whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { RoundRecord } from '../optics/types';

interface SummaryScreenProps {
  records: RoundRecord[];
  totalScore: number;
  bestScore: number;
  onPlayAgain: () => void;
  onRetryMissed: () => void;
  onReturnHome: () => void;
}

export function SummaryScreen({
  records,
  totalScore,
  bestScore,
  onPlayAgain,
  onRetryMissed,
  onReturnHome,
}: SummaryScreenProps) {
  const correctCount = records.filter((r) => r.grade.passed).length;
  const accuracy = records.length ? Math.round((correctCount / records.length) * 100) : 0;
  const missedRecords = records.filter((r) => !r.grade.passed);

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-6 sm:px-6 sm:py-10">
      <div className="animate-subtle-pop rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
        <p className="text-xs font-medium text-slate-500">Round complete</p>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {accuracy === 100
            ? 'Every ray diagram verified.'
            : accuracy >= 60
            ? 'Strong optics accuracy.'
            : 'Good practice — review the missed cases below.'}
        </h1>

        <div className="mt-5 grid grid-cols-3 gap-2 border-y border-slate-100 py-4 font-mono-tabular sm:mt-6 sm:gap-4 sm:py-5">
          <div>
            <p className="text-[11px] text-slate-500 sm:text-xs">Score</p>
            <p className="mt-1 text-lg font-bold text-slate-900 sm:text-2xl">{totalScore}</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 sm:text-xs">Accuracy</p>
            <p className="mt-1 text-lg font-bold text-slate-900 sm:text-2xl">
              {correctCount}/{records.length}{' '}
              <span className="block text-xs font-medium text-slate-500 sm:inline sm:text-2xl sm:font-bold sm:text-slate-900">
                ({accuracy}%)
              </span>
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-500 sm:text-xs">Best score</p>
            <p className="mt-1 text-lg font-bold text-slate-900 sm:text-2xl">{bestScore}</p>
          </div>
        </div>

        <div className="mt-5 space-y-2 sm:mt-6 sm:space-y-2.5">
          {records.map((rec, i) => (
            <div
              key={`${rec.question.id}-${i}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2.5 text-sm sm:gap-4 sm:px-4 sm:py-3"
            >
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                {rec.grade.passed ? (
                  <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="h-4.5 w-4.5 shrink-0 text-rose-600" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-slate-900 sm:text-sm">
                    {rec.question.shortLabel}
                  </p>
                  <p className="truncate text-[11px] text-slate-500 sm:text-xs">
                    {rec.grade.passed
                      ? 'Verified correct'
                      : rec.grade.criteria
                          .filter((c) => !c.passed)
                          .map((c) => c.label)
                          .join(', ')}
                  </p>
                </div>
              </div>
              <span className="font-mono-tabular shrink-0 text-xs font-semibold text-slate-700">
                +{rec.scoreEarned} pts
              </span>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex min-h-[44px] w-full whitespace-nowrap shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 sm:w-auto"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
          {missedRecords.length > 0 && (
            <button
              type="button"
              onClick={onRetryMissed}
              className="min-h-[44px] w-full whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 sm:w-auto"
            >
              Retry Missed ({missedRecords.length})
            </button>
          )}
          <button
            type="button"
            onClick={onReturnHome}
            className="min-h-[44px] whitespace-nowrap shrink-0 text-center text-sm font-medium text-slate-500 hover:text-slate-900 sm:ml-auto sm:min-h-0"
          >
            Change Mode
          </button>
        </div>
      </div>
    </main>
  );
}

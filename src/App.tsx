import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Eraser,
  Eye,
  EyeOff,
  HelpCircle,
  Lightbulb,
  Menu,
  MoveVertical,
  RotateCcw,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { OpticalBench } from './components/OpticalBench';
import { RayRulesGuide } from './components/RayRulesGuide';
import { SummaryScreen } from './components/SummaryScreen';
import { TitleScreen } from './components/TitleScreen';
import { TutorialModal } from './components/TutorialModal';
import {
  BENCH,
  classifyObjectZone,
  formatSizeLabel,
  gradeDiagram,
  solveThinLens,
  zoneToLabel,
} from './optics/physics';
import { generateSessionQuestions, regenerateFromCaseKeys } from './optics/questions';
import {
  playCorrectSound,
  playFinishSound,
  playRayPlaceSound,
  playRetrySound,
  playSnapSound,
} from './optics/sound';
import { loadProgress, saveProgress } from './optics/storage';
import {
  DiagramGrade,
  DifficultyMode,
  DrawingTool,
  GameMode,
  ImageNature,
  ImageOrientation,
  ImagePlacement,
  ImagePropertiesAnswer,
  ImageSize,
  LensType,
  Question,
  RaySegment,
  RoundRecord,
  ScreenState,
  StoredProgress,
} from './optics/types';

const EMPTY_PROPERTIES: ImagePropertiesAnswer = {
  nature: null,
  orientation: null,
  size: null,
};

const SIZE_OPTIONS: Array<{ value: ImageSize; label: string }> = [
  { value: 'point', label: 'Point-sized' },
  { value: 'diminished', label: 'Diminished' },
  { value: 'same', label: 'Same size' },
  { value: 'magnified', label: 'Magnified' },
  { value: 'infinite', label: 'Infinitely large' },
];

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('title');
  const [selectedMode, setSelectedMode] = useState<GameMode>('mixed');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('standard');
  const [progress, setProgress] = useState<StoredProgress>(() => loadProgress());
  const [rulesOpen, setRulesOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const rubricRef = useRef<HTMLDivElement | null>(null);

  // Active game session state
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [records, setRecords] = useState<RoundRecord[]>([]);
  const [totalScore, setTotalScore] = useState(0);
  const [streak, setStreak] = useState(0);

  // Per-question working diagram state
  const [activeTool, setActiveTool] = useState<DrawingTool>('ray_parallel');
  const [drawDashed, setDrawDashed] = useState(false);
  const [rays, setRays] = useState<RaySegment[]>([]);
  const [userObjectX, setUserObjectX] = useState(BENCH.OX - 220);
  const [imagePlacement, setImagePlacement] = useState<ImagePlacement | null>(null);
  const [properties, setProperties] = useState<ImagePropertiesAnswer>(EMPTY_PROPERTIES);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [grade, setGrade] = useState<DiagramGrade | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const [hasRecordedCurrent, setHasRecordedCurrent] = useState(false);

  // Sandbox Lab state
  const [sandboxLens, setSandboxLens] = useState<LensType>('convex');
  const [sandboxF, setSandboxF] = useState(110);
  const [sandboxObjX, setSandboxObjX] = useState(BENCH.OX - 250);
  const [sandboxObjH, setSandboxObjH] = useState(64);

  const currentQuestion = questions[currentIdx] ?? null;

  const updateProgress = useCallback((updater: (prev: StoredProgress) => StoredProgress) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const resetDiagramForQuestion = useCallback(
    (q: Question, diff: DifficultyMode) => {
      setRays([]);
      setImagePlacement(null);
      setProperties(EMPTY_PROPERTIES);
      setHintsUsed(0);
      setGrade(null);
      setShowSolution(false);
      setHasRecordedCurrent(false);
      setDrawDashed(false);
      setActiveTool('ray_parallel');
      setUserObjectX(diff === 'challenge' && q.objectZone !== 'infinity' ? q.startingObjectX : q.objectX);
    },
    []
  );

  const startSession = useCallback(
    (mode: GameMode, diff: DifficultyMode = difficulty) => {
      setSelectedMode(mode);
      setMobileMenuOpen(false);
      if (mode === 'sandbox') {
        setScreen('sandbox');
        return;
      }
      const generated = generateSessionQuestions(mode);
      setQuestions(generated);
      setCurrentIdx(0);
      setRecords([]);
      setTotalScore(0);
      setStreak(0);
      resetDiagramForQuestion(generated[0], diff);
      setScreen('playing');
    },
    [difficulty, resetDiagramForQuestion]
  );

  const retryMissed = useCallback(() => {
    const missedKeys = records.filter((r) => !r.grade.passed).map((r) => r.question.caseKey);
    if (missedKeys.length === 0) return;
    const regenerated = regenerateFromCaseKeys(missedKeys);
    setQuestions(regenerated);
    setCurrentIdx(0);
    setRecords([]);
    setTotalScore(0);
    setStreak(0);
    resetDiagramForQuestion(regenerated[0], difficulty);
    setScreen('playing');
  }, [records, difficulty, resetDiagramForQuestion]);

  const handleAddRay = useCallback(
    (ray: RaySegment) => {
      setRays((prev) => [...prev, ray]);
      setGrade(null);
      playRayPlaceSound(progress.soundEnabled);
    },
    [progress.soundEnabled]
  );

  const handleRemoveRay = useCallback((id: string) => {
    setRays((prev) => prev.filter((r) => r.id !== id));
    setGrade(null);
  }, []);

  const handleUndoRay = useCallback(() => {
    setRays((prev) => prev.slice(0, -1));
    setGrade(null);
  }, []);

  const handleCheck = useCallback(() => {
    if (!currentQuestion) return;
    const result = gradeDiagram(
      currentQuestion,
      difficulty,
      userObjectX,
      rays,
      imagePlacement,
      properties
    );
    setGrade(result);

    // On mobile/tablet stacked layouts, gently bring the grading feedback into view
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      requestAnimationFrame(() => {
        rubricRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    if (result.passed) {
      playCorrectSound(progress.soundEnabled);
      if (!hasRecordedCurrent) {
        const hintPenalty = hintsUsed * 10;
        const streakBonus = streak >= 1 ? Math.min(20, streak * 5) : 0;
        const earned = Math.max(20, Math.round((result.score / result.maxScore) * 100) - hintPenalty + streakBonus);
        setTotalScore((prev) => prev + earned);
        setStreak((prev) => prev + 1);
        setRecords((prev) => [
          ...prev,
          { question: currentQuestion, grade: result, hintsUsed, scoreEarned: earned },
        ]);
        setHasRecordedCurrent(true);
        updateProgress((prev) => ({
          ...prev,
          totalCorrect: prev.totalCorrect + 1,
          masteredCases: prev.masteredCases.includes(currentQuestion.caseKey)
            ? prev.masteredCases
            : [...prev.masteredCases, currentQuestion.caseKey],
        }));
      }
    } else {
      playRetrySound(progress.soundEnabled);
    }
  }, [
    currentQuestion,
    difficulty,
    userObjectX,
    rays,
    imagePlacement,
    properties,
    hasRecordedCurrent,
    hintsUsed,
    streak,
    progress.soundEnabled,
    updateProgress,
  ]);

  const handleNext = useCallback(() => {
    if (!currentQuestion) return;
    // Record current attempt if user skips/advances without passing
    let nextRecords = records;
    let nextTotalScore = totalScore;
    if (!hasRecordedCurrent) {
      const evaluated =
        grade ??
        gradeDiagram(currentQuestion, difficulty, userObjectX, rays, imagePlacement, properties);
      const earned = Math.max(0, Math.round((evaluated.score / evaluated.maxScore) * 100) - hintsUsed * 10);
      const rec: RoundRecord = {
        question: currentQuestion,
        grade: evaluated,
        hintsUsed,
        scoreEarned: evaluated.passed ? earned : Math.round(earned * 0.5),
      };
      nextRecords = [...records, rec];
      nextTotalScore = totalScore + rec.scoreEarned;
      setRecords(nextRecords);
      setTotalScore(nextTotalScore);
      setStreak(evaluated.passed ? streak + 1 : 0);
    }

    if (currentIdx + 1 >= questions.length) {
      playFinishSound(progress.soundEnabled);
      updateProgress((prev) => ({
        ...prev,
        totalGames: prev.totalGames + 1,
        bestScore: Math.max(prev.bestScore, nextTotalScore),
      }));
      setScreen('summary');
      return;
    }

    const nextQ = questions[currentIdx + 1];
    setCurrentIdx((prev) => prev + 1);
    resetDiagramForQuestion(nextQ, difficulty);
  }, [
    currentQuestion,
    records,
    totalScore,
    hasRecordedCurrent,
    grade,
    difficulty,
    userObjectX,
    rays,
    imagePlacement,
    properties,
    hintsUsed,
    streak,
    currentIdx,
    questions,
    progress.soundEnabled,
    updateProgress,
    resetDiagramForQuestion,
  ]);

  // Keyboard shortcuts during gameplay
  useEffect(() => {
    if (screen !== 'playing' || rulesOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === '1') setActiveTool('ray_parallel');
      else if (key === '2') setActiveTool('ray_center');
      else if (key === '3') setActiveTool('ray_focus');
      else if (key === 'm') setActiveTool('image');
      else if (key === 'e') setActiveTool('erase');
      else if (key === 'z' && (e.metaKey || e.ctrlKey || !e.shiftKey)) {
        if (rays.length > 0) handleUndoRay();
      } else if (key === 'enter' && !e.shiftKey) {
        if (grade?.passed) handleNext();
        else handleCheck();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, rulesOpen, rays.length, handleUndoRay, handleCheck, handleNext, grade]);

  // Sandbox exact calculation
  const sandboxSolution = useMemo(() => {
    const uUnits = (sandboxObjX - BENCH.OX) / sandboxF;
    const zone = classifyObjectZone(uUnits);
    return solveThinLens(sandboxLens, sandboxF, zone, sandboxObjX, sandboxObjH);
  }, [sandboxLens, sandboxF, sandboxObjX, sandboxObjH]);

  const currentSolution = useMemo(() => {
    if (!currentQuestion) return undefined;
    return solveThinLens(
      currentQuestion.lensType,
      currentQuestion.fPx,
      currentQuestion.objectZone,
      currentQuestion.objectX,
      currentQuestion.objectHeight
    );
  }, [currentQuestion]);

  const handleToggleSound = () => {
    updateProgress((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#f6f7f9] text-slate-900">
      {/* Top Bar Contract: 3 clean single-row zones */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-13 max-w-[1440px] items-center justify-between gap-4 px-4 sm:h-14 sm:gap-8 sm:px-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setScreen('title');
              setMobileMenuOpen(false);
            }}
            className="font-display whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-slate-900 transition-colors hover:text-sky-700"
          >
            Optics Bench
          </button>

          {/* Zone 2: 5 concise single-line nav links (desktop) */}
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <button
              type="button"
              onClick={() => startSession('mixed')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                screen === 'playing' && selectedMode === 'mixed'
                  ? 'text-slate-900 underline decoration-slate-900 decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Mixed
            </button>
            <button
              type="button"
              onClick={() => startSession('convex')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                screen === 'playing' && selectedMode === 'convex'
                  ? 'text-slate-900 underline decoration-slate-900 decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Convex
            </button>
            <button
              type="button"
              onClick={() => startSession('concave')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                screen === 'playing' && selectedMode === 'concave'
                  ? 'text-slate-900 underline decoration-slate-900 decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Concave
            </button>
            <button
              type="button"
              onClick={() => setScreen('sandbox')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                screen === 'sandbox'
                  ? 'text-slate-900 underline decoration-slate-900 decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Sandbox
            </button>
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-slate-900"
            >
              Ray Rules
            </button>
          </nav>

          {/* Zone 3: 1 primary action (+ compact mobile menu button) */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => startSession(selectedMode === 'sandbox' ? 'mixed' : selectedMode)}
              className="min-h-[38px] whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 sm:min-h-0 sm:px-4"
            >
              {screen === 'playing' ? 'Restart' : 'Start Game'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 md:hidden"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation sheet dropdown */}
        {mobileMenuOpen && (
          <div className="animate-subtle-pop border-t border-slate-200 bg-white px-4 py-3 md:hidden">
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { label: 'Mixed Challenge', action: () => startSession('mixed'), active: screen === 'playing' && selectedMode === 'mixed' },
                  { label: 'Convex Lens', action: () => startSession('convex'), active: screen === 'playing' && selectedMode === 'convex' },
                  { label: 'Concave Lens', action: () => startSession('concave'), active: screen === 'playing' && selectedMode === 'concave' },
                  {
                    label: 'Sandbox Lab',
                    action: () => {
                      setScreen('sandbox');
                      setMobileMenuOpen(false);
                    },
                    active: screen === 'sandbox',
                  },
                ]
              ).map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  className={`min-h-[44px] rounded-lg border px-3 text-left text-sm font-semibold transition-colors ${
                    item.active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setTutorialOpen(true);
                }}
                className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                How to use
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setRulesOpen(true);
                }}
                className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Ray Rules
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      {screen === 'title' && (
        <TitleScreen
          selectedMode={selectedMode}
          onSelectMode={setSelectedMode}
          difficulty={difficulty}
          onSelectDifficulty={setDifficulty}
          progress={progress}
          onStart={() => startSession(selectedMode)}
          onOpenRules={() => setRulesOpen(true)}
          onOpenTutorial={() => setTutorialOpen(true)}
        />
      )}

      {screen === 'summary' && (
        <SummaryScreen
          records={records}
          totalScore={totalScore}
          bestScore={progress.bestScore}
          onPlayAgain={() => startSession(selectedMode)}
          onRetryMissed={retryMissed}
          onReturnHome={() => setScreen('title')}
        />
      )}

      {screen === 'playing' && currentQuestion && (
        <>
          <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-3.5 pb-24 pt-3.5 sm:px-6 sm:py-5 lg:pb-6">
            {/* Compact session metadata strip */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4 sm:gap-3">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-600 sm:gap-3 sm:text-sm">
                <span className="font-semibold text-slate-900">
                  Q{currentIdx + 1}/{questions.length}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{currentQuestion.lensType === 'convex' ? 'Convex' : 'Concave'} lens</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono-tabular">Score: {totalScore}</span>
                {streak >= 2 && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-mono-tabular font-medium text-emerald-700">
                      Streak: {streak}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleSound}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 sm:h-8 sm:w-8"
                  title={progress.soundEnabled ? 'Mute sound cues' : 'Enable sound cues'}
                  aria-label={progress.soundEnabled ? 'Mute sound cues' : 'Enable sound cues'}
                >
                  {progress.soundEnabled ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setTutorialOpen(true)}
                  className="inline-flex min-h-[40px] whitespace-nowrap shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:min-h-0"
                  title="How to use tutorial"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-slate-500" />
                  Tutorial
                </button>
                <button
                  type="button"
                  onClick={() => setRulesOpen(true)}
                  className="min-h-[40px] whitespace-nowrap shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:min-h-0"
                >
                  Rules
                </button>
              </div>
            </div>

            {/* Two-Zone Educational Workbench */}
            <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-12">
              {/* Left Zone (~68%): Tool Toolbar + Interactive Optical Bench */}
              <div className="flex flex-col gap-2.5 sm:gap-3 lg:col-span-8">
                {/* Drawing Toolbar — horizontal scroll strip on narrow phones */}
                <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto sm:flex-wrap sm:gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveTool('ray_parallel')}
                      className={`inline-flex min-h-[42px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:min-h-0 ${
                        activeTool === 'ray_parallel'
                          ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-400'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
                      1. Parallel ray
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTool('ray_center')}
                      className={`inline-flex min-h-[42px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:min-h-0 ${
                        activeTool === 'ray_center'
                          ? 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-400'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                      2. Center O
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTool('ray_focus')}
                      className={`inline-flex min-h-[42px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:min-h-0 ${
                        activeTool === 'ray_focus'
                          ? 'bg-violet-100 text-violet-900 ring-1 ring-violet-400'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
                      3. Focal ray
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTool('image')}
                      className={`inline-flex min-h-[42px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:min-h-0 ${
                        activeTool === 'image'
                          ? 'bg-rose-100 text-rose-900 ring-1 ring-rose-400'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <MoveVertical className="h-3.5 w-3.5 text-rose-600" />
                      Place image
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTool('erase')}
                      className={`inline-flex min-h-[42px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors sm:min-h-0 ${
                        activeTool === 'erase'
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                      title="Click a ray to delete it (E)"
                    >
                      <Eraser className="h-3.5 w-3.5" />
                      Erase
                    </button>
                  </div>

                  {/* Line Style & Undo/Clear */}
                  <div className="flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2 sm:justify-end sm:border-t-0 sm:pt-0">
                    <button
                      type="button"
                      onClick={() => setDrawDashed((d) => !d)}
                      className={`min-h-[38px] whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:min-h-0 sm:px-2.5 ${
                        drawDashed
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                      title="Switch between solid real rays and dashed virtual extensions"
                    >
                      {drawDashed ? 'Dashed (virtual)' : 'Solid (real)'}
                    </button>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleUndoRay}
                        disabled={rays.length === 0}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40 sm:h-8 sm:w-8"
                        title="Undo last ray (Z)"
                        aria-label="Undo last ray"
                      >
                        <Undo2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRays([]);
                          setGrade(null);
                        }}
                        disabled={rays.length === 0}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40 sm:h-8 sm:w-8"
                        title="Clear all drawn rays"
                        aria-label="Clear all drawn rays"
                      >
                        <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Optical Bench Canvas */}
                <OpticalBench
                  lensType={currentQuestion.lensType}
                  fPx={currentQuestion.fPx}
                  objectZone={currentQuestion.objectZone}
                  objectX={
                    difficulty === 'challenge' && currentQuestion.objectZone !== 'infinity'
                      ? userObjectX
                      : currentQuestion.objectX
                  }
                  objectHeight={currentQuestion.objectHeight}
                  objectDraggable={difficulty === 'challenge' && currentQuestion.objectZone !== 'infinity'}
                  onObjectChange={(x) => {
                    setUserObjectX(x);
                    setGrade(null);
                  }}
                  activeTool={activeTool}
                  drawDashed={drawDashed}
                  rays={rays}
                  onAddRay={handleAddRay}
                  onRemoveRay={handleRemoveRay}
                  imagePlacement={imagePlacement}
                  onImageChange={(next) => {
                    setImagePlacement(next);
                    setGrade(null);
                  }}
                  showSolution={showSolution}
                  solution={currentSolution}
                  verifiedCorrect={grade?.passed ?? false}
                  onSnap={() => playSnapSound(progress.soundEnabled)}
                />

                {/* Quick Image Style / Edge-Case Controls below bench */}
                <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-slate-500">Image style:</span>
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (imagePlacement) {
                            setImagePlacement({
                              ...imagePlacement,
                              isVirtual: false,
                              isAtInfinity: false,
                            });
                          } else {
                            setImagePlacement({
                              x: BENCH.OX + Math.round(currentQuestion.fPx * 1.5),
                              height: -48,
                              isVirtual: false,
                              isPoint: currentQuestion.objectZone === 'infinity',
                            });
                            setActiveTool('image');
                          }
                          setGrade(null);
                        }}
                        className={`min-h-[38px] whitespace-nowrap shrink-0 rounded-md px-3 py-1 font-semibold transition-colors sm:min-h-0 ${
                          imagePlacement && !imagePlacement.isVirtual && !imagePlacement.isAtInfinity
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Real (solid)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (imagePlacement) {
                            setImagePlacement({
                              ...imagePlacement,
                              isVirtual: true,
                              isAtInfinity: false,
                            });
                          } else {
                            setImagePlacement({
                              x: BENCH.OX - Math.round(currentQuestion.fPx * 0.65),
                              height: 40,
                              isVirtual: true,
                              isPoint: currentQuestion.objectZone === 'infinity',
                            });
                            setActiveTool('image');
                          }
                          setGrade(null);
                        }}
                        className={`min-h-[38px] whitespace-nowrap shrink-0 rounded-md px-3 py-1 font-semibold transition-colors sm:min-h-0 ${
                          imagePlacement && imagePlacement.isVirtual && !imagePlacement.isAtInfinity
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Virtual (dashed)
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const targetX =
                          imagePlacement?.x ??
                          (currentQuestion.lensType === 'convex'
                            ? BENCH.OX + currentQuestion.fPx
                            : BENCH.OX - currentQuestion.fPx);
                        setImagePlacement({
                          x: targetX,
                          height: 0,
                          isPoint: true,
                          isAtInfinity: false,
                          isVirtual: currentQuestion.lensType === 'concave',
                        });
                        setActiveTool('image');
                        setGrade(null);
                      }}
                      className={`min-h-[38px] flex-1 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 font-medium transition-colors sm:min-h-0 sm:flex-none sm:px-2.5 ${
                        imagePlacement?.isPoint
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Point image
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setImagePlacement({
                          x: BENCH.OX + currentQuestion.fPx,
                          height: 0,
                          isAtInfinity: true,
                          isVirtual: false,
                        });
                        setGrade(null);
                      }}
                      className={`min-h-[38px] flex-1 whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 font-medium transition-colors sm:min-h-0 sm:flex-none sm:px-2.5 ${
                        imagePlacement?.isAtInfinity
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      At infinity (∞)
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Zone (~32%): Question Prompt, Image Characteristics & Check Deck */}
              <aside className="flex flex-col gap-3.5 sm:gap-4 lg:col-span-4">
                {/* Question card */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
                  <h1 className="font-display text-lg font-bold leading-snug text-slate-900 sm:text-xl">
                    {currentQuestion.promptTitle}
                  </h1>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {currentQuestion.promptSubtitle}
                  </p>

                  {difficulty === 'challenge' && currentQuestion.objectZone !== 'infinity' && (
                    <p className="mt-3 rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-900">
                      Challenge mode: drag the blue object arrow into{' '}
                      <strong>{zoneToLabel(currentQuestion.objectZone).toLowerCase()}</strong> before
                      drawing rays.
                    </p>
                  )}

                  {/* Hint section */}
                  <div className="mt-3.5 flex flex-wrap items-center gap-2 sm:mt-4">
                    <button
                      type="button"
                      onClick={() => setHintsUsed((h) => Math.min(2, h + 1))}
                      disabled={hintsUsed >= 2}
                      className="inline-flex min-h-[40px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-45 sm:min-h-0"
                    >
                      <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                      {hintsUsed === 0
                        ? 'Show hint (−10 pts)'
                        : hintsUsed === 1
                        ? 'Show second hint (−10 pts)'
                        : 'All hints shown'}
                    </button>
                  </div>
                  {hintsUsed > 0 && (
                    <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
                      {currentQuestion.hints.slice(0, hintsUsed).map((hint, idx) => (
                        <p key={idx}>
                          <span className="font-semibold text-amber-700">Hint {idx + 1}:</span> {hint}
                        </p>
                      ))}
                    </div>
                  )}
                </div>

                {/* Image Properties Selector */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
                  <h2 className="text-sm font-semibold text-slate-900">Image characteristics</h2>
                  <div className="mt-3.5 space-y-3.5">
                    <div>
                      <p className="mb-1.5 text-xs font-medium text-slate-500">Nature</p>
                      <div className="grid grid-cols-2 gap-2">
                        {(['real', 'virtual'] as ImageNature[]).map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => {
                              setProperties((p) => ({ ...p, nature: val }));
                              setGrade(null);
                            }}
                            className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition-colors sm:min-h-0 ${
                              properties.nature === val
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-1.5 text-xs font-medium text-slate-500">Orientation</p>
                      <div className="grid grid-cols-2 gap-2">
                        {(['inverted', 'erect'] as ImageOrientation[]).map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => {
                              setProperties((p) => ({ ...p, orientation: val }));
                              setGrade(null);
                            }}
                            className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition-colors sm:min-h-0 ${
                              properties.orientation === val
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-1.5 text-xs font-medium text-slate-500">Size</p>
                      <div className="flex flex-wrap gap-2">
                        {SIZE_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => {
                              setProperties((p) => ({ ...p, size: opt.value }));
                              setGrade(null);
                            }}
                            className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors sm:min-h-0 sm:px-2.5 ${
                              properties.size === opt.value
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Primary Check / Next actions (desktop inline; mobile uses sticky bottom bar) */}
                  <div className="mt-5 hidden flex-col gap-2 lg:flex">
                    <button
                      type="button"
                      onClick={handleCheck}
                      className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                    >
                      Check Diagram
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowSolution((s) => !s)}
                        className="inline-flex flex-1 whitespace-nowrap shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                      >
                        {showSolution ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Hide solution
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Show solution
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        className={`inline-flex flex-1 whitespace-nowrap shrink-0 items-center justify-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                          grade?.passed
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {currentIdx + 1 >= questions.length ? 'Finish' : 'Next'}
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Deterministic Check Rubric Results */}
                {grade && (
                  <div
                    ref={rubricRef}
                    className={`animate-subtle-pop rounded-xl border p-4 sm:p-5 ${
                      grade.passed
                        ? 'border-emerald-200 bg-emerald-50/70'
                        : 'border-rose-200 bg-rose-50/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {grade.passed ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
                        ) : (
                          <XCircle className="h-5 w-5 shrink-0 text-rose-700" />
                        )}
                        <h3
                          className={`text-sm font-bold ${
                            grade.passed ? 'text-emerald-900' : 'text-rose-900'
                          }`}
                        >
                          {grade.summary}
                        </h3>
                      </div>
                      <span className="font-mono-tabular shrink-0 text-xs font-semibold text-slate-700">
                        {grade.score}/{grade.maxScore}
                      </span>
                    </div>

                    <ul className="mt-3 space-y-2 border-t border-slate-200/70 pt-3">
                      {grade.criteria.map((c) => (
                        <li key={c.id} className="flex items-start gap-2 text-xs">
                          {c.passed ? (
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          ) : (
                            <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                          )}
                          <div className="leading-snug">
                            <span className="font-semibold text-slate-900">{c.label}:</span>{' '}
                            <span className="text-slate-700">{c.feedback}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </aside>
            </div>
          </main>

          {/* Compact Sticky Bottom CTA Bar (mobile & tablet only, obeys 15% sticky cap) */}
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3.5 pt-2.5 pb-safe backdrop-blur-md lg:hidden">
            <div className="mx-auto flex max-w-xl items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSolution((s) => !s)}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 active:scale-[0.98]"
                aria-label={showSolution ? 'Hide solution' : 'Show solution'}
                title={showSolution ? 'Hide solution' : 'Show solution'}
              >
                {showSolution ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
              </button>
              <button
                type="button"
                onClick={handleCheck}
                className="min-h-[44px] flex-1 whitespace-nowrap rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white active:scale-[0.99]"
              >
                Check Diagram
              </button>
              <button
                type="button"
                onClick={handleNext}
                className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-4 text-sm font-semibold active:scale-[0.99] ${
                  grade?.passed
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-200 bg-white text-slate-800'
                }`}
              >
                {currentIdx + 1 >= questions.length ? 'Finish' : 'Next'}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </>
      )}

      {screen === 'sandbox' && (
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-3.5 py-4 sm:px-6 sm:py-5">
          <div className="mb-3.5 flex flex-col gap-3 sm:mb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900 sm:text-2xl">
                Thin-Lens Sandbox Lab
              </h1>
              <p className="text-xs text-slate-500 sm:text-sm">
                Explore convex and concave image formation with live exact ray tracing.
              </p>
            </div>
            <div className="grid grid-cols-2 rounded-lg bg-slate-200/80 p-1 sm:inline-flex">
              <button
                type="button"
                onClick={() => setSandboxLens('convex')}
                className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-md px-4 py-1.5 text-xs font-semibold transition-colors sm:min-h-0 ${
                  sandboxLens === 'convex'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Convex (converging)
              </button>
              <button
                type="button"
                onClick={() => setSandboxLens('concave')}
                className={`min-h-[40px] whitespace-nowrap shrink-0 rounded-md px-4 py-1.5 text-xs font-semibold transition-colors sm:min-h-0 ${
                  sandboxLens === 'concave'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Concave (diverging)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <OpticalBench
                lensType={sandboxLens}
                fPx={sandboxF}
                objectZone={sandboxSolution.objectZone}
                objectX={sandboxObjX}
                objectHeight={sandboxObjH}
                objectDraggable
                objectHeightDraggable
                onObjectChange={(x, h) => {
                  setSandboxObjX(x);
                  setSandboxObjH(h);
                }}
                activeTool="image"
                drawDashed={false}
                rays={[]}
                onAddRay={() => {}}
                onRemoveRay={() => {}}
                imagePlacement={null}
                onImageChange={() => {}}
                showSolution
                solution={sandboxSolution}
                sandboxMode
              />
            </div>

            <aside className="flex flex-col gap-3.5 sm:gap-4 lg:col-span-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
                <h2 className="text-sm font-semibold text-slate-900">Parameters</h2>
                <div className="mt-4 space-y-5">
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <label htmlFor="focal-slider" className="font-medium text-slate-600">
                        Focal length (f)
                      </label>
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        {sandboxF} px
                      </span>
                    </div>
                    <input
                      id="focal-slider"
                      type="range"
                      min={75}
                      max={145}
                      value={sandboxF}
                      onChange={(e) => setSandboxF(Number(e.target.value))}
                      className="bench-slider w-full"
                    />
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <label htmlFor="obj-x-slider" className="font-medium text-slate-600">
                        Object distance (|u|)
                      </label>
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        {Math.abs((sandboxObjX - BENCH.OX) / sandboxF).toFixed(2)} f
                      </span>
                    </div>
                    <input
                      id="obj-x-slider"
                      type="range"
                      min={70}
                      max={BENCH.OX - 32}
                      value={sandboxObjX}
                      onChange={(e) => setSandboxObjX(Number(e.target.value))}
                      className="bench-slider w-full"
                    />
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <label htmlFor="obj-h-slider" className="font-medium text-slate-600">
                        Object height (hₒ)
                      </label>
                      <span className="font-mono-tabular font-semibold text-slate-900">
                        {sandboxObjH} px
                      </span>
                    </div>
                    <input
                      id="obj-h-slider"
                      type="range"
                      min={28}
                      max={115}
                      value={sandboxObjH}
                      onChange={(e) => setSandboxObjH(Number(e.target.value))}
                      className="bench-slider w-full"
                    />
                  </div>
                </div>

                {/* Preset quick jumps */}
                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4 sm:gap-1.5">
                  {[
                    { label: 'Beyond 2F₁', u: -2.6 },
                    { label: 'At 2F₁', u: -2.0 },
                    { label: 'Between F₁ & 2F₁', u: -1.5 },
                    { label: 'At F₁', u: -1.0 },
                    { label: 'Inside F₁', u: -0.6 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        setSandboxObjX(
                          Math.max(60, Math.min(BENCH.OX - 28, Math.round(BENCH.OX + p.u * sandboxF)))
                        )
                      }
                      className="min-h-[38px] whitespace-nowrap shrink-0 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:min-h-0 sm:px-2.5 sm:py-1"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Thin-Lens Measurements */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
                <h2 className="text-sm font-semibold text-slate-900">Live image readout</h2>
                <dl className="mt-3 divide-y divide-slate-100 text-xs sm:text-sm">
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="text-slate-500">Object zone</dt>
                    <dd className="text-right font-medium text-slate-900">
                      {zoneToLabel(sandboxSolution.objectZone)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="text-slate-500">Image distance (v)</dt>
                    <dd className="font-mono-tabular text-right font-semibold text-slate-900">
                      {sandboxSolution.vUnits === null
                        ? '∞'
                        : `${sandboxSolution.vUnits >= 0 ? '+' : ''}${sandboxSolution.vUnits.toFixed(2)} f`}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="text-slate-500">Magnification (m)</dt>
                    <dd className="font-mono-tabular text-right font-semibold text-slate-900">
                      {sandboxSolution.magnification === null
                        ? '∞'
                        : `${sandboxSolution.magnification >= 0 ? '+' : ''}${sandboxSolution.magnification.toFixed(2)}×`}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="text-slate-500">Image location</dt>
                    <dd className="text-right font-medium text-slate-900">{sandboxSolution.zoneLabel}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="shrink-0 text-slate-500">Characteristics</dt>
                    <dd className="text-right font-medium capitalize text-slate-900">
                      {sandboxSolution.nature}, {sandboxSolution.orientation},{' '}
                      {formatSizeLabel(sandboxSolution.size).toLowerCase()}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="font-mono-tabular text-xs text-slate-500">1/f = 1/v − 1/u</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSandboxLens('convex');
                      setSandboxF(110);
                      setSandboxObjX(BENCH.OX - 250);
                      setSandboxObjH(64);
                    }}
                    className="inline-flex min-h-[36px] whitespace-nowrap shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 sm:min-h-0"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </main>
      )}

      <RayRulesGuide open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <TutorialModal
        open={tutorialOpen}
        isPlaying={screen === 'playing'}
        onClose={() => setTutorialOpen(false)}
        onStartPlaying={() => startSession(selectedMode === 'sandbox' ? 'mixed' : selectedMode)}
      />
    </div>
  );
}

import React, { useState } from 'react';
import {
  Info,
  Check,
  Minus,
  Plus,
  Dumbbell,
  Waves,
  CheckCircle2,
  Timer,
  TrendingDown,
  TrendingUp,
  Play,
  Pause,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Trash2,
  Calendar,
} from 'lucide-react';
import {
  ExerciseDefinition,
  ExerciseLogState,
  SwimHistoryEntry,
  SwimSessionLog,
  SwimTemplateConfig,
  WeekLogData,
} from '../types/tracker';
import {
  calculateSwimTimeDelta,
  formatItalianDate,
  formatSwimPacePer100m,
  formatSwimTime,
  formatSwimTimeApostrophe,
  resolveWeekExerciseState,
} from '../utils/calculations';
import { RestTimerState } from './RestTimerBar';

export type WorkoutSubTab = 'palestra1' | 'palestra2' | 'nuoto';

interface WorkoutViewProps {
  catalog: ExerciseDefinition[];
  swimTemplates: SwimTemplateConfig;
  swimHistory: SwimHistoryEntry[];
  weekData: WeekLogData;
  previousWeekData: WeekLogData | null;
  nextWeekData: WeekLogData | null;
  activeTab: WorkoutSubTab;
  timer: RestTimerState;
  onChangeTab: (tab: WorkoutSubTab) => void;
  onUpdateExercise: (
    session: 'palestra1' | 'palestra2',
    exerciseId: string,
    patch: Partial<ExerciseLogState>
  ) => void;
  onApplyProgression: (
    session: 'palestra1' | 'palestra2',
    exerciseId: string,
    nextWeightKg: number,
    targetWeekNumber: number
  ) => void;
  onToggleSessionCompleted: (session: 'palestra1' | 'palestra2') => void;
  onUpdateSwim: (
    type: 'nuotoIntenso' | 'nuotoTecnico',
    patch: Partial<SwimSessionLog>
  ) => void;
  onAddSwimHistoryEntry: (entry: Omit<SwimHistoryEntry, 'id'>) => void;
  onDeleteSwimHistoryEntry: (id: string) => void;
  onOpenGuide: (exercise: ExerciseDefinition) => void;
  onStartExerciseTimer: (ex: ExerciseDefinition) => void;
  onToggleTimerRun: () => void;
  onResetTimer: () => void;
  onAdd15SecTimer: () => void;
}

export const WorkoutView: React.FC<WorkoutViewProps> = ({
  catalog,
  swimTemplates,
  swimHistory,
  weekData,
  previousWeekData,
  nextWeekData,
  activeTab,
  timer,
  onChangeTab,
  onUpdateExercise,
  onApplyProgression,
  onToggleSessionCompleted,
  onUpdateSwim,
  onAddSwimHistoryEntry,
  onDeleteSwimHistoryEntry,
  onOpenGuide,
  onStartExerciseTimer,
  onToggleTimerRun,
  onResetTimer,
  onAdd15SecTimer,
}) => {
  const [expandedGuides, setExpandedGuides] = useState<Record<string, boolean>>({});
  const [swimLogDate, setSwimLogDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [swimLogMin, setSwimLogMin] = useState(33);
  const [swimLogSec, setSwimLogSec] = useState(50);

  const toggleGuide = (exerciseId: string) => {
    setExpandedGuides((prev) => ({
      ...prev,
      [exerciseId]: !prev[exerciseId],
    }));
  };

  const gymExercises = catalog.filter((ex) =>
    activeTab === 'palestra1' ? ex.session === 'palestra1' : ex.session === 'palestra2'
  );

  const tabs: { id: WorkoutSubTab; label: string; accentClass: string }[] = [
    {
      id: 'palestra1',
      label: 'Palestra 1',
      accentClass:
        'bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-cyan-400/60 shadow-[0_0_20px_-6px_rgba(34,211,238,0.45)]',
    },
    {
      id: 'palestra2',
      label: 'Palestra 2',
      accentClass:
        'bg-gradient-to-r from-emerald-500 to-teal-500 text-black font-bold border-emerald-400/60 shadow-[0_0_20px_-6px_rgba(16,185,129,0.4)]',
    },
    {
      id: 'nuoto',
      label: 'Nuoto (2×)',
      accentClass:
        'bg-gradient-to-r from-sky-500 to-indigo-600 text-white border-sky-400/60 shadow-[0_0_20px_-6px_rgba(56,189,248,0.4)]',
    },
  ];

  const handleToggleSet = (
    session: 'palestra1' | 'palestra2',
    ex: ExerciseDefinition,
    resolvedWeight: number,
    resolvedNotes: string,
    sets: ExerciseLogState['sets'],
    setIdx: number
  ) => {
    const nextSets = sets.map((s, idx) =>
      idx === setIdx ? { ...s, completed: !s.completed } : s
    );
    onUpdateExercise(session, ex.id, {
      sets: nextSets,
      weightKg: resolvedWeight,
      notes: resolvedNotes,
    });
  };

  const handleChangeSetReps = (
    session: 'palestra1' | 'palestra2',
    ex: ExerciseDefinition,
    resolvedWeight: number,
    resolvedNotes: string,
    sets: ExerciseLogState['sets'],
    setIdx: number,
    nextReps: number
  ) => {
    const clamped = Math.max(0, Math.min(200, nextReps));
    const nextSets = sets.map((s, idx) =>
      idx === setIdx ? { ...s, reps: clamped } : s
    );
    onUpdateExercise(session, ex.id, {
      sets: nextSets,
      weightKg: resolvedWeight,
      notes: resolvedNotes,
    });
  };

  const handleStepWeight = (
    session: 'palestra1' | 'palestra2',
    ex: ExerciseDefinition,
    currentEffectiveWeight: number,
    delta: number
  ) => {
    const nextWeight = Math.max(
      0,
      Math.round((currentEffectiveWeight + delta) * 100) / 100
    );
    onUpdateExercise(session, ex.id, {
      weightKg: nextWeight,
      weightCustomized: true,
    });
  };

  const updateSwimMinSec = (
    type: 'nuotoIntenso' | 'nuotoTecnico',
    mins: number,
    secs: number
  ) => {
    const cleanMin = Math.max(0, Math.min(180, mins));
    const cleanSec = Math.max(0, Math.min(59, secs));
    onUpdateSwim(type, { timeSeconds: cleanMin * 60 + cleanSec });
  };

  const intenseDelta = calculateSwimTimeDelta(
    weekData.nuotoIntenso.timeSeconds,
    previousWeekData?.nuotoIntenso.timeSeconds ?? null
  );

  const sortedSwimHistory = [...swimHistory].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  const newSwimTotalSec = Math.max(0, swimLogMin) * 60 + Math.max(0, Math.min(59, swimLogSec));

  const handleSaveSwimSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!swimLogDate || newSwimTotalSec <= 0) return;
    onAddSwimHistoryEntry({
      date: swimLogDate,
      laps: 52,
      distanceM: 1300,
      timeSeconds: newSwimTotalSec,
    });
  };

  const timerMm = String(Math.floor(timer.remainingSec / 60)).padStart(2, '0');
  const timerSs = String(timer.remainingSec % 60).padStart(2, '0');
  const timerPct =
    timer.durationSec > 0
      ? Math.round((timer.remainingSec / timer.durationSec) * 100)
      : 0;

  return (
    <div className="space-y-4">
      {/* Sub-session selector */}
      <div className="grid grid-cols-3 sm:flex sm:items-center gap-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`min-h-[44px] px-3 sm:px-5 rounded-xl text-xs sm:text-sm font-semibold border whitespace-nowrap shrink-0 transition-all ${
                isActive
                  ? tab.accentClass
                  : 'bg-[#111624] text-[#A8B3C7] border-white/10 hover:text-white hover:bg-[#171E30]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* PALESTRA 1 OR PALESTRA 2 */}
      {(activeTab === 'palestra1' || activeTab === 'palestra2') && (
        <div className="space-y-3">
          {/* Session Header Card */}
          <div
            className={`rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
              activeTab === 'palestra1'
                ? 'bg-gradient-to-r from-[#0E1E38]/95 via-[#101627]/95 to-[#0D1018] border-cyan-500/30'
                : 'bg-gradient-to-r from-[#0C2620]/95 via-[#101A1D]/95 to-[#0D1018] border-emerald-500/30'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  activeTab === 'palestra1'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/35'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                }`}
              >
                <Dumbbell className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">
                  {activeTab === 'palestra1'
                    ? 'Palestra 1 · Sessione A Full Body'
                    : 'Palestra 2 · Sessione B Full Body'}
                </h2>
                <p className="text-xs text-[#A8B3C7]">
                  {weekData.weekNumber === 7
                    ? 'Settimana di Scarico · Volume e carichi ridotti'
                    : `Settimana ${weekData.weekNumber} di Carico · ${gymExercises.length} esercizi target`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggleSessionCompleted(activeTab)}
              className={`min-h-[44px] px-4 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-colors ${
                weekData[
                  activeTab === 'palestra1' ? 'palestra1Completed' : 'palestra2Completed'
                ]
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-black'
                  : 'bg-[#171E2E] hover:bg-[#212A40] text-white border border-white/12'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              {weekData[
                activeTab === 'palestra1' ? 'palestra1Completed' : 'palestra2Completed'
              ]
                ? 'Sessione Completata'
                : 'Segna Completata'}
            </button>
          </div>

          {/* Exercise Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {gymExercises.map((ex) => {
              const rawLog = weekData[activeTab][ex.id];
              const prevLog = previousWeekData?.[activeTab]?.[ex.id];
              const nextLog = nextWeekData?.[activeTab]?.[ex.id];

              const sets: ExerciseLogState['sets'] = rawLog?.sets?.length
                ? rawLog.sets
                : Array.from({ length: ex.defaultSets }, () => ({
                    completed: false,
                    reps: ex.defaultReps,
                  }));

              const resolved = resolveWeekExerciseState(
                weekData.weekNumber,
                ex,
                rawLog,
                prevLog,
                nextLog
              );

              const completedCount = sets.filter((s) => s.completed).length;
              const allDone = sets.length > 0 && completedCount === sets.length;
              const isTimerActiveHere = timer.activeExerciseId === ex.id;
              const isGuideExpanded = Boolean(expandedGuides[ex.id]);
              const isSecUnit = ex.unit === 'SEC';
              const repStep = isSecUnit ? 5 : 1;

              // Highlight DROP exercises with azure/sky-blue box border + DROP tag
              let cardFrameClass =
                'bg-gradient-to-b from-[#131826]/95 to-[#0D1018] border-white/10';
              if (ex.isDropSet) {
                cardFrameClass =
                  'bg-gradient-to-b from-[#0A2238]/95 via-[#0E1929]/95 to-[#0B0E17] border-sky-400/80 ring-1 ring-sky-400/30 shadow-[0_0_24px_-8px_rgba(56,189,248,0.35)]';
              } else if (allDone) {
                cardFrameClass =
                  activeTab === 'palestra1'
                    ? 'bg-gradient-to-b from-[#10203B]/95 to-[#0C1019] border-cyan-400/45'
                    : 'bg-gradient-to-b from-[#0D241E]/95 to-[#0C1018] border-emerald-400/45';
              }

              const setGridCols =
                sets.length <= 2
                  ? 'grid-cols-2'
                  : sets.length === 3
                  ? 'grid-cols-2 sm:grid-cols-3'
                  : 'grid-cols-2 sm:grid-cols-4';

              return (
                <article
                  key={ex.id}
                  className={`rounded-2xl border p-4 space-y-3 transition-all ${cardFrameClass}`}
                >
                  {/* Top row: Title + Cue + Expandable 3-point Guide + Timer Trigger + Visual Guide Info */}
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-white">
                            {ex.name}
                          </h3>
                          {ex.isDropSet && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/70 text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                              DROP
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#A8B3C7] mt-0.5">
                          {sets.length} serie × {ex.repRange} · {ex.primaryLabel}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onStartExerciseTimer(ex)}
                          aria-label={`Avvia timer recupero ${ex.restSeconds} secondi per ${ex.name}`}
                          className={`min-h-[42px] px-3 rounded-xl border text-xs font-mono-num font-bold inline-flex items-center gap-1.5 transition-all ${
                            isTimerActiveHere
                              ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-cyan-300 shadow-sm'
                              : 'bg-[#171E2F] hover:bg-[#202A42] border-cyan-400/30 text-cyan-300'
                          }`}
                        >
                          <Timer className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isTimerActiveHere ? `${timerMm}:${timerSs}` : `${ex.restSeconds}s`}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenGuide(ex)}
                          aria-label={`Guida visiva muscoli ed esecuzione per ${ex.name}`}
                          className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#171E2F] hover:bg-[#202A42] border border-orange-500/30 text-orange-400"
                        >
                          <Info className="w-5 h-5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Concise Cue directly under exercise name + expandable 3-point Guide */}
                    <div className="rounded-xl bg-[#090D16]/90 border border-cyan-500/18 px-3 py-2 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-cyan-100/90 leading-snug">
                          {ex.cue}
                        </p>
                        <button
                          type="button"
                          onClick={() => toggleGuide(ex.id)}
                          aria-expanded={isGuideExpanded}
                          aria-label={`${isGuideExpanded ? 'Nascondi' : 'Mostra'} guida esecuzione per ${ex.name}`}
                          className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#141B2B] hover:bg-[#1B253B] border border-white/10 text-[11px] font-semibold text-cyan-300 transition-colors"
                        >
                          <span>Guida</span>
                          {isGuideExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>

                      {isGuideExpanded && (
                        <ul className="pt-1.5 border-t border-white/8 space-y-1.5 text-[11px] text-[#CBD5E1] leading-relaxed">
                          {ex.cues.map((point, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="font-mono-num text-cyan-400 font-bold shrink-0">
                                {idx + 1}.
                              </span>
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  {/* In-Card Synchronized Live Rest Timer Box */}
                  {isTimerActiveHere && (
                    <div
                      className={`rounded-xl border p-3.5 space-y-2.5 transition-colors shadow-inner ${
                        timer.justFinished
                          ? 'bg-emerald-500/12 border-emerald-400/55'
                          : 'bg-[#081529] border-cyan-400/55 shadow-[0_0_20px_-8px_rgba(34,211,238,0.3)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Timer
                            className={`w-5 h-5 shrink-0 ${
                              timer.justFinished ? 'text-emerald-400' : 'text-cyan-400'
                            }`}
                            aria-hidden="true"
                          />
                          <div>
                            <div className="font-mono-num text-2xl font-extrabold text-white leading-none">
                              {timerMm}:{timerSs}
                            </div>
                            <div className="text-[11px] font-medium text-cyan-200/80 mt-0.5 truncate">
                              {timer.justFinished
                                ? 'Recupero completato!'
                                : timer.isRunning
                                ? 'Recupero attivo'
                                : 'In pausa'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={onAdd15SecTimer}
                            className="min-h-[38px] px-2.5 rounded-lg bg-[#152238] hover:bg-[#1C2D49] border border-white/10 font-mono-num text-xs font-bold text-cyan-300"
                          >
                            +15s
                          </button>
                          <button
                            type="button"
                            onClick={onToggleTimerRun}
                            aria-label={
                              timer.isRunning
                                ? `Pausa timer interno ${ex.name}`
                                : `Riprendi timer interno ${ex.name}`
                            }
                            className="min-h-[38px] min-w-[38px] rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/45 text-cyan-200 flex items-center justify-center"
                          >
                            {timer.isRunning ? (
                              <Pause className="w-4 h-4" />
                            ) : (
                              <Play className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={onResetTimer}
                            aria-label={`Azzera timer interno ${ex.name}`}
                            className="min-h-[38px] min-w-[38px] rounded-lg bg-[#152238] hover:bg-[#1C2D49] border border-white/10 text-[#D6DAE4] flex items-center justify-center"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-[#13223A] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            timer.justFinished
                              ? 'bg-emerald-400'
                              : 'bg-gradient-to-r from-cyan-400 to-blue-500'
                          }`}
                          style={{ width: `${timerPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Immediate Progression Confirmation inside Current Week W (1..5) */}
                  {resolved.canSuggestCurrentWeekProgression && (
                    <button
                      type="button"
                      onClick={() =>
                        onApplyProgression(
                          activeTab,
                          ex.id,
                          resolved.nextWeekTargetWeightKg,
                          weekData.weekNumber + 1
                        )
                      }
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-cyan-500/20 hover:from-emerald-500/30 hover:to-cyan-500/30 border border-emerald-400/55 text-xs font-bold text-emerald-200 flex items-center justify-between gap-2 transition-all"
                    >
                      <span className="inline-flex items-center gap-1.5 text-left">
                        <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>
                          Target raggiunto! Aumenta S{weekData.weekNumber + 1} a{' '}
                          {resolved.nextWeekTargetWeightKg} kg
                        </span>
                      </span>
                      <span className="font-mono-num px-2 py-0.5 rounded-lg bg-emerald-400 text-black font-extrabold shrink-0">
                        +{resolved.stepKg} kg
                      </span>
                    </button>
                  )}

                  {!resolved.canSuggestCurrentWeekProgression &&
                    resolved.nextWeekProgressionApplied && (
                      <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 text-[11px] font-medium text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          Carico S{weekData.weekNumber + 1} già aumentato a{' '}
                          {resolved.nextWeekAppliedWeightKg} kg
                        </span>
                      </div>
                    )}

                  {/* Recovery Progression Suggestion in W+1 if user forgot to click in W */}
                  {resolved.canSuggestProgression && (
                    <button
                      type="button"
                      onClick={() =>
                        onApplyProgression(
                          activeTab,
                          ex.id,
                          resolved.suggestedNextWeightKg,
                          weekData.weekNumber
                        )
                      }
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-gradient-to-r from-emerald-500/20 via-teal-500/15 to-cyan-500/20 hover:from-emerald-500/30 hover:to-cyan-500/30 border border-emerald-400/55 text-xs font-bold text-emerald-200 flex items-center justify-between gap-2 transition-all"
                    >
                      <span className="inline-flex items-center gap-1.5 text-left">
                        <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>
                          Target raggiunto in S{weekData.weekNumber - 1}!
                        </span>
                      </span>
                      <span className="font-mono-num px-2 py-0.5 rounded-lg bg-emerald-400 text-black font-extrabold shrink-0">
                        +{resolved.stepKg} kg → {resolved.suggestedNextWeightKg} kg
                      </span>
                    </button>
                  )}

                  {resolved.progressionApplied && (
                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 text-[11px] font-medium text-emerald-300 flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        ↑ Carico aumentato automaticamente da S{weekData.weekNumber - 1} (+
                        {resolved.stepKg} kg)
                      </span>
                    </div>
                  )}

                  {/* Compact Weight Stepper */}
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#090C13] border border-white/10 px-2 py-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleStepWeight(
                          activeTab,
                          ex,
                          resolved.weightKg,
                          ex.isBarbell ? -2.5 : -resolved.stepKg
                        )
                      }
                      aria-label={`Riduci peso ${ex.name}`}
                      className="min-h-[36px] min-w-[44px] rounded-lg bg-[#161D2E] hover:bg-[#202942] text-white flex items-center justify-center border border-white/10 active:scale-95 transition-transform"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex items-baseline gap-1.5">
                      <label htmlFor={`weight-${ex.id}`} className="sr-only">
                        Carico in kg per {ex.name}
                      </label>
                      <input
                        id={`weight-${ex.id}`}
                        type="number"
                        step="0.5"
                        min="0"
                        value={resolved.weightKg}
                        onChange={(e) =>
                          onUpdateExercise(activeTab, ex.id, {
                            weightKg: Math.max(0, parseFloat(e.target.value) || 0),
                            weightCustomized: true,
                          })
                        }
                        className="w-16 bg-transparent text-center font-mono-num text-lg font-bold text-white focus:outline-none focus:ring-1 focus:ring-cyan-400 rounded-md py-0.5"
                      />
                      <span className="text-xs font-medium text-[#A8B3C7]">kg</span>
                      {weekData.weekNumber >= 2 &&
                        weekData.weekNumber <= 6 &&
                        !rawLog?.weightCustomized &&
                        resolved.prevWeightKg !== null && (
                          <span className="text-[10px] text-[#7E899E] ml-1">
                            · da S{weekData.weekNumber - 1}
                          </span>
                        )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleStepWeight(
                          activeTab,
                          ex,
                          resolved.weightKg,
                          ex.isBarbell ? 2.5 : resolved.stepKg
                        )
                      }
                      aria-label={`Aumenta peso ${ex.name}`}
                      className="min-h-[36px] min-w-[44px] rounded-lg bg-[#161D2E] hover:bg-[#202942] text-white flex items-center justify-center border border-white/10 active:scale-95 transition-transform"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Ultra-Compact Single-Row S1 & S2 Pills */}
                  <div className={`grid ${setGridCols} gap-2`}>
                    {sets.map((setItem, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl border px-1.5 py-1 flex items-center justify-between gap-1 transition-colors ${
                          setItem.completed
                            ? ex.isDropSet
                              ? 'bg-sky-500/18 border-sky-400/65'
                              : activeTab === 'palestra1'
                              ? 'bg-cyan-500/15 border-cyan-400/55'
                              : 'bg-emerald-500/15 border-emerald-400/55'
                            : 'bg-[#090C13] border-white/8'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleSet(
                              activeTab,
                              ex,
                              resolved.weightKg,
                              resolved.notes,
                              sets,
                              idx
                            )
                          }
                          aria-label={`${ex.name} Serie ${idx + 1} ${
                            setItem.completed ? 'completata' : 'da fare'
                          }`}
                          aria-pressed={setItem.completed}
                          className={`min-h-[32px] px-2 rounded-lg font-mono-num text-[11px] font-bold inline-flex items-center justify-center gap-1 shrink-0 transition-colors ${
                            setItem.completed
                              ? ex.isDropSet
                                ? 'bg-sky-400 text-black'
                                : activeTab === 'palestra1'
                                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white'
                                : 'bg-emerald-500 text-black'
                              : 'bg-[#161B29] text-[#A8B3C7] hover:text-white'
                          }`}
                        >
                          {setItem.completed && (
                            <Check className="w-3 h-3 stroke-[2.5]" aria-hidden="true" />
                          )}
                          <span>S{idx + 1}</span>
                        </button>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              handleChangeSetReps(
                                activeTab,
                                ex,
                                resolved.weightKg,
                                resolved.notes,
                                sets,
                                idx,
                                Math.max(0, setItem.reps - repStep)
                              )
                            }
                            aria-label={
                              isSecUnit
                                ? `Diminuisci di 5 secondi ${ex.name} Serie ${idx + 1}`
                                : `Diminuisci ripetizioni ${ex.name} Serie ${idx + 1}`
                            }
                            className="min-h-[30px] min-w-[24px] rounded-md bg-[#161B29] hover:bg-[#21283B] text-[#D6DAE4] flex items-center justify-center"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>

                          <div className="flex items-baseline">
                            <label
                              htmlFor={`reps-${ex.id}-${idx}`}
                              className="sr-only"
                            >
                              {isSecUnit ? 'Secondi' : 'Ripetizioni'} {ex.name} Serie {idx + 1}
                            </label>
                            <input
                              id={`reps-${ex.id}-${idx}`}
                              type="number"
                              min="0"
                              max="200"
                              value={setItem.reps}
                              onChange={(e) =>
                                handleChangeSetReps(
                                  activeTab,
                                  ex,
                                  resolved.weightKg,
                                  resolved.notes,
                                  sets,
                                  idx,
                                  parseInt(e.target.value, 10) || 0
                                )
                              }
                              className="w-7 bg-transparent text-center font-mono-num text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-cyan-400 rounded"
                            />
                            <span className="text-[10px] text-[#8E98AD] pr-0.5">
                              {isSecUnit ? 's' : 'r'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              handleChangeSetReps(
                                activeTab,
                                ex,
                                resolved.weightKg,
                                resolved.notes,
                                sets,
                                idx,
                                setItem.reps + repStep
                              )
                            }
                            aria-label={
                              isSecUnit
                                ? `Aumenta di 5 secondi ${ex.name} Serie ${idx + 1}`
                                : `Aumenta ripetizioni ${ex.name} Serie ${idx + 1}`
                            }
                            className="min-h-[30px] min-w-[24px] rounded-md bg-[#161B29] hover:bg-[#21283B] text-[#D6DAE4] flex items-center justify-center"
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* NUOTO (SCHEDA FISSA 52 VASCHE / 1.300 M + STORICO DATATO) */}
      {activeTab === 'nuoto' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* Nuoto Intenso + Storico Sessioni Vasca 25m */}
          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              weekData.nuotoIntenso.completed
                ? 'bg-gradient-to-br from-[#0A2431] via-[#101824] to-[#0D1018] border-cyan-400/50'
                : 'bg-gradient-to-br from-[#121826] to-[#0D1018] border-white/10'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-cyan-500/20 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
                  <Waves className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    {swimTemplates.nuotoIntensoTitle}
                  </h2>
                  <p className="text-xs text-[#A8B3C7]">
                    {swimTemplates.nuotoIntensoSubtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onUpdateSwim('nuotoIntenso', {
                    completed: !weekData.nuotoIntenso.completed,
                  })
                }
                className={`min-h-[44px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                  weekData.nuotoIntenso.completed
                    ? 'bg-cyan-400 text-black'
                    : 'bg-[#171E2E] text-white border border-white/10'
                }`}
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                {weekData.nuotoIntenso.completed ? 'Completato' : 'Segna Fatto'}
              </button>
            </div>

            {/* Weekly quick timer box */}
            <div className="rounded-xl bg-[#090C13] border border-white/8 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-medium text-[#A8B3C7] block">
                    Tempo Settimana Corrente (52 vasche · 1.300 m)
                  </span>
                  {weekData.nuotoIntenso.timeSeconds > 0 && (
                    <span className="font-mono-num text-[11px] text-sky-300">
                      Passo medio:{' '}
                      {formatSwimPacePer100m(weekData.nuotoIntenso.timeSeconds, 1300)}
                    </span>
                  )}
                </div>
                <span className="font-mono-num text-xl font-bold text-cyan-300">
                  {formatSwimTime(weekData.nuotoIntenso.timeSeconds)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="nuoto-intenso-min"
                    className="block text-[11px] text-[#A8B3C7] mb-1"
                  >
                    Minuti
                  </label>
                  <input
                    id="nuoto-intenso-min"
                    type="number"
                    min="0"
                    max="180"
                    value={Math.floor(weekData.nuotoIntenso.timeSeconds / 60)}
                    onChange={(e) =>
                      updateSwimMinSec(
                        'nuotoIntenso',
                        parseInt(e.target.value, 10) || 0,
                        weekData.nuotoIntenso.timeSeconds % 60
                      )
                    }
                    className="w-full min-h-[44px] rounded-xl bg-[#141A28] border border-white/10 px-3 font-mono-num text-base font-bold text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div>
                  <label
                    htmlFor="nuoto-intenso-sec"
                    className="block text-[11px] text-[#A8B3C7] mb-1"
                  >
                    Secondi
                  </label>
                  <input
                    id="nuoto-intenso-sec"
                    type="number"
                    min="0"
                    max="59"
                    value={weekData.nuotoIntenso.timeSeconds % 60}
                    onChange={(e) =>
                      updateSwimMinSec(
                        'nuotoIntenso',
                        Math.floor(weekData.nuotoIntenso.timeSeconds / 60),
                        parseInt(e.target.value, 10) || 0
                      )
                    }
                    className="w-full min-h-[44px] rounded-xl bg-[#141A28] border border-white/10 px-3 font-mono-num text-base font-bold text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              {intenseDelta && (
                <div
                  className={`flex items-center gap-1.5 text-xs font-mono-num font-semibold ${
                    intenseDelta.improved ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{intenseDelta.label}</span>
                </div>
              )}
            </div>

            {/* Storico Sessioni Nuoto (vasca da 25m · 52 vasche / 1.300m) */}
            <div className="rounded-xl bg-[#090C13] border border-cyan-500/20 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-cyan-400" aria-hidden="true" />
                    Storico Sessioni di Nuoto
                  </h3>
                  <p className="text-[11px] text-[#9BA6BC]">
                    Vasca da 25 m · 52 vasche utili (8+32+12 = 1.300 m, escluse ultime 6 di defaticamento)
                  </p>
                </div>
                <span className="font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                  {sortedSwimHistory.length} sessioni
                </span>
              </div>

              {/* Add dated swim session */}
              <form
                onSubmit={handleSaveSwimSession}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1"
              >
                <div className="sm:col-span-5">
                  <label
                    htmlFor="swim-history-date"
                    className="block text-[10px] text-[#9BA6BC] mb-1"
                  >
                    Data sessione
                  </label>
                  <input
                    id="swim-history-date"
                    type="date"
                    value={swimLogDate}
                    onChange={(e) => setSwimLogDate(e.target.value)}
                    className="w-full min-h-[40px] rounded-xl bg-[#141A28] border border-white/10 px-2.5 font-mono-num text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="swim-history-min"
                    className="block text-[10px] text-[#9BA6BC] mb-1"
                  >
                    Min
                  </label>
                  <input
                    id="swim-history-min"
                    type="number"
                    min="1"
                    max="180"
                    value={swimLogMin}
                    onChange={(e) =>
                      setSwimLogMin(Math.max(0, parseInt(e.target.value, 10) || 0))
                    }
                    className="w-full min-h-[40px] rounded-xl bg-[#141A28] border border-white/10 px-2.5 font-mono-num text-xs font-bold text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="swim-history-sec"
                    className="block text-[10px] text-[#9BA6BC] mb-1"
                  >
                    Sec
                  </label>
                  <input
                    id="swim-history-sec"
                    type="number"
                    min="0"
                    max="59"
                    value={swimLogSec}
                    onChange={(e) =>
                      setSwimLogSec(
                        Math.max(0, Math.min(59, parseInt(e.target.value, 10) || 0))
                      )
                    }
                    className="w-full min-h-[40px] rounded-xl bg-[#141A28] border border-white/10 px-2.5 font-mono-num text-xs font-bold text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="sm:col-span-3 flex items-end">
                  <button
                    type="submit"
                    className="w-full min-h-[40px] rounded-xl bg-gradient-to-r from-cyan-500 to-sky-500 hover:brightness-110 text-black text-xs font-bold px-3 inline-flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Registra
                  </button>
                </div>
              </form>

              {newSwimTotalSec > 0 && (
                <div className="text-[11px] font-mono-num text-[#9BA6BC]">
                  Anteprima: 52 vasche utili (1.300 m) — Tempo{' '}
                  <span className="text-white font-semibold">
                    {formatSwimTimeApostrophe(newSwimTotalSec)}
                  </span>{' '}
                  — Passo medio:{' '}
                  <span className="text-cyan-300 font-semibold">
                    {formatSwimPacePer100m(newSwimTotalSec, 1300)}
                  </span>
                </div>
              )}

              {/* Chronological Sessions List */}
              {sortedSwimHistory.length === 0 ? (
                <p className="text-xs text-[#9BA6BC] py-2">
                  Nessuna sessione registrata nello storico.
                </p>
              ) : (
                <ul className="divide-y divide-white/8 pt-1">
                  {sortedSwimHistory.map((entry) => {
                    const pace = formatSwimPacePer100m(
                      entry.timeSeconds,
                      entry.distanceM
                    );
                    const timeFmt = formatSwimTimeApostrophe(entry.timeSeconds);
                    return (
                      <li
                        key={entry.id}
                        className="py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span className="text-xs font-bold text-white">
                              {formatItalianDate(entry.date)}
                            </span>
                            <span className="text-[11px] text-[#9BA6BC]">
                              · {entry.laps} vasche utili (1.300 m)
                            </span>
                          </div>
                          <div className="font-mono-num text-xs flex flex-wrap items-center gap-x-3 gap-y-0.5">
                            <span className="text-cyan-300 font-bold">
                              Tempo: {timeFmt}
                            </span>
                            <span className="text-emerald-300 font-semibold">
                              Passo medio: {pace}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onDeleteSwimHistoryEntry(entry.id)}
                          aria-label={`Elimina sessione nuoto del ${formatItalianDate(entry.date)}`}
                          className="min-h-[36px] min-w-[36px] rounded-lg text-[#8E98AD] hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>

          {/* Nuoto Tecnico (solo completamento, nessun tracciamento tempo) */}
          <div
            className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
              weekData.nuotoTecnico.completed
                ? 'bg-gradient-to-br from-[#171535] via-[#111625] to-[#0D1018] border-violet-400/50'
                : 'bg-gradient-to-br from-[#121626] to-[#0D1018] border-white/10'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-violet-500/20 border border-violet-400/35 text-violet-300 flex items-center justify-center shrink-0">
                  <Waves className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">
                    {swimTemplates.nuotoTecnicoTitle}
                  </h2>
                  <p className="text-xs text-[#A8B3C7]">
                    {swimTemplates.nuotoTecnicoSubtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onUpdateSwim('nuotoTecnico', {
                    completed: !weekData.nuotoTecnico.completed,
                  })
                }
                className={`min-h-[44px] px-4 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 ${
                  weekData.nuotoTecnico.completed
                    ? 'bg-violet-400 text-black'
                    : 'bg-[#171E2E] text-white border border-white/10'
                }`}
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                {weekData.nuotoTecnico.completed ? 'Completato' : 'Segna Fatto'}
              </button>
            </div>

            <div className="rounded-xl bg-[#090C13] border border-white/8 p-4 flex items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-white">
                  Sessione Soft · Solo Completamento
                </div>
                <p className="text-xs text-[#9BA6BC]">
                  Focus su tecnica, respirazione e Pull Buoy a ritmo controllato.
                </p>
              </div>
              <span
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                  weekData.nuotoTecnico.completed
                    ? 'bg-violet-500/15 border-violet-400/40 text-violet-200'
                    : 'bg-[#141A28] border-white/10 text-[#9BA6BC]'
                }`}
              >
                {weekData.nuotoTecnico.completed ? 'Fatto' : 'Da fare'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

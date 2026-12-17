import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppBackupData,
  BodyWeightEntry,
  CycleCloseBackupRecord,
  ExerciseDefinition,
  ExerciseLogState,
  FavoriteMeal,
  MealEntry,
  NutritionTargetsConfig,
  SwimHistoryEntry,
  SwimSessionLog,
  SwimTemplateConfig,
} from './types/tracker';
import {
  DEFAULT_SWIM_HISTORY,
  DEFAULT_SWIM_TEMPLATES,
  EXERCISES_CATALOG,
} from './data/exercises';
import {
  createCycle,
  createDefaultAppState,
  createEmptyDailyNutritionLog,
} from './data/initialState';
import {
  calculateCycleProgress,
  calculateDailyNutritionSummary,
  closeCycleAndPrepareNextState,
  formatSwimTimeApostrophe,
  syncCatalogToWeeks,
  validateAndParseBackup,
} from './utils/calculations';
import {
  DailyNutritionOverviewCard,
  WorkoutOverviewSummary,
} from './components/DashboardSummary';
import { WorkoutSubTab, WorkoutView } from './components/WorkoutView';
import { NutritionView } from './components/NutritionView';
import { StatisticsView } from './components/StatisticsView';
import { ProgressBackupView } from './components/ProgressBackupView';
import { ExerciseGuideDrawer } from './components/ExerciseGuideDrawer';
import { PinnedBottomTimerBar, RestTimerState } from './components/RestTimerBar';
import { ScheduleEditorModal } from './components/ScheduleEditorModal';
import {
  AllenamentoNavIcon,
  ArchivioNavIcon,
  NutrizioneNavIcon,
  StatisticheNavIcon,
} from './components/NavCategoryIcons';

const STORAGE_KEY = 'winterarc_tracker_v6';
const LEGACY_V5_STORAGE_KEY = 'winterarc_tracker_v5';
const CYCLE_BACKUPS_STORAGE_KEY = 'winterarc_cycle_backups_v1';

const COMPOUND_REP_5_8_IDS = new Set([
  'w1_1',
  'w1_2',
  'w1_3',
  'w1_4',
  'w1_5',
  'w1_6',
  'w2_1',
  'w2_2',
  'w2_3',
  'w2_5',
]);

type MainViewTab = 'allenamento' | 'nutrizione' | 'statistiche' | 'archivio';

function triggerJsonDownload(jsonText: string, fileName: string) {
  const blob = new Blob([jsonText], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function loadCycleBackups(): CycleCloseBackupRecord[] {
  try {
    const raw = localStorage.getItem(CYCLE_BACKUPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CycleCloseBackupRecord =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.fileName === 'string' &&
        typeof item.snapshotJson === 'string'
    );
  } catch {
    return [];
  }
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function playFinishChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.16, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  } catch {
    // Ignore audio context restrictions if muted
  }
}

function loadInitialState(): AppBackupData {
  const today = getTodayIso();
  try {
    const rawV6 = localStorage.getItem(STORAGE_KEY);
    if (rawV6) {
      const parsed = validateAndParseBackup(rawV6);
      if (parsed.ok) {
        return parsed.data;
      }
    }
    const rawV5 = localStorage.getItem(LEGACY_V5_STORAGE_KEY);
    if (rawV5) {
      const parsed = validateAndParseBackup(rawV5);
      if (parsed.ok) {
        const migratedCatalog = (parsed.data.exerciseCatalog ?? EXERCISES_CATALOG).map((ex) => {
          if (!COMPOUND_REP_5_8_IDS.has(ex.id)) return ex;
          if (ex.repRange === '6-8' || ex.repRange === '6-8/lato') {
            return {
              ...ex,
              repMin: 5,
              repMax: 8,
              repRange: ex.id === 'w1_4' ? '5-8/lato' : '5-8',
            };
          }
          return ex;
        });
        return {
          ...parsed.data,
          exerciseCatalog: migratedCatalog,
        };
      }
    }
  } catch {
    // Fallback to default seed data if storage is unavailable
  }
  return createDefaultAppState(today);
}

export default function App() {
  const [appState, setAppState] = useState<AppBackupData>(() => loadInitialState());
  const [cycleBackups, setCycleBackups] = useState<CycleCloseBackupRecord[]>(() =>
    loadCycleBackups()
  );
  const [mainTab, setMainTab] = useState<MainViewTab>('allenamento');
  const [workoutSubTab, setWorkoutSubTab] = useState<WorkoutSubTab>('palestra1');
  const [selectedNutritionDate, setSelectedNutritionDate] = useState<string>(() => getTodayIso());
  const [guideExercise, setGuideExercise] = useState<ExerciseDefinition | null>(null);
  const [scheduleEditorOpen, setScheduleEditorOpen] = useState(false);
  const [scheduleEditorInitialTab, setScheduleEditorInitialTab] =
    useState<WorkoutSubTab>('palestra1');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Global Synchronized Rest Timer State (updates both top RestTimerBar & in-card exercise timer box)
  const [timer, setTimer] = useState<RestTimerState>({
    activeExerciseId: null,
    activeLabel: 'Timer Recupero',
    durationSec: 120,
    remainingSec: 120,
    isRunning: false,
    justFinished: false,
  });
  const [timerPinned, setTimerPinned] = useState(false);
  const timerIntervalRef = useRef<number | null>(null);
  const timerEndTimeRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    } catch {
      // Ignore quota errors
    }
  }, [appState]);

  useEffect(() => {
    try {
      localStorage.setItem(CYCLE_BACKUPS_STORAGE_KEY, JSON.stringify(cycleBackups));
    } catch {
      // Ignore quota errors
    }
  }, [cycleBackups]);

  useEffect(() => {
    if (!timer.isRunning) {
      if (timerIntervalRef.current) window.clearInterval(timerIntervalRef.current);
      timerEndTimeRef.current = null;
      return;
    }

    if (!timerEndTimeRef.current) {
      timerEndTimeRef.current = Date.now() + timer.remainingSec * 1000;
    }

    const syncTimer = () => {
      if (!timerEndTimeRef.current) return;
      const diffSec = Math.ceil((timerEndTimeRef.current - Date.now()) / 1000);
      if (diffSec <= 0) {
        timerEndTimeRef.current = null;
        if (timerIntervalRef.current) window.clearInterval(timerIntervalRef.current);
        playFinishChime();
        setTimer((prev) => ({
          ...prev,
          remainingSec: 0,
          isRunning: false,
          justFinished: true,
        }));
      } else {
        setTimer((prev) =>
          prev.isRunning && prev.remainingSec !== diffSec
            ? { ...prev, remainingSec: diffSec }
            : prev
        );
      }
    };

    timerIntervalRef.current = window.setInterval(syncTimer, 250);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncTimer();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', syncTimer);

    return () => {
      if (timerIntervalRef.current) window.clearInterval(timerIntervalRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', syncTimer);
    };
  }, [timer.isRunning]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const catalog = useMemo(
    () =>
      appState.exerciseCatalog && appState.exerciseCatalog.length > 0
        ? appState.exerciseCatalog
        : EXERCISES_CATALOG,
    [appState.exerciseCatalog]
  );

  const swimTemplates = useMemo(
    () => appState.swimTemplates ?? DEFAULT_SWIM_TEMPLATES,
    [appState.swimTemplates]
  );

  const swimHistory = useMemo(
    () => appState.swimHistory ?? DEFAULT_SWIM_HISTORY,
    [appState.swimHistory]
  );

  const activeCycle = useMemo(
    () =>
      appState.cycles.find((c) => c.id === appState.currentCycleId) ??
      appState.cycles[0],
    [appState.cycles, appState.currentCycleId]
  );

  const activeWeekData = useMemo(
    () => activeCycle.weeks[appState.currentWeek] ?? activeCycle.weeks[1],
    [activeCycle, appState.currentWeek]
  );

  const previousWeekData = useMemo(() => {
    if (appState.currentWeek <= 1) return null;
    return activeCycle.weeks[appState.currentWeek - 1] ?? null;
  }, [activeCycle, appState.currentWeek]);

  const nextWeekData = useMemo(() => {
    if (appState.currentWeek >= 6) return null;
    return activeCycle.weeks[appState.currentWeek + 1] ?? null;
  }, [activeCycle, appState.currentWeek]);

  const cycleProgress = useMemo(
    () => calculateCycleProgress(activeCycle, appState.currentWeek),
    [activeCycle, appState.currentWeek]
  );

  const dayNutritionLog = useMemo(() => {
    return (
      appState.nutritionLogs[selectedNutritionDate] ??
      createEmptyDailyNutritionLog(selectedNutritionDate, 'ON')
    );
  }, [appState.nutritionLogs, selectedNutritionDate]);

  const activeMacroTarget =
    dayNutritionLog.dayType === 'ON'
      ? appState.nutritionTargets.onDay
      : appState.nutritionTargets.offDay;

  const nutritionSummary = useMemo(
    () => calculateDailyNutritionSummary(dayNutritionLog, activeMacroTarget),
    [dayNutritionLog, activeMacroTarget]
  );

  const handleSelectCycle = (cycleId: string) => {
    setAppState((prev) => {
      const target = prev.cycles.find((c) => c.id === cycleId);
      const nextWeek = target?.closedAt && target.closedAtWeek ? target.closedAtWeek : 1;
      return { ...prev, currentCycleId: cycleId, currentWeek: nextWeek };
    });
  };

  const handleCreateCycle = () => {
    const nextNum = appState.cycles.length + 1;
    const newCycle = createCycle(
      `ciclo-${Date.now()}`,
      `Ciclo ${nextNum} · Blocco 6+1`,
      getTodayIso(),
      false,
      catalog
    );
    setAppState((prev) => ({
      ...prev,
      cycles: [...prev.cycles, newCycle],
      currentCycleId: newCycle.id,
      currentWeek: 1,
    }));
    showToast(`Creato ${newCycle.name}`);
  };

  const handleCloseCycleEarly = (startNewCycle: boolean, carryOverLoads: boolean) => {
    const today = getTodayIso();
    const nowIso = new Date().toISOString();
    const result = closeCycleAndPrepareNextState({
      state: appState,
      catalog,
      todayIso: today,
      startNewCycle,
      carryOverLoads,
      exportedAt: nowIso,
    });

    const snapshotJson = JSON.stringify(result.backupPayload, null, 2);
    setAppState(result.nextState);
    triggerJsonDownload(snapshotJson, result.backupFilename);

    const record: CycleCloseBackupRecord = {
      id: `cb-${Date.now()}`,
      cycleId: result.closedCycle.id,
      cycleName: result.closedCycle.name,
      closedAt: today,
      closedAtWeek: result.closedAtWeek,
      fileName: result.backupFilename,
      createdAt: nowIso,
      snapshotJson,
    };
    setCycleBackups((prev) => [record, ...prev].slice(0, 12));

    const weekBadge =
      result.closedAtWeek === 7 ? 'SC' : `S${result.closedAtWeek}`;
    showToast(
      startNewCycle
        ? `${result.closedCycle.name} chiuso a ${weekBadge} · Nuovo ciclo avviato · Backup JSON scaricato`
        : `${result.closedCycle.name} chiuso (${weekBadge}) · Backup JSON scaricato`
    );
  };

  const handleReopenCycle = () => {
    setAppState((prev) => ({
      ...prev,
      cycles: prev.cycles.map((c) => {
        if (c.id !== activeCycle.id) return c;
        const { closedAt: _closedAt, closedAtWeek: _closedAtWeek, ...rest } = c;
        return rest;
      }),
    }));
    showToast(`${activeCycle.name} riaperto`);
  };

  const handleSelectWeek = (weekNumber: number) => {
    setAppState((prev) => ({ ...prev, currentWeek: weekNumber }));
  };

  const updateActiveWeek = (
    updater: (week: typeof activeWeekData) => typeof activeWeekData
  ) => {
    setAppState((prev) => ({
      ...prev,
      cycles: prev.cycles.map((c) => {
        if (c.id !== activeCycle.id) return c;
        const currWeek = c.weeks[prev.currentWeek] ?? c.weeks[1];
        return {
          ...c,
          weeks: {
            ...c.weeks,
            [prev.currentWeek]: updater(currWeek),
          },
        };
      }),
    }));
  };

  const handleUpdateExercise = (
    session: 'palestra1' | 'palestra2',
    exerciseId: string,
    patch: Partial<ExerciseLogState>
  ) => {
    setAppState((prev) => ({
      ...prev,
      cycles: prev.cycles.map((c) => {
        if (c.id !== activeCycle.id) return c;
        const nextWeeks = { ...c.weeks };
        const currWeek = nextWeeks[prev.currentWeek] ?? nextWeeks[1];
        const current = currWeek[session][exerciseId];
        if (!current) return c;

        const updatedEntry = { ...current, ...patch };
        nextWeeks[prev.currentWeek] = {
          ...currWeek,
          [session]: {
            ...currWeek[session],
            [exerciseId]: updatedEntry,
          },
        };

        // Carry over weight & notes cleanly to subsequent uncustomized load weeks (W+1..6)
        if (prev.currentWeek < 6 && (patch.weightKg !== undefined || patch.notes !== undefined)) {
          for (let w = prev.currentWeek + 1; w <= 6; w++) {
            const fw = nextWeeks[w];
            if (!fw || !fw[session][exerciseId]) continue;
            const futureEntry = fw[session][exerciseId];
            let changed = false;
            const nextFuture = { ...futureEntry };
            if (patch.weightKg !== undefined && !futureEntry.weightCustomized) {
              nextFuture.weightKg = updatedEntry.weightKg;
              changed = true;
            }
            if (patch.notes !== undefined && !futureEntry.notesCustomized) {
              nextFuture.notes = updatedEntry.notes;
              changed = true;
            }
            if (changed) {
              nextWeeks[w] = {
                ...fw,
                [session]: {
                  ...fw[session],
                  [exerciseId]: nextFuture,
                },
              };
            }
          }
        }

        return { ...c, weeks: nextWeeks };
      }),
    }));
  };

  const handleApplyProgression = (
    session: 'palestra1' | 'palestra2',
    exerciseId: string,
    nextWeightKg: number,
    targetWeekNumber: number
  ) => {
    setAppState((prev) => ({
      ...prev,
      cycles: prev.cycles.map((c) => {
        if (c.id !== activeCycle.id) return c;
        const nextWeeks = { ...c.weeks };
        const targetWk = nextWeeks[targetWeekNumber];
        if (!targetWk || !targetWk[session][exerciseId]) return c;

        nextWeeks[targetWeekNumber] = {
          ...targetWk,
          [session]: {
            ...targetWk[session],
            [exerciseId]: {
              ...targetWk[session][exerciseId],
              weightKg: nextWeightKg,
              weightCustomized: true,
              progressionApplied: true,
            },
          },
        };

        // Propagate new baseline load to subsequent uncustomized load weeks up to S6
        for (let w = targetWeekNumber + 1; w <= 6; w++) {
          const fw = nextWeeks[w];
          if (!fw || !fw[session][exerciseId]) continue;
          const futureEntry = fw[session][exerciseId];
          if (!futureEntry.weightCustomized) {
            nextWeeks[w] = {
              ...fw,
              [session]: {
                ...fw[session],
                [exerciseId]: {
                  ...futureEntry,
                  weightKg: nextWeightKg,
                },
              },
            };
          }
        }

        return { ...c, weeks: nextWeeks };
      }),
    }));
    showToast(
      `Carico S${targetWeekNumber} aumentato a ${nextWeightKg} kg`
    );
  };

  const handleSaveSchedule = (
    nextCatalog: ExerciseDefinition[],
    nextSwimTemplates: SwimTemplateConfig
  ) => {
    setAppState((prev) => ({
      ...prev,
      exerciseCatalog: nextCatalog,
      swimTemplates: nextSwimTemplates,
      cycles: prev.cycles.map((c) => ({
        ...c,
        weeks: syncCatalogToWeeks(c.weeks, nextCatalog),
      })),
    }));
    showToast('Scheda aggiornata (serie e note preservate)');
  };

  const handleToggleSessionCompleted = (session: 'palestra1' | 'palestra2') => {
    updateActiveWeek((week) => {
      if (session === 'palestra1') {
        return { ...week, palestra1Completed: !week.palestra1Completed };
      }
      return { ...week, palestra2Completed: !week.palestra2Completed };
    });
  };

  const handleUpdateSwim = (
    type: 'nuotoIntenso' | 'nuotoTecnico',
    patch: Partial<SwimSessionLog>
  ) => {
    updateActiveWeek((week) => ({
      ...week,
      [type]: { ...week[type], ...patch },
    }));
  };

  const handleAddSwimHistoryEntry = (entry: Omit<SwimHistoryEntry, 'id'>) => {
    const newEntry: SwimHistoryEntry = {
      ...entry,
      id: `swim-${Date.now()}`,
    };
    setAppState((prev) => ({
      ...prev,
      swimHistory: [newEntry, ...(prev.swimHistory ?? DEFAULT_SWIM_HISTORY)],
    }));
    showToast(`Nuoto registrato: ${formatSwimTimeApostrophe(entry.timeSeconds)}`);
  };

  const handleDeleteSwimHistoryEntry = (id: string) => {
    setAppState((prev) => ({
      ...prev,
      swimHistory: (prev.swimHistory ?? DEFAULT_SWIM_HISTORY).filter(
        (item) => item.id !== id
      ),
    }));
    showToast('Sessione nuoto rimossa dallo storico');
  };

  // Timer Actions
  const handleStartExerciseTimer = (ex: ExerciseDefinition) => {
    setTimerPinned(true);
    timerEndTimeRef.current = Date.now() + ex.restSeconds * 1000;
    setTimer({
      activeExerciseId: ex.id,
      activeLabel: `Recupero · ${ex.name}`,
      durationSec: ex.restSeconds,
      remainingSec: ex.restSeconds,
      isRunning: true,
      justFinished: false,
    });
  };

  const handleToggleTimerRun = () => {
    setTimerPinned(true);
    setTimer((prev) => {
      const nextRem = prev.remainingSec === 0 ? prev.durationSec : prev.remainingSec;
      const willRun = !prev.isRunning;
      timerEndTimeRef.current = willRun ? Date.now() + nextRem * 1000 : null;
      return {
        ...prev,
        remainingSec: nextRem,
        justFinished: false,
        isRunning: willRun,
      };
    });
  };

  const handleResetTimer = () => {
    timerEndTimeRef.current = null;
    setTimer((prev) => ({
      ...prev,
      isRunning: false,
      justFinished: false,
      remainingSec: prev.durationSec,
    }));
  };

  const handleDismissPinnedTimer = () => {
    timerEndTimeRef.current = null;
    setTimerPinned(false);
    setTimer((prev) => ({
      ...prev,
      activeExerciseId: null,
      activeLabel: 'Timer Recupero',
      isRunning: false,
      justFinished: false,
      remainingSec: prev.durationSec,
    }));
  };

  const handleAdd15SecTimer = () => {
    setTimer((prev) => {
      const nextRem = prev.remainingSec + 15;
      if (prev.isRunning && timerEndTimeRef.current) {
        timerEndTimeRef.current += 15000;
      }
      return {
        ...prev,
        durationSec: Math.max(prev.durationSec, nextRem),
        remainingSec: nextRem,
        justFinished: false,
      };
    });
  };

  // Nutrition Handlers
  const updateDayNutrition = (
    updater: (log: typeof dayNutritionLog) => typeof dayNutritionLog
  ) => {
    setAppState((prev) => {
      const curr =
        prev.nutritionLogs[selectedNutritionDate] ??
        createEmptyDailyNutritionLog(selectedNutritionDate, 'ON');
      return {
        ...prev,
        nutritionLogs: {
          ...prev.nutritionLogs,
          [selectedNutritionDate]: updater(curr),
        },
      };
    });
  };

  const handleSetDayType = (dayType: 'ON' | 'OFF') => {
    updateDayNutrition((log) => ({ ...log, dayType }));
  };

  const handleAddMeal = (meal: Omit<MealEntry, 'id' | 'timestamp'>) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const newMeal: MealEntry = {
      ...meal,
      id: `meal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: `${hh}:${mm}`,
    };
    updateDayNutrition((log) => ({
      ...log,
      meals: [newMeal, ...log.meals],
    }));
    showToast(`Aggiunto: ${meal.name}`);
  };

  const handleDeleteMeal = (mealId: string) => {
    updateDayNutrition((log) => ({
      ...log,
      meals: log.meals.filter((m) => m.id !== mealId),
    }));
  };

  const handleUpdateTargets = (next: NutritionTargetsConfig) => {
    setAppState((prev) => ({ ...prev, nutritionTargets: next }));
    showToast('Target nutrizionali aggiornati');
  };

  const handleUpdateFavoriteMeal = (updated: FavoriteMeal) => {
    setAppState((prev) => ({
      ...prev,
      favoriteMeals: prev.favoriteMeals.map((f) =>
        f.id === updated.id ? updated : f
      ),
    }));
    showToast('Preferito aggiornato');
  };

  const handleAddFavoriteMeal = (meal: Omit<FavoriteMeal, 'id'>) => {
    const nextFav: FavoriteMeal = {
      ...meal,
      id: `fav-${Date.now()}`,
    };
    setAppState((prev) => ({
      ...prev,
      favoriteMeals: [...prev.favoriteMeals, nextFav],
    }));
    showToast(`Salvato nei preferiti: ${meal.label}`);
  };

  // Weight & Backup Handlers
  const handleAddWeightEntry = (entry: Omit<BodyWeightEntry, 'id'>) => {
    const newEntry: BodyWeightEntry = {
      ...entry,
      id: `w-${Date.now()}`,
    };
    setAppState((prev) => ({
      ...prev,
      weightHistory: [...prev.weightHistory, newEntry],
    }));
    showToast(`Peso registrato: ${entry.weightKg.toFixed(1)} kg`);
  };

  const handleDeleteWeightEntry = (id: string) => {
    setAppState((prev) => ({
      ...prev,
      weightHistory: prev.weightHistory.filter((w) => w.id !== id),
    }));
  };

  const handleExportBackup = () => {
    const payload: AppBackupData = {
      ...appState,
      exportedAt: new Date().toISOString(),
    };
    triggerJsonDownload(
      JSON.stringify(payload, null, 2),
      `winterarc-backup-${getTodayIso()}.json`
    );
    showToast('Backup JSON esportato');
  };

  const handleDownloadCycleBackup = (record: CycleCloseBackupRecord) => {
    triggerJsonDownload(record.snapshotJson, record.fileName);
    showToast(`Backup scaricato: ${record.fileName}`);
  };

  const handleImportBackup = (jsonText: string) => {
    const parsed = validateAndParseBackup(jsonText);
    if (!parsed.ok) {
      return { ok: false, message: parsed.error };
    }
    setAppState(parsed.data);
    showToast('Backup JSON importato con successo');
    return { ok: true, message: 'Dati ripristinati correttamente dal file JSON.' };
  };

  const handleResetDefaults = () => {
    const fresh = createDefaultAppState(getTodayIso());
    setAppState(fresh);
    showToast('Dati predefiniti ripristinati');
  };

  return (
    <div
      className={`relative min-h-screen bg-[#06080E] text-[#F4F5F7] overflow-x-clip ${
        timerPinned ? 'pb-40 md:pb-28' : 'pb-24 md:pb-10'
      }`}
    >
      {/* Subtle Arctic Obsidian Atmospheric Glow */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top_left,rgba(6,182,212,0.12),transparent_55%),radial-gradient(ellipse_at_top_right,rgba(59,130,246,0.10),transparent_55%)]"
        aria-hidden="true"
      />

      {/* Compact Top Navigation Bar with WinterArc SVG Emblem */}
      <header className="sticky top-0 z-30 h-14 bg-[#070A12]/88 backdrop-blur-xl border-b border-cyan-500/15">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setMainTab('allenamento');
            }}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          >
            {/* Geometric WinterArc Barbell Crest SVG */}
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              aria-hidden="true"
              className="shrink-0 drop-shadow-[0_0_8px_rgba(34,211,238,0.4)]"
            >
              <defs>
                <linearGradient id="winterArcLogoGrad" x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#22D3EE" />
                  <stop offset="55%" stopColor="#38BDF8" />
                  <stop offset="100%" stopColor="#6366F1" />
                </linearGradient>
              </defs>
              <rect x="1.5" y="1.5" width="25" height="25" rx="7" fill="#0B1324" stroke="url(#winterArcLogoGrad)" strokeWidth="1.5" />
              {/* Asta orizzontale centrale */}
              <line x1="3.1" y1="14" x2="24.9" y2="14" stroke="#E0F2FE" strokeWidth="1.9" strokeLinecap="round" />
              {/* Collari di chiusura */}
              <rect x="3.8" y="11.8" width="0.9" height="4.4" rx="0.45" fill="#E0F2FE" />
              <rect x="23.3" y="11.8" width="0.9" height="4.4" rx="0.45" fill="#E0F2FE" />
              {/* Dischi esterni più piccoli */}
              <rect x="5.0" y="9.5" width="1.9" height="9" rx="0.9" fill="#38BDF8" />
              <rect x="21.1" y="9.5" width="1.9" height="9" rx="0.9" fill="#38BDF8" />
              {/* Dischi interni grandi */}
              <rect x="7.3" y="7.5" width="2.7" height="13" rx="1.1" fill="url(#winterArcLogoGrad)" />
              <rect x="18.0" y="7.5" width="2.7" height="13" rx="1.1" fill="url(#winterArcLogoGrad)" />
              {/* Fermi interni manica bilanciere */}
              <rect x="10.3" y="12.2" width="0.9" height="3.6" rx="0.4" fill="#E0F2FE" />
              <rect x="16.8" y="12.2" width="0.9" height="3.6" rx="0.4" fill="#E0F2FE" />
            </svg>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-base sm:text-lg font-extrabold tracking-tight bg-gradient-to-r from-white via-cyan-100 to-sky-400 bg-clip-text text-transparent">
                WinterArc
              </span>
              <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-400/75">
                Hybrid
              </span>
            </div>
          </a>

          <nav aria-label="Navigazione principale" className="hidden md:flex items-center gap-2 lg:gap-4 text-sm font-semibold">
            <button
              type="button"
              onClick={() => setMainTab('allenamento')}
              className={`min-h-[38px] px-3 rounded-xl inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all border ${
                mainTab === 'allenamento'
                  ? 'bg-cyan-500/15 text-white border-cyan-400/50 shadow-[0_0_16px_rgba(34,211,238,0.16)]'
                  : 'text-[#A3ACBE] border-transparent hover:text-white hover:bg-white/5'
              }`}
            >
              <AllenamentoNavIcon active={mainTab === 'allenamento'} className="w-4 h-4" />
              <span>Allenamento</span>
            </button>
            <button
              type="button"
              onClick={() => setMainTab('nutrizione')}
              className={`min-h-[38px] px-3 rounded-xl inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all border ${
                mainTab === 'nutrizione'
                  ? 'bg-emerald-500/15 text-white border-emerald-400/50 shadow-[0_0_16px_rgba(16,185,129,0.16)]'
                  : 'text-[#A3ACBE] border-transparent hover:text-white hover:bg-white/5'
              }`}
            >
              <NutrizioneNavIcon active={mainTab === 'nutrizione'} className="w-4 h-4" />
              <span>Nutrizione</span>
            </button>
            <button
              type="button"
              onClick={() => setMainTab('statistiche')}
              className={`min-h-[38px] px-3 rounded-xl inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all border ${
                mainTab === 'statistiche'
                  ? 'bg-sky-500/15 text-white border-sky-400/50 shadow-[0_0_16px_rgba(56,189,248,0.16)]'
                  : 'text-[#A3ACBE] border-transparent hover:text-white hover:bg-white/5'
              }`}
            >
              <StatisticheNavIcon active={mainTab === 'statistiche'} className="w-4 h-4" />
              <span>Statistiche</span>
            </button>
            <button
              type="button"
              onClick={() => setMainTab('archivio')}
              className={`min-h-[38px] px-3 rounded-xl inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-all border ${
                mainTab === 'archivio'
                  ? 'bg-violet-500/15 text-white border-violet-400/50 shadow-[0_0_16px_rgba(167,139,250,0.16)]'
                  : 'text-[#A3ACBE] border-transparent hover:text-white hover:bg-white/5'
              }`}
            >
              <ArchivioNavIcon active={mainTab === 'archivio'} className="w-4 h-4" />
              <span>Archivio</span>
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Container */}
      <main id="top" className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 space-y-6">
        {mainTab === 'allenamento' && (
          <div className="space-y-4">
            <WorkoutOverviewSummary
              cycles={appState.cycles}
              currentCycleId={activeCycle.id}
              currentWeek={appState.currentWeek}
              weekData={activeWeekData}
              swimTemplates={swimTemplates}
              cycleProgress={cycleProgress}
              onSelectCycle={handleSelectCycle}
              onCreateCycle={handleCreateCycle}
              onCloseCycleEarly={handleCloseCycleEarly}
              onReopenCycle={handleReopenCycle}
              onSelectWeek={handleSelectWeek}
              onSelectSessionFocus={(focus) => setWorkoutSubTab(focus)}
            />

            <WorkoutView
              catalog={catalog}
              swimTemplates={swimTemplates}
              swimHistory={swimHistory}
              weekData={activeWeekData}
              previousWeekData={previousWeekData}
              nextWeekData={nextWeekData}
              activeTab={workoutSubTab}
              timer={timer}
              onChangeTab={setWorkoutSubTab}
              onUpdateExercise={handleUpdateExercise}
              onApplyProgression={handleApplyProgression}
              onToggleSessionCompleted={handleToggleSessionCompleted}
              onUpdateSwim={handleUpdateSwim}
              onAddSwimHistoryEntry={handleAddSwimHistoryEntry}
              onDeleteSwimHistoryEntry={handleDeleteSwimHistoryEntry}
              onOpenGuide={(ex) => setGuideExercise(ex)}
              onStartExerciseTimer={handleStartExerciseTimer}
              onToggleTimerRun={handleToggleTimerRun}
              onResetTimer={handleResetTimer}
              onAdd15SecTimer={handleAdd15SecTimer}
            />
          </div>
        )}

        {mainTab === 'nutrizione' && (
          <div className="space-y-4">
            <DailyNutritionOverviewCard
              nutritionSummary={nutritionSummary}
              dayType={dayNutritionLog.dayType}
            />

            <NutritionView
              selectedDate={selectedNutritionDate}
              onChangeDate={setSelectedNutritionDate}
              dayLog={dayNutritionLog}
              targetsConfig={appState.nutritionTargets}
              favoriteMeals={appState.favoriteMeals}
              onSetDayType={handleSetDayType}
              onAddMeal={handleAddMeal}
              onDeleteMeal={handleDeleteMeal}
              onUpdateTargets={handleUpdateTargets}
              onUpdateFavoriteMeal={handleUpdateFavoriteMeal}
              onAddFavoriteMeal={handleAddFavoriteMeal}
            />
          </div>
        )}

        {mainTab === 'statistiche' && (
          <StatisticsView
            cycles={appState.cycles}
            currentCycleId={activeCycle.id}
            currentWeek={appState.currentWeek}
            catalog={catalog}
            swimTemplates={swimTemplates}
            swimHistory={swimHistory}
            weightHistory={appState.weightHistory}
            nutritionLogs={appState.nutritionLogs}
            profile={appState.profile}
          />
        )}

        {mainTab === 'archivio' && (
          <ProgressBackupView
            profile={appState.profile}
            weightHistory={appState.weightHistory}
            nutritionLogs={appState.nutritionLogs}
            cycleBackups={cycleBackups}
            onAddWeightEntry={handleAddWeightEntry}
            onDeleteWeightEntry={handleDeleteWeightEntry}
            onExportBackup={handleExportBackup}
            onDownloadCycleBackup={handleDownloadCycleBackup}
            onImportBackup={handleImportBackup}
            onResetDefaults={handleResetDefaults}
            onOpenScheduleEditor={(session = workoutSubTab) => {
              setScheduleEditorInitialTab(session);
              setScheduleEditorOpen(true);
            }}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation (4 Categories with Stylized SVGs) */}
      <nav
        aria-label="Menu rapido mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-[#070A12]/95 backdrop-blur-xl border-t border-cyan-500/15 grid grid-cols-4 items-center"
      >
        <button
          type="button"
          onClick={() => setMainTab('allenamento')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold transition-colors ${
            mainTab === 'allenamento' ? 'text-cyan-300' : 'text-[#A3ACBE]'
          }`}
        >
          <AllenamentoNavIcon active={mainTab === 'allenamento'} className="w-5 h-5" />
          <span>Allenamento</span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('nutrizione')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold transition-colors ${
            mainTab === 'nutrizione' ? 'text-emerald-400' : 'text-[#A3ACBE]'
          }`}
        >
          <NutrizioneNavIcon active={mainTab === 'nutrizione'} className="w-5 h-5" />
          <span>Nutrizione</span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('statistiche')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold transition-colors ${
            mainTab === 'statistiche' ? 'text-sky-400' : 'text-[#A3ACBE]'
          }`}
        >
          <StatisticheNavIcon active={mainTab === 'statistiche'} className="w-5 h-5" />
          <span>Statistiche</span>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('archivio')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold transition-colors ${
            mainTab === 'archivio' ? 'text-violet-400' : 'text-[#A3ACBE]'
          }`}
        >
          <ArchivioNavIcon active={mainTab === 'archivio'} className="w-5 h-5" />
          <span>Archivio</span>
        </button>
      </nav>

      {/* Muscle & Execution Guide Drawer */}
      <ExerciseGuideDrawer
        exercise={guideExercise}
        onClose={() => setGuideExercise(null)}
      />

      {/* Customizable Schedule Editor Modal */}
      <ScheduleEditorModal
        isOpen={scheduleEditorOpen}
        catalog={catalog}
        swimTemplates={swimTemplates}
        initialSession={scheduleEditorInitialTab}
        onClose={() => setScheduleEditorOpen(false)}
        onSave={handleSaveSchedule}
      />

      {/* Pinned Floating Bottom Timer Bar when Timer is Activated */}
      {timerPinned && (
        <PinnedBottomTimerBar
          timer={timer}
          onToggleRun={handleToggleTimerRun}
          onReset={handleResetTimer}
          onAdd15Sec={handleAdd15SecTimer}
          onDismiss={handleDismissPinnedTimer}
        />
      )}

      {/* Non-intrusive Feedback Toast */}
      {toastMsg && (
        <div
          role="status"
          className={`fixed right-4 z-50 rounded-xl bg-[#101C30] border border-cyan-400/40 px-4 py-2.5 text-xs font-semibold text-white shadow-xl ${
            timerPinned ? 'bottom-36 md:bottom-24' : 'bottom-20 md:bottom-6'
          }`}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

import {
  DEFAULT_SWIM_HISTORY,
  DEFAULT_SWIM_TEMPLATES,
  EXERCISE_MAP,
  EXERCISES_CATALOG,
} from '../data/exercises';
import { createCycle } from '../data/initialState';
import {
  AppBackupData,
  BodyWeightEntry,
  DailyNutritionLog,
  ExerciseDefinition,
  ExerciseLogState,
  MacroTargets,
  SwimHistoryEntry,
  TrainingCycle,
  WeekLogData,
} from '../types/tracker';

export function formatSwimTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '00:00';
  const clamped = Math.round(totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatSwimTimeApostrophe(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "00'00\"";
  const clamped = Math.round(totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}'${String(secs).padStart(2, '0')}"`;
}

export function formatSwimPacePer100m(
  timeSeconds: number,
  distanceM = 1300
): string {
  if (!Number.isFinite(timeSeconds) || timeSeconds <= 0 || distanceM <= 0) {
    return "00'00\"/100m";
  }
  const per100Sec = Math.floor(timeSeconds / (distanceM / 100));
  const mins = Math.floor(per100Sec / 60);
  const secs = per100Sec % 60;
  return `${String(mins).padStart(2, '0')}'${String(secs).padStart(2, '0')}"/100m`;
}

const FULL_MONTH_NAMES_IT = [
  'Gennaio',
  'Febbraio',
  'Marzo',
  'Aprile',
  'Maggio',
  'Giugno',
  'Luglio',
  'Agosto',
  'Settembre',
  'Ottobre',
  'Novembre',
  'Dicembre',
];

export function formatItalianDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const [, yr, mo, dy] = match;
  const dayNum = parseInt(dy, 10);
  const monthName = FULL_MONTH_NAMES_IT[parseInt(mo, 10) - 1] ?? mo;
  return `${dayNum} ${monthName} ${yr}`;
}

export function calculateSwimTimeDelta(
  currentSec: number,
  previousSec: number | null
): { deltaSec: number; improved: boolean; label: string } | null {
  if (!currentSec || currentSec <= 0 || !previousSec || previousSec <= 0) {
    return null;
  }
  const deltaSec = currentSec - previousSec;
  const abs = Math.abs(deltaSec);
  const sign = deltaSec < 0 ? '-' : deltaSec > 0 ? '+' : '';
  return {
    deltaSec,
    improved: deltaSec < 0,
    label:
      deltaSec === 0
        ? 'Tempo invariato'
        : `${sign}${formatSwimTime(abs)} vs prec.`,
  };
}

export function didReachTopTarget(
  log: ExerciseLogState | undefined,
  repMax: number
): boolean {
  if (!log || !Array.isArray(log.sets) || log.sets.length === 0) return false;
  return log.sets.every((s) => s.completed && s.reps >= repMax);
}

export interface ResolvedExerciseWeekState {
  weightKg: number;
  notes: string;
  canSuggestProgression: boolean;
  progressionApplied: boolean;
  canSuggestCurrentWeekProgression: boolean;
  nextWeekProgressionApplied: boolean;
  nextWeekTargetWeightKg: number;
  nextWeekAppliedWeightKg: number;
  prevWeightKg: number | null;
  suggestedNextWeightKg: number;
  stepKg: number;
}

export function resolveWeekExerciseState(
  weekNumber: number,
  ex: ExerciseDefinition,
  currentLog: ExerciseLogState | undefined,
  prevLog: ExerciseLogState | undefined,
  nextLog?: ExerciseLogState | undefined
): ResolvedExerciseWeekState {
  const stepKg = ex.weightStepKg > 0 ? ex.weightStepKg : ex.isBarbell ? 2.5 : 1;
  const baseWeight = currentLog?.weightKg ?? ex.defaultWeightKg;
  const isLoadProgressionWeek = weekNumber >= 2 && weekNumber <= 6;

  // Carry over previous week's weight automatically if the user hasn't customized this week's weight yet
  const effectiveWeightKg =
    isLoadProgressionWeek && prevLog && !currentLog?.weightCustomized
      ? prevLog.weightKg
      : baseWeight;

  // Carry over previous week's notes cleanly unless customized in this week
  const currentNotes = currentLog?.notes ?? '';
  const effectiveNotes =
    currentNotes.trim().length > 0 || currentLog?.notesCustomized
      ? currentNotes
      : prevLog?.notes || ex.defaultNotes || '';

  const prevWeightKg = prevLog ? prevLog.weightKg : null;
  const reachedPrevTopTarget =
    isLoadProgressionWeek && prevLog ? didReachTopTarget(prevLog, ex.repMax) : false;

  const progressionApplied = isLoadProgressionWeek && Boolean(currentLog?.progressionApplied);
  const suggestedNextWeightKg =
    prevLog !== undefined
      ? Math.round((prevLog.weightKg + stepKg) * 100) / 100
      : Math.round((effectiveWeightKg + stepKg) * 100) / 100;

  const canSuggestProgression =
    isLoadProgressionWeek &&
    reachedPrevTopTarget &&
    !progressionApplied &&
    prevLog !== undefined &&
    effectiveWeightKg <= prevLog.weightKg;

  // Current week (W = 1..5) immediate progression suggestion for W+1
  const canPlanNextWeek = weekNumber >= 1 && weekNumber <= 5;
  const reachedCurrentTopTarget =
    canPlanNextWeek && didReachTopTarget(currentLog, ex.repMax);
  const nextWeekProgressionApplied =
    canPlanNextWeek && Boolean(nextLog?.progressionApplied);
  const nextWeekTargetWeightKg =
    Math.round((effectiveWeightKg + stepKg) * 100) / 100;
  const nextWeekAppliedWeightKg =
    nextLog?.weightKg ?? nextWeekTargetWeightKg;
  const canSuggestCurrentWeekProgression =
    canPlanNextWeek &&
    reachedCurrentTopTarget &&
    !nextWeekProgressionApplied;

  return {
    weightKg: effectiveWeightKg,
    notes: effectiveNotes,
    canSuggestProgression,
    progressionApplied,
    canSuggestCurrentWeekProgression,
    nextWeekProgressionApplied,
    nextWeekTargetWeightKg,
    nextWeekAppliedWeightKg,
    prevWeightKg,
    suggestedNextWeightKg,
    stepKg,
  };
}

export function syncCatalogToWeeks(
  weeks: Record<number, WeekLogData>,
  catalog: ExerciseDefinition[]
): Record<number, WeekLogData> {
  const nextWeeks: Record<number, WeekLogData> = {};

  for (let w = 1; w <= 7; w++) {
    const wk = weeks[w];
    if (!wk) continue;
    const isDeload = w === 7;
    const nextP1: Record<string, ExerciseLogState> = {};
    const nextP2: Record<string, ExerciseLogState> = {};

    for (const ex of catalog) {
      const targetSetsCount = isDeload
        ? Math.max(2, ex.defaultSets - 1)
        : ex.defaultSets;
      const existing =
        wk.palestra1[ex.id] ?? wk.palestra2[ex.id] ?? undefined;

      let sets = existing?.sets
        ? existing.sets.map((s) =>
            !s.completed && (s.reps < ex.repMin || s.reps > ex.repMax)
              ? { ...s, reps: ex.defaultReps }
              : { ...s }
          )
        : [];
      if (sets.length < targetSetsCount) {
        while (sets.length < targetSetsCount) {
          sets.push({ completed: false, reps: ex.defaultReps });
        }
      } else if (sets.length > targetSetsCount) {
        sets = sets.slice(0, targetSetsCount);
      }

      const defaultWeight = isDeload
        ? Math.round((ex.defaultWeightKg * 0.8) / 2.5) * 2.5
        : ex.defaultWeightKg;

      const entry: ExerciseLogState = {
        exerciseId: ex.id,
        weightKg: existing ? existing.weightKg : defaultWeight,
        sets,
        notes: existing ? existing.notes : ex.defaultNotes ?? '',
        weightCustomized: existing?.weightCustomized ?? false,
        progressionApplied: existing?.progressionApplied ?? false,
        notesCustomized: existing?.notesCustomized ?? false,
      };

      if (ex.session === 'palestra1') {
        nextP1[ex.id] = entry;
      } else {
        nextP2[ex.id] = entry;
      }
    }

    nextWeeks[w] = {
      ...wk,
      palestra1: nextP1,
      palestra2: nextP2,
    };
  }

  return nextWeeks;
}

export interface WeekSummaryStats {
  weekNumber: number;
  isDeload: boolean;
  completedHybridSessions: number;
  totalHybridSessions: number;
  hybridPercent: number;
  gymSetsCompleted: number;
  gymSetsTotal: number;
  totalGymReps: number;
}

export function calculateWeekStats(week: WeekLogData): WeekSummaryStats {
  const isDeload = week.weekNumber === 7;
  const sessionsDone = [
    week.palestra1Completed,
    week.palestra2Completed,
    week.nuotoIntenso.completed,
    week.nuotoTecnico.completed,
  ].filter(Boolean).length;

  const p1Sets = Object.values(week.palestra1);
  const p2Sets = Object.values(week.palestra2);
  const allEx = [...p1Sets, ...p2Sets];

  const gymSetsCompleted = allEx.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
    0
  );
  const gymSetsTotal = allEx.reduce((acc, ex) => acc + ex.sets.length, 0);
  const totalGymReps = allEx.reduce(
    (acc, ex) =>
      acc + ex.sets.reduce((rs, s) => (s.completed ? rs + s.reps : rs), 0),
    0
  );

  return {
    weekNumber: week.weekNumber,
    isDeload,
    completedHybridSessions: sessionsDone,
    totalHybridSessions: 4,
    hybridPercent: Math.round((sessionsDone / 4) * 100),
    gymSetsCompleted,
    gymSetsTotal,
    totalGymReps,
  };
}

export interface CycleProgressSummary {
  cycleId: string;
  cycleName: string;
  currentWeek: number;
  isDeloadWeek: boolean;
  isClosed: boolean;
  closedAt?: string;
  closedAtWeek?: number;
  completedWeeksCount: number;
  totalWeeks: number;
  cyclePercent: number;
  totalHybridSessionsDone: number;
  totalHybridSessionsPossible: number;
  currentWeekStats: WeekSummaryStats;
}

export function calculateCycleProgress(
  cycle: TrainingCycle,
  currentWeek: number
): CycleProgressSummary {
  const isClosed = Boolean(cycle.closedAt);
  const effectiveWeeks = isClosed
    ? Math.max(1, Math.min(7, cycle.closedAtWeek ?? currentWeek))
    : 7;

  let completedWeeksCount = 0;
  let totalHybridSessionsDone = 0;
  const totalWeeks = effectiveWeeks;
  const totalHybridSessionsPossible = totalWeeks * 4;

  for (let w = 1; w <= totalWeeks; w++) {
    const weekData = cycle.weeks[w];
    if (!weekData) continue;
    const stats = calculateWeekStats(weekData);
    totalHybridSessionsDone += stats.completedHybridSessions;
    if (stats.completedHybridSessions >= 3) {
      completedWeeksCount += 1;
    }
  }

  const clampedCurrentWeek = isClosed
    ? Math.min(currentWeek, effectiveWeeks)
    : currentWeek;
  const activeWeekData = cycle.weeks[clampedCurrentWeek] ?? cycle.weeks[1];
  const currentWeekStats = calculateWeekStats(activeWeekData);
  const cyclePercent = Math.round(
    (totalHybridSessionsDone / totalHybridSessionsPossible) * 100
  );

  return {
    cycleId: cycle.id,
    cycleName: cycle.name,
    currentWeek: clampedCurrentWeek,
    isDeloadWeek: clampedCurrentWeek === 7,
    isClosed,
    closedAt: cycle.closedAt,
    closedAtWeek: isClosed ? effectiveWeeks : undefined,
    completedWeeksCount,
    totalWeeks,
    cyclePercent,
    totalHybridSessionsDone,
    totalHybridSessionsPossible,
    currentWeekStats,
  };
}

export interface DailyNutritionSummary {
  kcal: number;
  protein: number;
  carbs: number;
  fats: number;
  kcalTarget: number;
  proteinTarget: number;
  proteinMin: number;
  proteinMax: number;
  carbsTarget: number;
  fatsTarget: number;
  kcalPercent: number;
  proteinPercent: number;
  carbsPercent: number;
  fatsPercent: number;
  proteinStatus: 'low' | 'optimal' | 'high';
  remainingKcal: number;
  remainingProtein: number;
}

export function calculateDailyNutritionSummary(
  log: DailyNutritionLog,
  target: MacroTargets
): DailyNutritionSummary {
  const totals = log.meals.reduce(
    (acc, meal) => ({
      kcal: acc.kcal + meal.kcal,
      protein: acc.protein + meal.protein,
      carbs: acc.carbs + meal.carbs,
      fats: acc.fats + meal.fats,
    }),
    { kcal: 0, protein: 0, carbs: 0, fats: 0 }
  );

  const kcal = Math.round(totals.kcal);
  const protein = Math.round(totals.protein * 10) / 10;
  const carbs = Math.round(totals.carbs * 10) / 10;
  const fats = Math.round(totals.fats * 10) / 10;

  let proteinStatus: 'low' | 'optimal' | 'high' = 'low';
  if (protein >= target.proteinMin && protein <= target.proteinMax) {
    proteinStatus = 'optimal';
  } else if (protein > target.proteinMax) {
    proteinStatus = 'high';
  }

  return {
    kcal,
    protein,
    carbs,
    fats,
    kcalTarget: target.kcal,
    proteinTarget: target.proteinTarget,
    proteinMin: target.proteinMin,
    proteinMax: target.proteinMax,
    carbsTarget: target.carbs,
    fatsTarget: target.fats,
    kcalPercent: target.kcal > 0 ? Math.min(100, Math.round((kcal / target.kcal) * 100)) : 0,
    proteinPercent:
      target.proteinTarget > 0
        ? Math.min(100, Math.round((protein / target.proteinTarget) * 100))
        : 0,
    carbsPercent:
      target.carbs > 0 ? Math.min(100, Math.round((carbs / target.carbs) * 100)) : 0,
    fatsPercent:
      target.fats > 0 ? Math.min(100, Math.round((fats / target.fats) * 100)) : 0,
    proteinStatus,
    remainingKcal: Math.round(target.kcal - kcal),
    remainingProtein: Math.round((target.proteinTarget - protein) * 10) / 10,
  };
}

export interface WeightTrendPoint {
  date: string;
  weightKg: number;
  avgKcal7d: number | null;
}

export interface WeightTrendStats {
  latestWeightKg: number | null;
  deltaTotalKg: number | null;
  averageCaloriesAllLogs: number | null;
  points: WeightTrendPoint[];
}

export function calculateWeightTrendStats(
  weightHistory: BodyWeightEntry[],
  nutritionLogs: Record<string, DailyNutritionLog>
): WeightTrendStats {
  const sorted = [...weightHistory].sort((a, b) => a.date.localeCompare(b.date));

  const allNutritionDays = Object.values(nutritionLogs).filter((d) => d.meals.length > 0);
  const avgAll =
    allNutritionDays.length > 0
      ? Math.round(
          allNutritionDays.reduce(
            (sum, d) => sum + d.meals.reduce((ms, m) => ms + m.kcal, 0),
            0
          ) / allNutritionDays.length
        )
      : null;

  const points: WeightTrendPoint[] = sorted.map((entry) => {
    const entryTime = new Date(entry.date + 'T00:00:00Z').getTime();
    const windowDays = allNutritionDays.filter((d) => {
      const t = new Date(d.date + 'T00:00:00Z').getTime();
      const diffDays = (entryTime - t) / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= 7;
    });
    const avgKcal7d =
      windowDays.length > 0
        ? Math.round(
            windowDays.reduce(
              (sum, d) => sum + d.meals.reduce((ms, m) => ms + m.kcal, 0),
              0
            ) / windowDays.length
          )
        : avgAll;
    return {
      date: entry.date,
      weightKg: entry.weightKg,
      avgKcal7d,
    };
  });

  const latestWeightKg = sorted.length > 0 ? sorted[sorted.length - 1].weightKg : null;
  const deltaTotalKg =
    sorted.length >= 2
      ? Math.round((sorted[sorted.length - 1].weightKg - sorted[0].weightKg) * 10) / 10
      : null;

  return {
    latestWeightKg,
    deltaTotalKg,
    averageCaloriesAllLogs: avgAll,
    points,
  };
}

export interface ExerciseProgressPoint {
  label: string;
  weekNumber: number;
  isDeload: boolean;
  value: number; // weightKg for single exercise, total tonnage kg for ALL_VOLUME
  totalReps: number;
  setsCompleted: number;
}

export interface ExerciseProgressSeries {
  mode: 'ALL_VOLUME' | 'EXERCISE';
  unit: 'kg';
  points: ExerciseProgressPoint[];
  startValue: number | null;
  latestValue: number | null;
  deltaValue: number | null;
}

export function calculateExerciseWeeklySeries(
  cycles: TrainingCycle[],
  selection: string,
  catalog: ExerciseDefinition[],
  currentCycleId?: string,
  currentWeek?: number
): ExerciseProgressSeries {
  const points: ExerciseProgressPoint[] = [];
  const exDef =
    selection === 'ALL_VOLUME'
      ? null
      : catalog.find((e) => e.id === selection) ?? null;

  cycles.forEach((cycle, cIdx) => {
    const cyclePrefix = cycles.length > 1 ? `C${cIdx + 1}·` : '';
    const maxWeek = cycle.closedAt
      ? Math.max(1, Math.min(7, cycle.closedAtWeek ?? 7))
      : 7;
    for (let w = 1; w <= maxWeek; w++) {
      const wk = cycle.weeks[w];
      if (!wk) continue;

      const isCurrentActiveWeek =
        cycle.id === currentCycleId && currentWeek !== undefined && w <= currentWeek;

      if (selection === 'ALL_VOLUME' || !exDef) {
        const allEx = [
          ...Object.values(wk.palestra1),
          ...Object.values(wk.palestra2),
        ];
        let tonnage = 0;
        let totalReps = 0;
        let setsCompleted = 0;
        for (const item of allEx) {
          for (const s of item.sets) {
            if (s.completed) {
              setsCompleted += 1;
              totalReps += s.reps;
              tonnage += item.weightKg * s.reps;
            }
          }
        }
        if (
          setsCompleted > 0 ||
          wk.palestra1Completed ||
          wk.palestra2Completed
        ) {
          points.push({
            label: `${cyclePrefix}${w === 7 ? 'SC' : `S${w}`}`,
            weekNumber: w,
            isDeload: w === 7,
            value: Math.round(tonnage),
            totalReps,
            setsCompleted,
          });
        }
      } else {
        const sessionKey = exDef.session;
        const currLog = wk[sessionKey][exDef.id];
        const prevLog =
          w > 1 ? cycle.weeks[w - 1]?.[sessionKey]?.[exDef.id] : undefined;
        const resolved = resolveWeekExerciseState(w, exDef, currLog, prevLog);
        const completedSets = (currLog?.sets ?? []).filter((s) => s.completed);
        const totalReps = completedSets.reduce((acc, s) => acc + s.reps, 0);
        const hasActivity =
          completedSets.length > 0 ||
          Boolean(currLog?.weightCustomized) ||
          Boolean(currLog?.progressionApplied) ||
          wk[sessionKey === 'palestra1' ? 'palestra1Completed' : 'palestra2Completed'] ||
          isCurrentActiveWeek;

        if (hasActivity) {
          points.push({
            label: `${cyclePrefix}${w === 7 ? 'SC' : `S${w}`}`,
            weekNumber: w,
            isDeload: w === 7,
            value: resolved.weightKg,
            totalReps,
            setsCompleted: completedSets.length,
          });
        }
      }
    }
  });

  const startValue = points.length > 0 ? points[0].value : null;
  const latestValue = points.length > 0 ? points[points.length - 1].value : null;
  const deltaValue =
    startValue !== null && latestValue !== null
      ? Math.round((latestValue - startValue) * 10) / 10
      : null;

  return {
    mode: selection === 'ALL_VOLUME' ? 'ALL_VOLUME' : 'EXERCISE',
    unit: 'kg',
    points,
    startValue,
    latestValue,
    deltaValue,
  };
}

export interface SwimProgressPoint {
  label: string;
  intenseSec: number | null;
  paceLabel?: string;
  distanceM?: number;
  laps?: number;
  date?: string;
}

export interface SwimProgressSeries {
  points: SwimProgressPoint[];
  bestIntenseSec: number | null;
  bestPaceLabel: string | null;
}

export function calculateSwimWeeklySeries(
  cycles: TrainingCycle[]
): SwimProgressSeries {
  const points: SwimProgressPoint[] = [];
  let bestIntenseSec: number | null = null;

  cycles.forEach((cycle, cIdx) => {
    const cyclePrefix = cycles.length > 1 ? `C${cIdx + 1}·` : '';
    const maxWeek = cycle.closedAt
      ? Math.max(1, Math.min(7, cycle.closedAtWeek ?? 7))
      : 7;
    for (let w = 1; w <= maxWeek; w++) {
      const wk = cycle.weeks[w];
      if (!wk) continue;
      const intense = wk.nuotoIntenso.timeSeconds > 0 ? wk.nuotoIntenso.timeSeconds : null;
      if (intense !== null) {
        bestIntenseSec =
          bestIntenseSec === null ? intense : Math.min(bestIntenseSec, intense);
        points.push({
          label: `${cyclePrefix}${w === 7 ? 'SC' : `S${w}`}`,
          intenseSec: intense,
          paceLabel: formatSwimPacePer100m(intense, 1300),
        });
      }
    }
  });

  return {
    points,
    bestIntenseSec,
    bestPaceLabel:
      bestIntenseSec !== null ? formatSwimPacePer100m(bestIntenseSec, 1300) : null,
  };
}

export function calculateSwimHistorySeries(
  swimHistory: SwimHistoryEntry[] | undefined,
  cycles: TrainingCycle[]
): SwimProgressSeries {
  if (!swimHistory || swimHistory.length === 0) {
    return calculateSwimWeeklySeries(cycles);
  }

  const sorted = [...swimHistory]
    .filter((entry) => entry.timeSeconds > 0)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (sorted.length === 0) {
    return calculateSwimWeeklySeries(cycles);
  }

  let bestIntenseSec: number | null = null;
  let bestPaceLabel: string | null = null;

  const points: SwimProgressPoint[] = sorted.map((entry) => {
    const distance = entry.distanceM > 0 ? entry.distanceM : 1300;
    const paceLabel = formatSwimPacePer100m(entry.timeSeconds, distance);
    if (bestIntenseSec === null || entry.timeSeconds < bestIntenseSec) {
      bestIntenseSec = entry.timeSeconds;
      bestPaceLabel = paceLabel;
    }
    const parts = entry.date.split('-');
    const shortLabel = parts.length === 3 ? `${parts[2]}/${parts[1]}` : entry.date;
    return {
      label: shortLabel,
      intenseSec: entry.timeSeconds,
      paceLabel,
      distanceM: distance,
      laps: entry.laps || 52,
      date: entry.date,
    };
  });

  return {
    points,
    bestIntenseSec,
    bestPaceLabel,
  };
}

export interface MonthlyWeightSummary {
  monthKey: string; // YYYY-MM
  label: string;
  avgWeightKg: number;
  minWeightKg: number;
  maxWeightKg: number;
  entriesCount: number;
}

const MONTH_NAMES_IT = [
  'Gen',
  'Feb',
  'Mar',
  'Apr',
  'Mag',
  'Giu',
  'Lug',
  'Ago',
  'Set',
  'Ott',
  'Nov',
  'Dic',
];

export function formatMonthLabel(monthKey: string): string {
  const [yr, mo] = monthKey.split('-');
  const idx = parseInt(mo, 10) - 1;
  const name = MONTH_NAMES_IT[idx] ?? mo;
  return `${name} ${yr}`;
}

export function calculateMonthlyWeightData(
  weightHistory: BodyWeightEntry[],
  nutritionLogs: Record<string, DailyNutritionLog>,
  selectedMonth: string = 'ALL'
): {
  months: MonthlyWeightSummary[];
  filteredStats: WeightTrendStats;
} {
  const byMonth = new Map<string, BodyWeightEntry[]>();
  const sorted = [...weightHistory].sort((a, b) => a.date.localeCompare(b.date));

  for (const entry of sorted) {
    const monthKey = entry.date.slice(0, 7);
    const list = byMonth.get(monthKey) ?? [];
    list.push(entry);
    byMonth.set(monthKey, list);
  }

  const months: MonthlyWeightSummary[] = Array.from(byMonth.entries()).map(
    ([monthKey, entries]) => {
      const sum = entries.reduce((acc, e) => acc + e.weightKg, 0);
      const weights = entries.map((e) => e.weightKg);
      return {
        monthKey,
        label: formatMonthLabel(monthKey),
        avgWeightKg: Math.round((sum / entries.length) * 10) / 10,
        minWeightKg: Math.min(...weights),
        maxWeightKg: Math.max(...weights),
        entriesCount: entries.length,
      };
    }
  );

  const filteredEntries =
    selectedMonth === 'ALL'
      ? sorted
      : sorted.filter((e) => e.date.startsWith(selectedMonth));

  return {
    months,
    filteredStats: calculateWeightTrendStats(filteredEntries, nutritionLogs),
  };
}

function normalizeCatalog(rawCatalog?: ExerciseDefinition[]): ExerciseDefinition[] {
  if (!Array.isArray(rawCatalog) || rawCatalog.length === 0) {
    return EXERCISES_CATALOG;
  }
  return rawCatalog.map((ex) => {
    const base = EXERCISE_MAP[ex.id];
    const parts = (ex.repRange || '8-10').match(/\d+/g);
    const parsedMin = parts && parts[0] ? Number(parts[0]) : 8;
    const parsedMax = parts && parts[1] ? Number(parts[1]) : parsedMin;
    return {
      ...base,
      ...ex,
      unit: ex.unit ?? base?.unit ?? 'REP',
      repMin: ex.repMin ?? base?.repMin ?? parsedMin,
      repMax: ex.repMax ?? base?.repMax ?? parsedMax,
      weightStepKg: ex.weightStepKg ?? base?.weightStepKg ?? (ex.isBarbell ? 2.5 : 1),
      isDropSet: ex.isDropSet ?? base?.isDropSet ?? false,
      defaultNotes: ex.defaultNotes ?? base?.defaultNotes ?? '',
      cue: ex.cue ?? base?.cue ?? ex.defaultNotes ?? 'Controllo tecnico e ROM completo',
      visualKey: ex.visualKey ?? base?.visualKey ?? 'custom',
      primaryMuscles: ex.primaryMuscles?.length ? ex.primaryMuscles : ['quads'],
      synergistMuscles: ex.synergistMuscles ?? [],
      cues:
        ex.cues?.length === 3
          ? ex.cues
          : base?.cues ?? [
              'Controlla l’eccentrica in 2-3 secondi.',
              'Mantieni postura neutra e core attivo.',
              'Spingi o tira in controllo completo.',
            ],
      phase1Label: ex.phase1Label || base?.phase1Label || 'Posizione di Partenza',
      phase2Label: ex.phase2Label || base?.phase2Label || 'Picco di Contrazione / Massimo Stretch',
    };
  });
}

// Migrate v1/v2 backups cleanly into v3
function normalizeBackupData(raw: AppBackupData): AppBackupData {
  const catalog = normalizeCatalog(raw.exerciseCatalog);
  const catalogMap = Object.fromEntries(catalog.map((ex) => [ex.id, ex]));

  const cycles = raw.cycles.map((c) => {
    const nextWeeks: Record<number, WeekLogData> = {};
    for (const [wkStr, wkRaw] of Object.entries(c.weeks)) {
      const wkNum = Number(wkStr);
      const normalizeSession = (sessionMap: Record<string, unknown>) => {
        const out: Record<string, ExerciseLogState> = {};
        for (const [exId, exVal] of Object.entries(sessionMap || {})) {
          const obj = exVal as {
            exerciseId?: string;
            weightKg?: number;
            sets?: { completed: boolean; reps: number }[];
            setsCompleted?: boolean[];
            notes?: string;
            weightCustomized?: boolean;
            progressionApplied?: boolean;
            notesCustomized?: boolean;
          };
          const def = catalogMap[exId] ?? EXERCISE_MAP[exId];
          const defaultReps = def?.defaultReps ?? 8;
          const sets = Array.isArray(obj.sets)
            ? obj.sets
            : Array.isArray(obj.setsCompleted)
            ? obj.setsCompleted.map((done) => ({ completed: done, reps: defaultReps }))
            : [];
          out[exId] = {
            exerciseId: obj.exerciseId || exId,
            weightKg: obj.weightKg ?? def?.defaultWeightKg ?? 0,
            sets,
            notes: obj.notes ?? def?.defaultNotes ?? '',
            weightCustomized: obj.weightCustomized ?? false,
            progressionApplied: obj.progressionApplied ?? false,
            notesCustomized: obj.notesCustomized ?? false,
          };
        }
        return out;
      };

      const wAny = wkRaw as unknown as {
        weekNumber: number;
        palestra1: Record<string, unknown>;
        palestra2: Record<string, unknown>;
        palestra1Completed: boolean;
        palestra2Completed: boolean;
        nuotoIntenso?: { completed?: boolean; timeSeconds?: number; durationMin?: number };
        nuotoTecnico?: { completed?: boolean; timeSeconds?: number; durationMin?: number };
        restDaysChecked?: number;
      };

      nextWeeks[wkNum] = {
        weekNumber: wAny.weekNumber ?? wkNum,
        palestra1: normalizeSession(wAny.palestra1),
        palestra2: normalizeSession(wAny.palestra2),
        palestra1Completed: Boolean(wAny.palestra1Completed),
        palestra2Completed: Boolean(wAny.palestra2Completed),
        nuotoIntenso: {
          completed: Boolean(wAny.nuotoIntenso?.completed),
          timeSeconds:
            wAny.nuotoIntenso?.timeSeconds ??
            (wAny.nuotoIntenso?.durationMin ? wAny.nuotoIntenso.durationMin * 60 : 0),
        },
        nuotoTecnico: {
          completed: Boolean(wAny.nuotoTecnico?.completed),
          timeSeconds:
            wAny.nuotoTecnico?.timeSeconds ??
            (wAny.nuotoTecnico?.durationMin ? wAny.nuotoTecnico.durationMin * 60 : 0),
        },
        restDaysChecked: wAny.restDaysChecked ?? 0,
      };
    }
    return {
      ...c,
      closedAt: c.closedAt,
      closedAtWeek: c.closedAtWeek,
      weeks: nextWeeks,
    };
  });

  const normalizedSwimHistory: SwimHistoryEntry[] = Array.isArray(raw.swimHistory)
    ? raw.swimHistory
        .filter((s) => s && typeof s.date === 'string' && Number(s.timeSeconds) > 0)
        .map((s) => ({
          id: s.id || `swim-${s.date}-${Math.random().toString(36).slice(2, 6)}`,
          date: s.date,
          laps: Number(s.laps) > 0 ? Number(s.laps) : 52,
          distanceM: Number(s.distanceM) > 0 ? Number(s.distanceM) : 1300,
          timeSeconds: Math.round(Number(s.timeSeconds)),
        }))
    : DEFAULT_SWIM_HISTORY.map((s) => ({ ...s }));

  return {
    ...raw,
    version: 5,
    exerciseCatalog: catalog,
    swimTemplates: raw.swimTemplates ?? DEFAULT_SWIM_TEMPLATES,
    swimHistory: normalizedSwimHistory,
    cycles,
  };
}

export function validateAndParseBackup(rawJson: string): {
  ok: true;
  data: AppBackupData;
} | {
  ok: false;
  error: string;
} {
  try {
    const parsed = JSON.parse(rawJson) as Partial<AppBackupData>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray(parsed.cycles) ||
      parsed.cycles.length === 0 ||
      !parsed.nutritionTargets ||
      !Array.isArray(parsed.favoriteMeals) ||
      typeof parsed.nutritionLogs !== 'object' ||
      !Array.isArray(parsed.weightHistory)
    ) {
      return {
        ok: false,
        error: 'Struttura del file JSON non valida o incompleta.',
      };
    }

    return {
      ok: true,
      data: normalizeBackupData(parsed as AppBackupData),
    };
  } catch {
    return {
      ok: false,
      error: 'Impossibile leggere il file JSON: formato non valido.',
    };
  }
}

export function buildCycleBackupFilename(
  _cycleName: string,
  _closedAtWeek: number,
  dateIso: string
): string {
  return `winterarc-backup-${dateIso}.json`;
}

export function closeCycleAndPrepareNextState(params: {
  state: AppBackupData;
  catalog: ExerciseDefinition[];
  todayIso: string;
  startNewCycle: boolean;
  carryOverLoads: boolean;
  newCycleId?: string;
  exportedAt?: string;
}): {
  nextState: AppBackupData;
  closedCycle: TrainingCycle;
  closedAtWeek: number;
  backupFilename: string;
  backupPayload: AppBackupData;
} {
  const {
    state,
    catalog,
    todayIso,
    startNewCycle,
    carryOverLoads,
    newCycleId,
    exportedAt,
  } = params;

  const activeCycle =
    state.cycles.find((c) => c.id === state.currentCycleId) ?? state.cycles[0];
  const closedAtWeek = state.currentWeek;
  const activeWeekData =
    activeCycle.weeks[closedAtWeek] ?? activeCycle.weeks[1];
  const previousWeekData =
    closedAtWeek > 1 ? activeCycle.weeks[closedAtWeek - 1] ?? null : null;

  const effectiveCatalog = carryOverLoads
    ? catalog.map((ex) => {
        const currLog = activeWeekData[ex.session][ex.id];
        const prevLog = previousWeekData?.[ex.session]?.[ex.id];
        const resolved = resolveWeekExerciseState(
          closedAtWeek,
          ex,
          currLog,
          prevLog
        );
        return {
          ...ex,
          defaultWeightKg: resolved.weightKg,
          defaultNotes: resolved.notes,
        };
      })
    : catalog;

  const closedCycle: TrainingCycle = {
    ...activeCycle,
    closedAt: todayIso,
    closedAtWeek,
  };

  const updatedCycles = state.cycles.map((c) =>
    c.id === activeCycle.id ? closedCycle : c
  );

  let nextState: AppBackupData;
  if (!startNewCycle) {
    nextState = {
      ...state,
      cycles: updatedCycles,
    };
  } else {
    const nextNum = updatedCycles.length + 1;
    const newCycle = createCycle(
      newCycleId ?? `ciclo-${Date.now()}`,
      `Ciclo ${nextNum} · Blocco 6+1`,
      todayIso,
      false,
      effectiveCatalog
    );

    nextState = {
      ...state,
      cycles: [...updatedCycles, newCycle],
      currentCycleId: newCycle.id,
      currentWeek: 1,
    };
  }

  const backupFilename = buildCycleBackupFilename(
    activeCycle.name,
    closedAtWeek,
    todayIso
  );
  const backupPayload: AppBackupData = {
    ...nextState,
    exportedAt: exportedAt ?? new Date().toISOString(),
  };

  return {
    nextState,
    closedCycle,
    closedAtWeek,
    backupFilename,
    backupPayload,
  };
}


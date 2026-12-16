import assert from 'node:assert/strict';
import test from 'node:test';
import { createDefaultAppState } from '../data/initialState.ts';
import { DEFAULT_SWIM_HISTORY, EXERCISES_CATALOG } from '../data/exercises.ts';
import {
  buildCycleBackupFilename,
  calculateCycleProgress,
  calculateDailyNutritionSummary,
  calculateExerciseWeeklySeries,
  calculateMonthlyWeightData,
  calculateSwimHistorySeries,
  calculateSwimTimeDelta,
  calculateSwimWeeklySeries,
  calculateWeightTrendStats,
  closeCycleAndPrepareNextState,
  didReachTopTarget,
  formatItalianDate,
  formatSwimPacePer100m,
  formatSwimTime,
  formatSwimTimeApostrophe,
  resolveWeekExerciseState,
  syncCatalogToWeeks,
  validateAndParseBackup,
} from './calculations.ts';

test('formatSwimTime, formatSwimTimeApostrophe, formatSwimPacePer100m, and formatItalianDate work accurately for 25m pool 52 laps', () => {
  assert.equal(formatSwimTime(2037), '33:57');
  assert.equal(formatSwimTimeApostrophe(2037), "33'57\"");
  assert.equal(formatSwimPacePer100m(2037, 1300), "02'36\"/100m");
  assert.equal(formatSwimTimeApostrophe(2057), "34'17\"");
  assert.equal(formatSwimPacePer100m(2057, 1300), "02'38\"/100m");
  assert.equal(formatSwimTimeApostrophe(2055), "34'15\"");
  assert.equal(formatSwimPacePer100m(2055, 1300), "02'38\"/100m");
  assert.equal(formatItalianDate('2026-12-01'), '1 Dicembre 2026');
  assert.equal(formatItalianDate('2026-11-24'), '24 Novembre 2026');
  assert.equal(formatItalianDate('2026-11-17'), '17 Novembre 2026');

  const delta = calculateSwimTimeDelta(2037, 2057);
  assert.ok(delta);
  assert.equal(delta.improved, true);
  assert.equal(delta.label, '-00:20 vs prec.');
});

test('EXERCISES_CATALOG has all 24 migrated exercises with 5-8 repRange on fundamentals and intact isolations', () => {
  assert.equal(EXERCISES_CATALOG.length, 24);
  const fundamentals = new Set(['w1_1', 'w1_2', 'w1_3', 'w1_4', 'w1_5', 'w1_6', 'w2_1', 'w2_2', 'w2_3', 'w2_5']);
  for (const ex of EXERCISES_CATALOG) {
    assert.ok(ex.cue.trim().length > 5, `Missing cue on ${ex.id}`);
    assert.equal(ex.cues.length, 3, `Expected 3 guide points on ${ex.id}`);
    assert.equal(ex.defaultSets, 2);
    if (fundamentals.has(ex.id)) {
      assert.equal(ex.repMin, 5, `Expected repMin 5 on ${ex.id}`);
      assert.equal(ex.repMax, 8, `Expected repMax 8 on ${ex.id}`);
      assert.equal(ex.repRange, ex.id === 'w1_4' ? '5-8/lato' : '5-8');
    }
  }
  const rdl = EXERCISES_CATALOG.find((e) => e.id === 'w1_1')!;
  assert.equal(rdl.name, 'Barbell RDL (Stacco Rumeno)');
  assert.equal(rdl.cue, "Scapole depresse/addotte, cerniera d'anca pura");
  const farmers = EXERCISES_CATALOG.find((e) => e.id === 'w2_12')!;
  assert.equal(farmers.repRange, '40-60s');
  assert.equal(farmers.unit, 'SEC');
});

test('didReachTopTarget and resolveWeekExerciseState handle W and W+1 smart progression + forgot fallback', () => {
  const chestDef = EXERCISES_CATALOG.find((e) => e.id === 'w1_2')!;
  const squatDef = EXERCISES_CATALOG.find((e) => e.id === 'w2_1')!;

  const currChestTop = {
    exerciseId: 'w1_2',
    weightKg: 65,
    sets: [
      { completed: true, reps: 8 },
      { completed: true, reps: 8 },
    ],
    notes: '',
  };
  assert.equal(didReachTopTarget(currChestTop, chestDef.repMax), true);

  // In week W=1 before applying progression for S2
  const w1BeforeClick = resolveWeekExerciseState(
    1,
    chestDef,
    currChestTop,
    undefined,
    { exerciseId: 'w1_2', weightKg: 65, sets: [], notes: '', progressionApplied: false }
  );
  assert.equal(w1BeforeClick.canSuggestCurrentWeekProgression, true);
  assert.equal(w1BeforeClick.nextWeekTargetWeightKg, 67.5);
  assert.equal(w1BeforeClick.nextWeekProgressionApplied, false);

  // In week W=1 after clicking "Aumenta S2"
  const w1AfterClick = resolveWeekExerciseState(
    1,
    chestDef,
    currChestTop,
    undefined,
    { exerciseId: 'w1_2', weightKg: 67.5, sets: [], notes: '', progressionApplied: true }
  );
  assert.equal(w1AfterClick.canSuggestCurrentWeekProgression, false);
  assert.equal(w1AfterClick.nextWeekProgressionApplied, true);
  assert.equal(w1AfterClick.nextWeekAppliedWeightKg, 67.5);

  // In week W=2 when already applied in S1 -> no button, shows applied banner
  const w2AlreadyApplied = resolveWeekExerciseState(
    2,
    chestDef,
    { exerciseId: 'w1_2', weightKg: 67.5, sets: [], notes: '', weightCustomized: true, progressionApplied: true },
    currChestTop
  );
  assert.equal(w2AlreadyApplied.canSuggestProgression, false);
  assert.equal(w2AlreadyApplied.progressionApplied, true);

  // In week W=2 when user FORGOT to click in S1 -> recovery button shown
  const w2Forgot = resolveWeekExerciseState(
    2,
    chestDef,
    {
      exerciseId: 'w1_2',
      weightKg: 60,
      sets: [
        { completed: false, reps: 7 },
        { completed: false, reps: 7 },
      ],
      notes: '',
    },
    currChestTop
  );
  assert.equal(w2Forgot.weightKg, 65);
  assert.equal(w2Forgot.canSuggestProgression, true);
  assert.equal(w2Forgot.suggestedNextWeightKg, 67.5);

  const prevSquatPartial = {
    exerciseId: 'w2_1',
    weightKg: 80,
    sets: [
      { completed: true, reps: 8 },
      { completed: true, reps: 6 },
    ],
    notes: '',
  };
  assert.equal(didReachTopTarget(prevSquatPartial, squatDef.repMax), false);

  const resolvedSquat = resolveWeekExerciseState(
    2,
    squatDef,
    {
      exerciseId: 'w2_1',
      weightKg: 75,
      sets: [],
      notes: '',
    },
    prevSquatPartial
  );
  assert.equal(resolvedSquat.weightKg, 80);
  assert.equal(resolvedSquat.canSuggestProgression, false);
});

test('syncCatalogToWeeks preserves existing completed sets when editing schedule', () => {
  const state = createDefaultAppState('2026-12-06');
  const originalWeeks = state.cycles[0].weeks;
  const updatedCatalog = EXERCISES_CATALOG.map((ex) =>
    ex.id === 'w1_1' ? { ...ex, defaultSets: 3, name: 'Barbell RDL Pause' } : ex
  );
  const synced = syncCatalogToWeeks(originalWeeks, updatedCatalog);
  assert.equal(synced[3].palestra1['w1_1'].sets.length, 3);
  assert.equal(synced[3].palestra1['w1_1'].sets[0].completed, true);
  assert.equal(synced[3].palestra1['w1_1'].weightKg, 70);
});

test('default seeded state contains Ciclo 1 closed at S3, active Ciclo 2 at S1, and 3 swim sessions', () => {
  const state = createDefaultAppState('2026-12-06');
  assert.equal(state.cycles.length, 2);
  assert.equal(state.currentCycleId, 'ciclo-2');
  assert.equal(state.currentWeek, 1);

  const c1Progress = calculateCycleProgress(state.cycles[0], 3);
  assert.equal(c1Progress.isClosed, true);
  assert.equal(c1Progress.closedAtWeek, 3);
  assert.equal(c1Progress.totalWeeks, 3);
  assert.equal(c1Progress.cyclePercent, 100);

  assert.equal(state.swimHistory?.length, 3);
  const swimSeries = calculateSwimHistorySeries(state.swimHistory, state.cycles);
  assert.equal(swimSeries.points.length, 3);
  assert.equal(swimSeries.points[0].label, '17/11');
  assert.equal(swimSeries.points[1].label, '24/11');
  assert.equal(swimSeries.points[2].label, '01/12');
  assert.equal(swimSeries.bestIntenseSec, 2037);
  assert.equal(swimSeries.bestPaceLabel, "02'36\"/100m");
});

test('calculateDailyNutritionSummary computes macros and protein target status', () => {
  const state = createDefaultAppState('2026-12-06');
  const todayKey = Object.keys(state.nutritionLogs)[0];
  const summary = calculateDailyNutritionSummary(
    state.nutritionLogs[todayKey],
    state.nutritionTargets.onDay
  );
  assert.equal(summary.kcal, 1110);
  assert.equal(summary.protein, 80);
  assert.equal(summary.proteinStatus, 'low');
});

test('calculateWeightTrendStats computes delta and 7-day average kcal', () => {
  const state = createDefaultAppState('2026-12-06');
  const stats = calculateWeightTrendStats(state.weightHistory, state.nutritionLogs);
  assert.equal(stats.latestWeightKg, 88.0);
  assert.equal(stats.deltaTotalKg, -1.2);
  assert.equal(stats.points.length, 4);
});

test('validateAndParseBackup accepts valid exported state, preserves swimHistory, and rejects invalid JSON', () => {
  const state = createDefaultAppState('2026-12-06');
  const valid = validateAndParseBackup(JSON.stringify(state));
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.swimHistory?.length, 3);
    assert.equal(valid.data.exerciseCatalog?.length, 24);
  }
  const invalid = validateAndParseBackup('{"bad": true}');
  assert.equal(invalid.ok, false);
});

test('calculateExerciseWeeklySeries, calculateSwimWeeklySeries, and calculateMonthlyWeightData compute historical stats', () => {
  const state = createDefaultAppState('2026-12-06');
  const volSeries = calculateExerciseWeeklySeries(
    state.cycles,
    'ALL_VOLUME',
    EXERCISES_CATALOG,
    state.currentCycleId,
    state.currentWeek
  );
  assert.equal(volSeries.mode, 'ALL_VOLUME');
  assert.ok(volSeries.points.length >= 3);
  assert.ok(volSeries.points[0].value > 0);

  const rdlSeries = calculateExerciseWeeklySeries(
    state.cycles,
    'w1_1',
    EXERCISES_CATALOG,
    state.currentCycleId,
    state.currentWeek
  );
  assert.equal(rdlSeries.mode, 'EXERCISE');
  assert.equal(rdlSeries.startValue, 65);
  assert.equal(rdlSeries.latestValue, 72.5);

  const swimWeekly = calculateSwimWeeklySeries(state.cycles);
  assert.equal(swimWeekly.points.length, 3);
  assert.equal(swimWeekly.bestIntenseSec, 2037);

  const monthly = calculateMonthlyWeightData(
    state.weightHistory,
    state.nutritionLogs,
    'ALL'
  );
  assert.ok(monthly.months.length >= 1);
  assert.equal(monthly.filteredStats.latestWeightKg, 88.0);
});

test('DEFAULT_SWIM_HISTORY matches exact dates and 52-lap 1300m specs', () => {
  assert.equal(DEFAULT_SWIM_HISTORY.length, 3);
  for (const s of DEFAULT_SWIM_HISTORY) {
    assert.equal(s.laps, 52);
    assert.equal(s.distanceM, 1300);
  }
});

test('closeCycleAndPrepareNextState builds automatic backup filename and valid backup payload on cycle close without deload', () => {
  const state = createDefaultAppState('2026-12-06');
  assert.equal(buildCycleBackupFilename('Ciclo 2 · Blocco 6+1', 3, '2026-12-16'), 'winterarc-backup-2026-12-16.json');

  const withNew = closeCycleAndPrepareNextState({
    state,
    catalog: EXERCISES_CATALOG,
    todayIso: '2026-12-16',
    startNewCycle: true,
    carryOverLoads: true,
    newCycleId: 'ciclo-3-test',
    exportedAt: '2026-12-16T10:00:00.000Z',
  });

  assert.equal(withNew.closedCycle.closedAt, '2026-12-16');
  assert.equal(withNew.closedCycle.closedAtWeek, 1);
  assert.equal(withNew.nextState.cycles.length, 3);
  assert.equal(withNew.nextState.currentCycleId, 'ciclo-3-test');
  assert.equal(withNew.nextState.currentWeek, 1);
  assert.equal(withNew.backupFilename, 'winterarc-backup-2026-12-16.json');

  const closedProgress = calculateCycleProgress(withNew.closedCycle, 1);
  assert.equal(closedProgress.totalWeeks, 1);
  assert.equal(closedProgress.isDeloadWeek, false);

  const reparsed = validateAndParseBackup(JSON.stringify(withNew.backupPayload));
  assert.equal(reparsed.ok, true);
  if (reparsed.ok) {
    assert.equal(reparsed.data.cycles[1].closedAt, '2026-12-16');
    assert.equal(reparsed.data.cycles.length, 3);
  }

  const soloClose = closeCycleAndPrepareNextState({
    state,
    catalog: EXERCISES_CATALOG,
    todayIso: '2026-12-16',
    startNewCycle: false,
    carryOverLoads: false,
  });
  assert.equal(soloClose.nextState.cycles.length, 2);
  assert.equal(soloClose.nextState.cycles[1].closedAt, '2026-12-16');
  assert.equal(soloClose.nextState.currentCycleId, 'ciclo-2');
});


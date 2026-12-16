import {
  DEFAULT_SWIM_HISTORY,
  DEFAULT_SWIM_TEMPLATES,
  EXERCISES_CATALOG,
} from '../data/exercises';
import {
  AppBackupData,
  DailyNutritionLog,
  ExerciseDefinition,
  ExerciseLogState,
  FavoriteMeal,
  TrainingCycle,
  WeekLogData,
} from '../types/tracker';

export function buildWeekData(
  weekNumber: number,
  prefillCompleted = false,
  catalog: ExerciseDefinition[] = EXERCISES_CATALOG
): WeekLogData {
  const isDeload = weekNumber === 7;
  const p1: Record<string, ExerciseLogState> = {};
  const p2: Record<string, ExerciseLogState> = {};

  for (const ex of catalog) {
    const setsCount = isDeload ? Math.max(2, ex.defaultSets - 1) : ex.defaultSets;
    const weight = isDeload
      ? Math.round((ex.defaultWeightKg * 0.8) / 2.5) * 2.5
      : ex.defaultWeightKg;

    const entry: ExerciseLogState = {
      exerciseId: ex.id,
      weightKg: weight,
      sets: Array.from({ length: setsCount }, () => ({
        completed: prefillCompleted,
        reps: ex.defaultReps,
      })),
      notes: ex.defaultNotes ?? '',
      weightCustomized: false,
      progressionApplied: false,
      notesCustomized: false,
    };

    if (ex.session === 'palestra1') {
      p1[ex.id] = entry;
    } else {
      p2[ex.id] = entry;
    }
  }

  return {
    weekNumber,
    palestra1: p1,
    palestra2: p2,
    palestra1Completed: prefillCompleted,
    palestra2Completed: prefillCompleted,
    nuotoIntenso: {
      completed: prefillCompleted,
      timeSeconds: prefillCompleted ? 2037 : 0,
    },
    nuotoTecnico: {
      completed: prefillCompleted,
      timeSeconds: 0,
    },
    restDaysChecked: prefillCompleted ? 2 : 0,
  };
}

export function createCycle(
  id: string,
  name: string,
  startDate: string,
  completeFirstWeek = false,
  catalog: ExerciseDefinition[] = EXERCISES_CATALOG
): TrainingCycle {
  const weeks: Record<number, WeekLogData> = {};
  for (let w = 1; w <= 7; w++) {
    weeks[w] = buildWeekData(w, completeFirstWeek && w === 1, catalog);
  }
  return {
    id,
    name,
    startDate,
    weeks,
  };
}

export const DEFAULT_FAVORITE_MEALS: FavoriteMeal[] = [
  {
    id: 'fav-colazione',
    label: 'Colazione Yogurt Greco + PB/Granola',
    kcal: 430,
    protein: 32,
    carbs: 44,
    fats: 13,
  },
  {
    id: 'fav-whey',
    label: 'Shake Whey 30g',
    kcal: 125,
    protein: 25,
    carbs: 3,
    fats: 1.5,
  },
  {
    id: 'fav-pranzo',
    label: 'Pranzo Pasta Integrale + Fiocchi/Tonno o Albumi',
    kcal: 680,
    protein: 48,
    carbs: 92,
    fats: 11,
  },
  {
    id: 'fav-spuntino',
    label: 'Spuntino Toast Tacchino + Philadelphia Protein',
    kcal: 315,
    protein: 31,
    carbs: 32,
    fats: 6,
  },
  {
    id: 'fav-cena',
    label: 'Cena 300g Carne/Pesce + Contorno',
    kcal: 560,
    protein: 64,
    carbs: 22,
    fats: 22,
  },
  {
    id: 'fav-postwo',
    label: 'Post-WO 3 Datteri + Creatina',
    kcal: 140,
    protein: 1,
    carbs: 35,
    fats: 0,
  },
];

function shiftDate(baseIso: string, deltaDays: number): string {
  const d = new Date(baseIso + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}

export function createEmptyDailyNutritionLog(
  date: string,
  dayType: 'ON' | 'OFF' = 'ON'
): DailyNutritionLog {
  return {
    date,
    dayType,
    meals: [],
  };
}

type BackupWeekSeed = Record<string, { kg: number; s1: number | null; s2: number | null; done: boolean }>;

function applyBackupWeekLogs(week: WeekLogData, seed: BackupWeekSeed) {
  for (const [exId, entry] of Object.entries(seed)) {
    const targetSession = exId.startsWith('w1_') ? 'palestra1' : 'palestra2';
    const existing = week[targetSession][exId];
    if (!existing) continue;
    week[targetSession][exId] = {
      ...existing,
      weightKg: entry.kg,
      weightCustomized: true,
      sets: [
        { completed: entry.done && entry.s1 !== null, reps: entry.s1 ?? existing.sets[0]?.reps ?? 8 },
        { completed: entry.done && entry.s2 !== null, reps: entry.s2 ?? existing.sets[1]?.reps ?? 8 },
      ],
    };
  }
}

export function createDefaultAppState(todayIso: string): AppBackupData {
  // Cycle 1: Archived/closed early at S3 on 2026-12-06 from backup JSON
  const cycle1 = createCycle(
    'ciclo-1',
    'Ciclo 1 · Blocco S1–S3',
    '2026-11-24',
    false,
    EXERCISES_CATALOG
  );
  cycle1.closedAt = '2026-12-06';
  cycle1.closedAtWeek = 3;

  applyBackupWeekLogs(cycle1.weeks[1], {
    w1_1: { kg: 65, s1: 8, s2: 8, done: true },
    w1_2: { kg: 60, s1: 10, s2: 9, done: true },
    w1_3: { kg: 55, s1: 11, s2: 10, done: true },
    w1_4: { kg: 40, s1: 11, s2: 11, done: true },
    w1_5: { kg: 16, s1: 10, s2: 10, done: true },
    w1_6: { kg: 35, s1: 10, s2: 8, done: true },
    w1_7: { kg: 12, s1: 10, s2: 8, done: true },
    w1_8: { kg: 10, s1: 8, s2: 8, done: true },
    w1_9: { kg: 140, s1: 13, s2: 10, done: true },
    w1_10: { kg: 3, s1: 10, s2: 10, done: true },
    w1_11: { kg: 17.5, s1: 10, s2: 10, done: true },
    w1_12: { kg: 35, s1: 10, s2: 10, done: true },
    w2_1: { kg: 60, s1: 8, s2: 7, done: true },
    w2_2: { kg: 60, s1: 8, s2: 8, done: true },
    w2_3: { kg: 24, s1: 9, s2: 8, done: true },
    w2_4: { kg: 40, s1: 12, s2: 11, done: true },
    w2_5: { kg: 40, s1: 9, s2: 9, done: true },
    w2_6: { kg: 35, s1: 12, s2: 11, done: true },
    w2_7: { kg: 12, s1: 11, s2: 9, done: true },
    w2_8: { kg: 10, s1: 10, s2: 10, done: true },
    w2_9: { kg: 8, s1: 12, s2: 12, done: true },
    w2_10: { kg: 35, s1: 8, s2: 7, done: true },
    w2_11: { kg: 0, s1: 8, s2: 8, done: true },
    w2_12: { kg: 20, s1: 45, s2: 45, done: true },
  });
  cycle1.weeks[1].palestra1Completed = true;
  cycle1.weeks[1].palestra2Completed = true;
  cycle1.weeks[1].nuotoIntenso = { completed: true, timeSeconds: 2055 }; // 34'15"
  cycle1.weeks[1].nuotoTecnico = { completed: true, timeSeconds: 0 };
  cycle1.weeks[1].restDaysChecked = 2;

  applyBackupWeekLogs(cycle1.weeks[2], {
    w1_1: { kg: 65, s1: 11, s2: 10, done: true },
    w1_2: { kg: 60, s1: 12, s2: 8, done: true },
    w1_3: { kg: 55, s1: 12, s2: 12, done: true },
    w1_4: { kg: 40, s1: 12, s2: 12, done: true },
    w1_5: { kg: 18, s1: 12, s2: 12, done: true },
    w1_6: { kg: 35, s1: 10, s2: 10, done: true },
    w1_7: { kg: 12, s1: 12, s2: 10, done: true },
    w1_8: { kg: 10, s1: 12, s2: 12, done: true },
    w1_9: { kg: 140, s1: 13, s2: 13, done: true },
    w1_10: { kg: 3, s1: 12, s2: 12, done: true },
    w1_11: { kg: 17.5, s1: 12, s2: 12, done: true },
    w1_12: { kg: 35, s1: 10, s2: 10, done: true },
    w2_1: { kg: 60, s1: 8, s2: 6, done: true },
    w2_2: { kg: 65, s1: 12, s2: 10, done: true },
    w2_3: { kg: 26, s1: 8, s2: 8, done: true },
    w2_4: { kg: 40, s1: 15, s2: 13, done: true },
    w2_5: { kg: 45, s1: 8, s2: 8, done: true },
    w2_6: { kg: 35, s1: 15, s2: 15, done: true },
    w2_7: { kg: 12, s1: 12, s2: 9, done: true },
    w2_8: { kg: 10, s1: 15, s2: 12, done: true },
    w2_9: { kg: 10, s1: 12, s2: 10, done: true },
    w2_10: { kg: 35, s1: 11, s2: null, done: false },
    w2_11: { kg: 0, s1: 9, s2: 8, done: true },
    w2_12: { kg: 20, s1: 65, s2: 60, done: true },
  });
  cycle1.weeks[2].palestra1Completed = true;
  cycle1.weeks[2].palestra2Completed = true;
  cycle1.weeks[2].nuotoIntenso = { completed: true, timeSeconds: 2057 }; // 34'17"
  cycle1.weeks[2].nuotoTecnico = { completed: true, timeSeconds: 0 };
  cycle1.weeks[2].restDaysChecked = 2;

  applyBackupWeekLogs(cycle1.weeks[3], {
    w1_1: { kg: 70, s1: 8, s2: 8, done: true },
    w1_2: { kg: 65, s1: 8, s2: 8, done: true },
    w1_3: { kg: 60, s1: 8, s2: 8, done: true },
    w1_4: { kg: 50, s1: 8, s2: 8, done: true },
    w1_5: { kg: 18, s1: 8, s2: 8, done: true },
    w1_6: { kg: 40, s1: 8, s2: 8, done: true },
    w1_7: { kg: 12, s1: 10, s2: 9, done: true },
    w1_8: { kg: 10, s1: 15, s2: 12, done: true },
    w1_9: { kg: 140, s1: 15, s2: 11, done: true },
    w1_10: { kg: 3, s1: 12, s2: null, done: true },
    w1_11: { kg: 17.5, s1: 11, s2: 9, done: true },
    w1_12: { kg: 35, s1: 12, s2: 10, done: true },
    w2_1: { kg: 60, s1: 8, s2: 6, done: true },
    w2_2: { kg: 70, s1: 8, s2: 8, done: true },
    w2_3: { kg: 28, s1: 6, s2: 6, done: true },
    w2_4: { kg: 40, s1: 15, s2: 11, done: true },
    w2_5: { kg: 50, s1: 8, s2: 8, done: true },
    w2_6: { kg: 40, s1: 13, s2: 12, done: true },
    w2_7: { kg: 12, s1: 12, s2: 10, done: true },
    w2_8: { kg: 10, s1: 13, s2: 10, done: true },
    w2_9: { kg: 8, s1: 15, s2: 12, done: true },
    w2_10: { kg: 35, s1: 10, s2: 8, done: true },
    w2_11: { kg: 0, s1: 12, s2: 9, done: true },
    w2_12: { kg: 22, s1: 59, s2: 59, done: true },
  });
  cycle1.weeks[3].palestra1Completed = true;
  cycle1.weeks[3].palestra2Completed = true;
  cycle1.weeks[3].nuotoIntenso = { completed: true, timeSeconds: 2037 }; // 33'57"
  cycle1.weeks[3].nuotoTecnico = { completed: true, timeSeconds: 0 };
  cycle1.weeks[3].restDaysChecked = 2;

  // Cycle 2: Active cycle started 2026-12-06 with updated starting loads
  const cycle2 = createCycle(
    'ciclo-2',
    'Ciclo 2 · Ricomposizione Ibrida',
    '2026-12-06',
    false,
    EXERCISES_CATALOG
  );

  const d0 = todayIso;
  const dMinus2 = shiftDate(todayIso, -2);
  const dMinus7 = shiftDate(todayIso, -7);
  const dMinus14 = shiftDate(todayIso, -14);
  const dMinus21 = shiftDate(todayIso, -21);

  return {
    version: 5,
    profile: {
      heightCm: 190,
      startWeightKg: 89.2,
      targetWeightMinKg: 80,
      targetWeightMaxKg: 83,
    },
    currentCycleId: 'ciclo-2',
    currentWeek: 1,
    cycles: [cycle1, cycle2],
    exerciseCatalog: EXERCISES_CATALOG,
    swimTemplates: DEFAULT_SWIM_TEMPLATES,
    swimHistory: DEFAULT_SWIM_HISTORY.map((s) => ({ ...s })),
    nutritionTargets: {
      onDay: {
        kcal: 2680,
        proteinMin: 170,
        proteinMax: 195,
        proteinTarget: 185,
        carbs: 330,
        fats: 65,
      },
      offDay: {
        kcal: 2380,
        proteinMin: 170,
        proteinMax: 195,
        proteinTarget: 185,
        carbs: 255,
        fats: 65,
      },
    },
    favoriteMeals: DEFAULT_FAVORITE_MEALS,
    nutritionLogs: {
      [d0]: {
        date: d0,
        dayType: 'ON',
        meals: [
          {
            id: 'seed-m1',
            name: 'Colazione Yogurt Greco + PB/Granola',
            kcal: 430,
            protein: 32,
            carbs: 44,
            fats: 13,
            timestamp: '08:15',
          },
          {
            id: 'seed-m2',
            name: 'Pranzo Pasta Integrale + Fiocchi/Tonno o Albumi',
            kcal: 680,
            protein: 48,
            carbs: 92,
            fats: 11,
            timestamp: '13:10',
          },
        ],
      },
      [dMinus2]: {
        date: dMinus2,
        dayType: 'OFF',
        meals: [
          {
            id: 'seed-prev1',
            name: 'Giornata OFF Completa',
            kcal: 2360,
            protein: 182,
            carbs: 248,
            fats: 66,
            timestamp: '21:00',
          },
        ],
      },
      [dMinus7]: {
        date: dMinus7,
        dayType: 'ON',
        meals: [
          {
            id: 'seed-prev2',
            name: 'Media Giornaliera Settimana',
            kcal: 2540,
            protein: 186,
            carbs: 295,
            fats: 64,
            timestamp: '21:00',
          },
        ],
      },
      [dMinus14]: {
        date: dMinus14,
        dayType: 'ON',
        meals: [
          {
            id: 'seed-prev3',
            name: 'Media Giornaliera Settimana',
            kcal: 2610,
            protein: 180,
            carbs: 310,
            fats: 68,
            timestamp: '21:00',
          },
        ],
      },
      [dMinus21]: {
        date: dMinus21,
        dayType: 'ON',
        meals: [
          {
            id: 'seed-prev4',
            name: 'Media Giornaliera Settimana',
            kcal: 2690,
            protein: 178,
            carbs: 325,
            fats: 70,
            timestamp: '21:00',
          },
        ],
      },
    },
    weightHistory: [
      { id: 'w-1', date: dMinus21, weightKg: 89.2, note: 'Inizio blocco ricomposizione' },
      { id: 'w-2', date: dMinus14, weightKg: 88.8, note: 'Adattamento idrico stabilizzato' },
      { id: 'w-3', date: dMinus7, weightKg: 88.4, note: 'Forza in salita su squat e trazioni' },
      { id: 'w-4', date: d0, weightKg: 88.0, note: 'Peso mattutino a digiuno' },
    ],
  };
}

export type SessionCategory =
  | 'palestra1'
  | 'palestra2'
  | 'nuotoIntenso'
  | 'nuotoTecnico'
  | 'riposo';

export type MuscleGroupId =
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'chest'
  | 'upperChest'
  | 'lats'
  | 'upperBack'
  | 'lowerBack'
  | 'frontDelts'
  | 'sideDelts'
  | 'rearDelts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'core';

export type ExerciseVisualKey =
  | 'high_bar_squat'
  | 'romanian_deadlift'
  | 'weighted_dips'
  | 'weighted_chinups'
  | 'bulgarian_split_squat'
  | 'lat_machine'
  | 'chest_supported_row'
  | 'pulley_basso'
  | 'military_press'
  | 'incline_db_press'
  | 'skull_crushers'
  | 'curl_esorcista'
  | 'leg_curl'
  | 'leg_extension'
  | 'farmers_carries'
  | 'cable_crunch'
  | 'custom';

export interface ExerciseDefinition {
  id: string;
  name: string;
  session: 'palestra1' | 'palestra2';
  defaultSets: number;
  defaultReps: number;
  repMin: number;
  repMax: number;
  repRange: string;
  unit?: 'REP' | 'SEC';
  defaultWeightKg: number;
  weightStepKg: number;
  restSeconds: number;
  isBarbell: boolean;
  isDropSet?: boolean;
  defaultNotes?: string;
  cue: string;
  visualKey: ExerciseVisualKey;
  primaryMuscles: MuscleGroupId[];
  synergistMuscles: MuscleGroupId[];
  primaryLabel: string;
  synergistLabel: string;
  cues: [string, string, string];
  phase1Label: string;
  phase2Label: string;
}

export interface SetLogEntry {
  completed: boolean;
  reps: number;
}

export interface ExerciseLogState {
  exerciseId: string;
  weightKg: number;
  sets: SetLogEntry[];
  notes: string;
  weightCustomized?: boolean;
  progressionApplied?: boolean;
  notesCustomized?: boolean;
}

export interface SwimSessionLog {
  completed: boolean;
  timeSeconds: number; // e.g. 2037 = 33'57"
}

export interface SwimHistoryEntry {
  id: string;
  date: string; // YYYY-MM-DD
  laps: number; // fixed 52 useful laps in 25m pool
  distanceM: number; // fixed 1300m
  timeSeconds: number;
}

export interface SwimTemplateConfig {
  nuotoIntensoTitle: string;
  nuotoIntensoSubtitle: string;
  nuotoTecnicoTitle: string;
  nuotoTecnicoSubtitle: string;
}

export interface WeekLogData {
  weekNumber: number; // 1..6 = Carico, 7 = Scarico
  palestra1: Record<string, ExerciseLogState>;
  palestra2: Record<string, ExerciseLogState>;
  palestra1Completed: boolean;
  palestra2Completed: boolean;
  nuotoIntenso: SwimSessionLog;
  nuotoTecnico: SwimSessionLog;
  restDaysChecked: number; // 0..2
}

export interface TrainingCycle {
  id: string;
  name: string;
  startDate: string;
  closedAt?: string;
  closedAtWeek?: number;
  weeks: Record<number, WeekLogData>;
}

export interface MacroTargets {
  kcal: number;
  proteinMin: number;
  proteinMax: number;
  proteinTarget: number;
  carbs: number;
  fats: number;
}

export interface NutritionTargetsConfig {
  onDay: MacroTargets;
  offDay: MacroTargets;
}

export interface MealEntry {
  id: string;
  name: string;
  kcal: number;
  protein: number;
  carbs: number;
  fats: number;
  timestamp: string;
}

export interface FavoriteMeal {
  id: string;
  label: string;
  kcal: number;
  protein: number;
  carbs: number;
  fats: number;
}

export interface DailyNutritionLog {
  date: string; // YYYY-MM-DD
  dayType: 'ON' | 'OFF';
  meals: MealEntry[];
}

export interface BodyWeightEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  note?: string;
}

export interface AppBackupData {
  version: number;
  exportedAt?: string;
  profile: {
    heightCm: number;
    startWeightKg: number;
    targetWeightMinKg: number;
    targetWeightMaxKg: number;
  };
  currentCycleId: string;
  currentWeek: number;
  cycles: TrainingCycle[];
  exerciseCatalog?: ExerciseDefinition[];
  swimTemplates?: SwimTemplateConfig;
  swimHistory?: SwimHistoryEntry[];
  nutritionTargets: NutritionTargetsConfig;
  favoriteMeals: FavoriteMeal[];
  nutritionLogs: Record<string, DailyNutritionLog>;
  weightHistory: BodyWeightEntry[];
}

export interface CycleCloseBackupRecord {
  id: string;
  cycleId: string;
  cycleName: string;
  closedAt: string;
  closedAtWeek: number;
  fileName: string;
  createdAt: string;
  snapshotJson: string;
}


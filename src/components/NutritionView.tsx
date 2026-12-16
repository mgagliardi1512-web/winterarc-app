import React, { useState } from 'react';
import {
  Flame,
  Plus,
  Trash2,
  SlidersHorizontal,
  Edit3,
  Zap,
  Moon,
  Save,
} from 'lucide-react';
import {
  DailyNutritionLog,
  FavoriteMeal,
  MealEntry,
  NutritionTargetsConfig,
} from '../types/tracker';
import { calculateDailyNutritionSummary } from '../utils/calculations';

interface NutritionViewProps {
  selectedDate: string;
  onChangeDate: (date: string) => void;
  dayLog: DailyNutritionLog;
  targetsConfig: NutritionTargetsConfig;
  favoriteMeals: FavoriteMeal[];
  onSetDayType: (dayType: 'ON' | 'OFF') => void;
  onAddMeal: (meal: Omit<MealEntry, 'id' | 'timestamp'>) => void;
  onDeleteMeal: (mealId: string) => void;
  onUpdateTargets: (next: NutritionTargetsConfig) => void;
  onUpdateFavoriteMeal: (updated: FavoriteMeal) => void;
  onAddFavoriteMeal: (meal: Omit<FavoriteMeal, 'id'>) => void;
}

export const NutritionView: React.FC<NutritionViewProps> = ({
  selectedDate,
  onChangeDate,
  dayLog,
  targetsConfig,
  favoriteMeals,
  onSetDayType,
  onAddMeal,
  onDeleteMeal,
  onUpdateTargets,
  onUpdateFavoriteMeal,
  onAddFavoriteMeal,
}) => {
  const activeTarget =
    dayLog.dayType === 'ON' ? targetsConfig.onDay : targetsConfig.offDay;
  const summary = calculateDailyNutritionSummary(dayLog, activeTarget);

  const [mealName, setMealName] = useState('');
  const [mealKcal, setMealKcal] = useState('');
  const [mealProtein, setMealProtein] = useState('');
  const [mealCarbs, setMealCarbs] = useState('');
  const [mealFats, setMealFats] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [showTargetEditor, setShowTargetEditor] = useState(false);
  const [draftTargets, setDraftTargets] = useState<NutritionTargetsConfig>(targetsConfig);

  const [editingFavId, setEditingFavId] = useState<string | null>(null);
  const [draftFav, setDraftFav] = useState<FavoriteMeal | null>(null);

  const handleQuickLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = mealName.trim();
    const kcal = parseFloat(mealKcal);
    const protein = parseFloat(mealProtein) || 0;
    const carbs = parseFloat(mealCarbs) || 0;
    const fats = parseFloat(mealFats) || 0;

    if (!trimmedName) {
      setFormError('Inserisci un nome o una nota per il pasto.');
      return;
    }
    if (Number.isNaN(kcal) || kcal <= 0) {
      setFormError('Inserisci le Kcal stimate (valore maggiore di 0).');
      return;
    }

    setFormError(null);
    onAddMeal({
      name: trimmedName,
      kcal: Math.round(kcal),
      protein: Math.round(protein * 10) / 10,
      carbs: Math.round(carbs * 10) / 10,
      fats: Math.round(fats * 10) / 10,
    });

    setMealName('');
    setMealKcal('');
    setMealProtein('');
    setMealCarbs('');
    setMealFats('');
  };

  const handleSaveCurrentAsFavorite = () => {
    const trimmedName = mealName.trim();
    const kcal = parseFloat(mealKcal);
    if (!trimmedName || Number.isNaN(kcal) || kcal <= 0) {
      setFormError('Compila almeno Nome e Kcal per salvare nei Preferiti.');
      return;
    }
    setFormError(null);
    onAddFavoriteMeal({
      label: trimmedName,
      kcal: Math.round(kcal),
      protein: Math.round((parseFloat(mealProtein) || 0) * 10) / 10,
      carbs: Math.round((parseFloat(mealCarbs) || 0) * 10) / 10,
      fats: Math.round((parseFloat(mealFats) || 0) * 10) / 10,
    });
  };

  const startEditFavorite = (fav: FavoriteMeal) => {
    setEditingFavId(fav.id);
    setDraftFav({ ...fav });
  };

  const saveEditFavorite = () => {
    if (draftFav && draftFav.label.trim()) {
      onUpdateFavoriteMeal(draftFav);
      setEditingFavId(null);
      setDraftFav(null);
    }
  };

  const openTargetEditor = () => {
    setDraftTargets(targetsConfig);
    setShowTargetEditor((prev) => !prev);
  };

  const saveTargets = () => {
    onUpdateTargets(draftTargets);
    setShowTargetEditor(false);
  };

  return (
    <div className="space-y-4">
      {/* Header Controls: Date + ON/OFF Selector + Edit Targets */}
      <div className="rounded-2xl bg-gradient-to-r from-[#10241D] via-[#121620] to-[#11131A] border border-emerald-500/25 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Nutrizione & Macro</h2>
          <p className="text-xs text-[#A3ACBE]">
            Ricomposizione · 190 cm, 88 kg → Target 80–83 kg
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="nutrition-date" className="sr-only">
            Data registro nutrizione
          </label>
          <input
            id="nutrition-date"
            type="date"
            value={selectedDate}
            onChange={(e) => onChangeDate(e.target.value)}
            className="min-h-[42px] rounded-xl bg-[#181D2B] border border-white/12 px-3 text-xs font-mono-num text-white focus:outline-none focus:border-emerald-400"
          />

          <div
            className="inline-flex rounded-xl bg-[#0A0C12] border border-white/12 p-1"
            role="group"
            aria-label="Tipo giornata nutrizionale"
          >
            <button
              type="button"
              onClick={() => onSetDayType('ON')}
              aria-pressed={dayLog.dayType === 'ON'}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                dayLog.dayType === 'ON'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-black'
                  : 'text-[#A3ACBE] hover:text-white'
              }`}
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              Giorno ON
            </button>
            <button
              type="button"
              onClick={() => onSetDayType('OFF')}
              aria-pressed={dayLog.dayType === 'OFF'}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                dayLog.dayType === 'OFF'
                  ? 'bg-violet-500 text-white'
                  : 'text-[#A3ACBE] hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              Giorno OFF
            </button>
          </div>

          <button
            type="button"
            onClick={openTargetEditor}
            aria-expanded={showTargetEditor}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#181D2B] hover:bg-[#232A3E] border border-emerald-500/30 text-xs font-semibold text-emerald-200 inline-flex items-center gap-1.5"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            Modifica Target
          </button>
        </div>
      </div>

      {/* Collapsible Editable Targets Panel */}
      {showTargetEditor && (
        <div className="rounded-2xl bg-[#121622] border border-emerald-500/35 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Modifica Target Giornalieri</h3>
            <button
              type="button"
              onClick={saveTargets}
              className="min-h-[40px] px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-black text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              Salva Target
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#0B0D13] border border-white/10 p-3 space-y-2.5">
              <div className="text-xs font-bold text-emerald-400">
                Giorno ON (Allenamento)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <label htmlFor="target-on-kcal" className="block text-[11px] text-[#A3ACBE] mb-1">
                    Kcal
                  </label>
                  <input
                    id="target-on-kcal"
                    type="number"
                    value={draftTargets.onDay.kcal}
                    onChange={(e) =>
                      setDraftTargets({
                        ...draftTargets,
                        onDay: { ...draftTargets.onDay, kcal: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full min-h-[38px] rounded-lg bg-[#161A26] border border-white/10 px-2 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="target-on-prot-target" className="block text-[11px] text-[#A3ACBE] mb-1">
                    Prot Target (g)
                  </label>
                  <input
                    id="target-on-prot-target"
                    type="number"
                    value={draftTargets.onDay.proteinTarget}
                    onChange={(e) =>
                      setDraftTargets({
                        ...draftTargets,
                        onDay: {
                          ...draftTargets.onDay,
                          proteinTarget: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full min-h-[38px] rounded-lg bg-[#161A26] border border-white/10 px-2 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="target-on-prot-min" className="block text-[11px] text-[#A3ACBE] mb-1">
                    Prot Min (g)
                  </label>
                  <input
                    id="target-on-prot-min"
                    type="number"
                    value={draftTargets.onDay.proteinMin}
                    onChange={(e) =>
                      setDraftTargets({
                        ...draftTargets,
                        onDay: {
                          ...draftTargets.onDay,
                          proteinMin: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full min-h-[38px] rounded-lg bg-[#161A26] border border-white/10 px-2 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="target-on-prot-max" className="block text-[11px] text-[#A3ACBE] mb-1">
                    Prot Max (g)
                  </label>
                  <input
                    id="target-on-prot-max"
                    type="number"
                    value={draftTargets.onDay.proteinMax}
                    onChange={(e) =>
                      setDraftTargets({
                        ...draftTargets,
                        onDay: {
                          ...draftTargets.onDay,
                          proteinMax: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full min-h-[38px] rounded-lg bg-[#161A26] border border-white/10 px-2 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="target-on-carbs" className="block text-[11px] text-[#A3ACBE] mb-1">
                    Carb (g)
                  </label>
                  <input
                    id="target-on-carbs"
                    type="number"
                    value={draftTargets.onDay.carbs}
                    onChange={(e) =>
                      setDraftTargets({
                        ...draftTargets,
                        onDay: { ...draftTargets.onDay, carbs: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full min-h-[38px] rounded-lg bg-[#161A26] border border-white/10 px-2 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="target-on-fats" className="block text-[11px] text-[#A3ACBE] mb-1">
                    Grassi (g)
                  </label>
                  <input
                    id="target-on-fats"
                    type="number"
                    value={draftTargets.onDay.fats}
                    onChange={(e) =>
                      setDraftTargets({
                        ...draftTargets,
                        onDay: { ...draftTargets.onDay, fats: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full min-h-[38px] rounded-lg bg-[#161A26] border border-white/10 px-2 font-mono-num text-xs text-white"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#0B0D13] border border-white/10 p-3 space-y-2.5">
              <div className="text-xs font-bold text-violet-400">Giorno OFF (Riposo)</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <label htmlFor="target-off-kcal" className="block text-[11px] text-[#A3ACBE] mb-1">
                    Kcal
                  </label>
                  <input
                    id="target-off-kcal"
                    type="number"
                    value={draftTargets.offDay.kcal}
                    onChange={(e) =>
                      setDraftTargets({
                        ...draftTargets,
                        offDay: { ...draftTargets.offDay, kcal: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full min-h-[38px] rounded-lg bg-[#161A26] border border-white/10 px-2 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="target-off-prot-target" className="block text-[11px] text-[#A3ACBE] mb-1">
                    Prot Target (g)
                  </label>
                  <input
                    id="target-off-prot-target"
                    type="number"
                    value={draftTargets.offDay.proteinTarget}
                    onChange={(e) =>
                      setDraftTargets({
                        ...draftTargets,
                        offDay: {
                          ...draftTargets.offDay,
                          proteinTarget: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full min-h-[38px] rounded-lg bg-[#161A26] border border-white/10 px-2 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="target-off-prot-min" className="block text-[11px] text-[#A3ACBE] mb-1">
                    Prot Min (g)
                  </label>
                  <input
                    id="target-off-prot-min"
                    type="number"
                    value={draftTargets.offDay.proteinMin}
                    onChange={(e) =>
                      setDraftTargets({
                        ...draftTargets,
                        offDay: {
                          ...draftTargets.offDay,
                          proteinMin: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full min-h-[38px] rounded-lg bg-[#161A26] border border-white/10 px-2 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="target-off-prot-max" className="block text-[11px] text-[#A3ACBE] mb-1">
                    Prot Max (g)
                  </label>
                  <input
                    id="target-off-prot-max"
                    type="number"
                    value={draftTargets.offDay.proteinMax}
                    onChange={(e) =>
                      setDraftTargets({
                        ...draftTargets,
                        offDay: {
                          ...draftTargets.offDay,
                          proteinMax: Number(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-full min-h-[38px] rounded-lg bg-[#161A26] border border-white/10 px-2 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="target-off-carbs" className="block text-[11px] text-[#A3ACBE] mb-1">
                    Carb (g)
                  </label>
                  <input
                    id="target-off-carbs"
                    type="number"
                    value={draftTargets.offDay.carbs}
                    onChange={(e) =>
                      setDraftTargets({
                        ...draftTargets,
                        offDay: { ...draftTargets.offDay, carbs: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full min-h-[38px] rounded-lg bg-[#161A26] border border-white/10 px-2 font-mono-num text-xs text-white"
                  />
                </div>
                <div>
                  <label htmlFor="target-off-fats" className="block text-[11px] text-[#A3ACBE] mb-1">
                    Grassi (g)
                  </label>
                  <input
                    id="target-off-fats"
                    type="number"
                    value={draftTargets.offDay.fats}
                    onChange={(e) =>
                      setDraftTargets({
                        ...draftTargets,
                        offDay: { ...draftTargets.offDay, fats: Number(e.target.value) || 0 },
                      })
                    }
                    className="w-full min-h-[38px] rounded-lg bg-[#161A26] border border-white/10 px-2 font-mono-num text-xs text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Macro Progress Dashboard (Full-width Protein, Calories, Carbs & Fats) */}
      <div className="rounded-2xl bg-gradient-to-br from-[#131722] to-[#101219] border border-white/10 p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Protein (Top Priority) */}
          <div className="rounded-xl bg-gradient-to-br from-[#0E241C] to-[#0B0E14] border border-emerald-500/30 p-4 space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-emerald-400">
                  Priorità 1 · Proteine
                </span>
                <div className="text-[11px] text-[#A3ACBE]">
                  Fascia target: {summary.proteinMin}–{summary.proteinMax} g/giorno
                </div>
              </div>
              <div className="font-mono-num text-right">
                <span className="text-2xl font-bold text-white">{summary.protein} g</span>
                <span className="text-xs text-[#A3ACBE]"> / {summary.proteinTarget} g</span>
              </div>
            </div>

            <div className="h-3 rounded-full bg-[#1C232E] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                style={{ width: `${summary.proteinPercent}%` }}
              />
            </div>

            <div className="flex justify-between text-[11px] text-[#A3ACBE]">
              <span>
                {summary.proteinStatus === 'optimal'
                  ? 'In zona ottimale ricomposizione'
                  : summary.proteinStatus === 'high'
                  ? 'Target proteico superato'
                  : `Mancano ${Math.max(0, summary.remainingProtein)} g al target`}
              </span>
              <span className="font-mono-num text-emerald-400 font-semibold">
                {summary.proteinPercent}%
              </span>
            </div>
          </div>

          {/* Calories */}
          <div className="rounded-xl bg-gradient-to-br from-[#231712] to-[#0B0E14] border border-orange-500/30 p-4 space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-orange-400 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                  Calorie ({dayLog.dayType === 'ON' ? 'Giorno ON' : 'Giorno OFF'})
                </span>
                <div className="text-[11px] text-[#A3ACBE]">
                  Bilancio energetico giornaliero
                </div>
              </div>
              <div className="font-mono-num text-right">
                <span className="text-2xl font-bold text-white">{summary.kcal}</span>
                <span className="text-xs text-[#A3ACBE]"> / {summary.kcalTarget} kcal</span>
              </div>
            </div>

            <div className="h-3 rounded-full bg-[#1C232E] overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  summary.kcal > summary.kcalTarget
                    ? 'bg-gradient-to-r from-red-500 to-amber-500'
                    : 'bg-gradient-to-r from-orange-500 to-amber-400'
                }`}
                style={{ width: `${summary.kcalPercent}%` }}
              />
            </div>

            <div className="text-[11px] text-[#A3ACBE] flex justify-between">
              <span>
                {summary.remainingKcal >= 0
                  ? `Residue: ${summary.remainingKcal} kcal`
                  : `Surplus: +${Math.abs(summary.remainingKcal)} kcal`}
              </span>
              <span className="font-mono-num text-orange-400 font-semibold">
                {summary.kcalPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Carbs & Fats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#0B0D13] border border-sky-500/20 p-3 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#A3ACBE]">Carboidrati</span>
              <span className="font-mono-num font-semibold text-sky-400">
                {summary.carbs} / {summary.carbsTarget} g
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#1C232E] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-300"
                style={{ width: `${summary.carbsPercent}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#0B0D13] border border-amber-500/20 p-3 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#A3ACBE]">Grassi</span>
              <span className="font-mono-num font-semibold text-amber-400">
                {summary.fats} / {summary.fatsTarget} g
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#1C232E] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-300"
                style={{ width: `${summary.fatsPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 1-Click Favorite Meals */}
      <section
        aria-labelledby="favorites-heading"
        className="rounded-2xl bg-[#11141C] border border-white/10 p-4 sm:p-5 space-y-3"
      >
        <div>
          <h3 id="favorites-heading" className="text-sm font-bold text-white">
            Pasti Tipo / Preferiti con 1 Clic
          </h3>
          <p className="text-xs text-[#A3ACBE]">
            Tocca un pasto per aggiungerlo subito al diario di oggi · Modificabile
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {favoriteMeals.map((fav) => {
            const isEditing = editingFavId === fav.id && draftFav;
            if (isEditing && draftFav) {
              return (
                <div
                  key={fav.id}
                  className="rounded-xl bg-[#0B0D13] border border-blue-500/45 p-3 space-y-2"
                >
                  <input
                    type="text"
                    value={draftFav.label}
                    onChange={(e) => setDraftFav({ ...draftFav, label: e.target.value })}
                    className="w-full min-h-[36px] rounded-lg bg-[#161A26] border border-white/10 px-2 text-xs text-white"
                  />
                  <div className="grid grid-cols-4 gap-1.5">
                    <input
                      type="number"
                      aria-label="Kcal preferito"
                      value={draftFav.kcal}
                      onChange={(e) =>
                        setDraftFav({ ...draftFav, kcal: Number(e.target.value) || 0 })
                      }
                      className="min-h-[34px] rounded-lg bg-[#161A26] border border-white/10 px-1.5 font-mono-num text-xs text-white"
                    />
                    <input
                      type="number"
                      aria-label="Proteine preferito"
                      value={draftFav.protein}
                      onChange={(e) =>
                        setDraftFav({ ...draftFav, protein: Number(e.target.value) || 0 })
                      }
                      className="min-h-[34px] rounded-lg bg-[#161A26] border border-white/10 px-1.5 font-mono-num text-xs text-emerald-400"
                    />
                    <input
                      type="number"
                      aria-label="Carboidrati preferito"
                      value={draftFav.carbs}
                      onChange={(e) =>
                        setDraftFav({ ...draftFav, carbs: Number(e.target.value) || 0 })
                      }
                      className="min-h-[34px] rounded-lg bg-[#161A26] border border-white/10 px-1.5 font-mono-num text-xs text-sky-400"
                    />
                    <input
                      type="number"
                      aria-label="Grassi preferito"
                      value={draftFav.fats}
                      onChange={(e) =>
                        setDraftFav({ ...draftFav, fats: Number(e.target.value) || 0 })
                      }
                      className="min-h-[34px] rounded-lg bg-[#161A26] border border-white/10 px-1.5 font-mono-num text-xs text-amber-400"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFavId(null);
                        setDraftFav(null);
                      }}
                      className="px-2.5 py-1.5 text-xs text-[#A3ACBE]"
                    >
                      Annulla
                    </button>
                    <button
                      type="button"
                      onClick={saveEditFavorite}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 text-xs font-semibold text-white"
                    >
                      Salva
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={fav.id}
                className="rounded-xl bg-gradient-to-br from-[#141824] to-[#0D0F16] border border-white/10 hover:border-emerald-500/45 transition-colors flex items-stretch overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    onAddMeal({
                      name: fav.label,
                      kcal: fav.kcal,
                      protein: fav.protein,
                      carbs: fav.carbs,
                      fats: fav.fats,
                    })
                  }
                  className="flex-1 text-left p-3 min-h-[58px] hover:bg-white/[0.03] transition-colors"
                >
                  <div className="text-xs font-semibold text-white line-clamp-1">
                    {fav.label}
                  </div>
                  <div className="mt-1 font-mono-num text-[11px] text-[#A3ACBE]">
                    <span className="text-orange-300 font-semibold">{fav.kcal} kcal</span> ·{' '}
                    <span className="text-emerald-400">{fav.protein}P</span> ·{' '}
                    <span className="text-sky-400">{fav.carbs}C</span> ·{' '}
                    <span className="text-amber-400">{fav.fats}G</span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => startEditFavorite(fav)}
                  aria-label={`Modifica pasto preferito ${fav.label}`}
                  className="px-2.5 border-l border-white/8 text-[#A3ACBE] hover:text-white hover:bg-white/[0.04] flex items-center justify-center min-w-[44px]"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick-Log Form + Logged Meals List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleQuickLogSubmit}
          className="lg:col-span-5 rounded-2xl bg-[#11141C] border border-white/10 p-4 sm:p-5 space-y-3"
        >
          <div>
            <h3 className="text-sm font-bold text-white">Quick-Log Veloce</h3>
            <p className="text-xs text-[#A3ACBE]">
              Inserisci direttamente la stima AI di calorie e macro
            </p>
          </div>

          <div>
            <label htmlFor="quick-meal-name" className="block text-xs text-[#A3ACBE] mb-1">
              Nome pasto / nota
            </label>
            <input
              id="quick-meal-name"
              type="text"
              placeholder="Es. Riso basmati + pollo e verdure"
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-[#0B0D13] border border-white/10 px-3 text-sm text-white placeholder-[#687082] focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="quick-meal-kcal" className="block text-xs text-[#A3ACBE] mb-1">
                Kcal stimate
              </label>
              <input
                id="quick-meal-kcal"
                type="number"
                min="0"
                placeholder="650"
                value={mealKcal}
                onChange={(e) => setMealKcal(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#0B0D13] border border-white/10 px-3 font-mono-num text-sm font-bold text-orange-300 placeholder-[#687082] focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div>
              <label htmlFor="quick-meal-protein" className="block text-xs text-[#A3ACBE] mb-1">
                Proteine (g)
              </label>
              <input
                id="quick-meal-protein"
                type="number"
                min="0"
                step="0.5"
                placeholder="45"
                value={mealProtein}
                onChange={(e) => setMealProtein(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#0B0D13] border border-white/10 px-3 font-mono-num text-sm font-bold text-emerald-400 placeholder-[#687082] focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div>
              <label htmlFor="quick-meal-carbs" className="block text-xs text-[#A3ACBE] mb-1">
                Carboidrati (g)
              </label>
              <input
                id="quick-meal-carbs"
                type="number"
                min="0"
                step="0.5"
                placeholder="70"
                value={mealCarbs}
                onChange={(e) => setMealCarbs(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#0B0D13] border border-white/10 px-3 font-mono-num text-sm font-bold text-sky-400 placeholder-[#687082] focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div>
              <label htmlFor="quick-meal-fats" className="block text-xs text-[#A3ACBE] mb-1">
                Grassi (g)
              </label>
              <input
                id="quick-meal-fats"
                type="number"
                min="0"
                step="0.5"
                placeholder="16"
                value={mealFats}
                onChange={(e) => setMealFats(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#0B0D13] border border-white/10 px-3 font-mono-num text-sm font-bold text-amber-400 placeholder-[#687082] focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs text-red-400" role="alert">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-black text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Registra Pasto
            </button>
            <button
              type="button"
              onClick={handleSaveCurrentAsFavorite}
              className="min-h-[46px] px-3.5 rounded-xl bg-[#181D2B] hover:bg-[#232A3E] border border-white/10 text-xs font-semibold text-[#D6DAE4]"
            >
              + Salva Preferito
            </button>
          </div>
        </form>

        <div className="lg:col-span-7 rounded-2xl bg-[#11141C] border border-white/10 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              Pasti Registrati ({dayLog.meals.length})
            </h3>
            <span className="font-mono-num text-xs text-[#A3ACBE]">
              {selectedDate}
            </span>
          </div>

          {dayLog.meals.length === 0 ? (
            <div className="rounded-xl bg-[#0B0D13] border border-dashed border-white/10 p-6 text-center text-sm text-[#A3ACBE]">
              Nessun pasto registrato per questa data. Usa i Preferiti con 1 clic o il modulo Quick-Log.
            </div>
          ) : (
            <ul className="divide-y divide-white/8">
              {dayLog.meals.map((meal) => (
                <li
                  key={meal.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">
                      {meal.name}
                    </div>
                    <div className="font-mono-num text-xs text-[#A3ACBE] mt-0.5">
                      {meal.timestamp} ·{' '}
                      <span className="text-orange-300 font-semibold">{meal.kcal} kcal</span> ·{' '}
                      <span className="text-emerald-400">{meal.protein}g P</span> ·{' '}
                      <span className="text-sky-400">{meal.carbs}g C</span> ·{' '}
                      <span className="text-amber-400">{meal.fats}g G</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteMeal(meal.id)}
                    aria-label={`Elimina pasto ${meal.name}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#A3ACBE] hover:text-red-400 hover:bg-red-500/10 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

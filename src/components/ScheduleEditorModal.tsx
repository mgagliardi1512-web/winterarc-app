import React, { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import {
  ExerciseDefinition,
  MuscleGroupId,
  SwimTemplateConfig,
} from '../types/tracker';
import {
  DEFAULT_SWIM_TEMPLATES,
  EXERCISES_CATALOG,
  MUSCLE_LABELS_IT,
} from '../data/exercises';

interface ScheduleEditorModalProps {
  isOpen: boolean;
  catalog: ExerciseDefinition[];
  swimTemplates: SwimTemplateConfig;
  initialSession?: 'palestra1' | 'palestra2' | 'nuoto';
  onClose: () => void;
  onSave: (
    nextCatalog: ExerciseDefinition[],
    nextSwimTemplates: SwimTemplateConfig
  ) => void;
}

const MUSCLE_OPTIONS = Object.entries(MUSCLE_LABELS_IT) as [
  MuscleGroupId,
  string
][];

export const ScheduleEditorModal: React.FC<ScheduleEditorModalProps> = ({
  isOpen,
  catalog,
  swimTemplates,
  initialSession = 'palestra1',
  onClose,
  onSave,
}) => {
  const [draftCatalog, setDraftCatalog] = useState<ExerciseDefinition[]>(catalog);
  const [draftSwim, setDraftSwim] = useState<SwimTemplateConfig>(swimTemplates);
  const [tab, setTab] = useState<'palestra1' | 'palestra2' | 'nuoto'>(
    initialSession
  );
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDraftCatalog(catalog.map((e) => ({ ...e })));
      setDraftSwim({ ...swimTemplates });
      setTab(initialSession);
      setConfirmReset(false);
    }
  }, [isOpen, catalog, swimTemplates, initialSession]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sessionExercises = draftCatalog.filter((e) => e.session === tab);

  const updateExerciseField = (
    id: string,
    patch: Partial<ExerciseDefinition>
  ) => {
    setDraftCatalog((prev) =>
      prev.map((ex) => {
        if (ex.id !== id) return ex;
        const merged = { ...ex, ...patch };
        const min = Math.max(1, merged.repMin);
        const max = Math.max(min, merged.repMax);
        merged.repMin = min;
        merged.repMax = max;
        const baseRange = min === max ? `${min}` : `${min}-${max}`;
        const existingSuffix = ex.repRange.match(/^\d+(?:-\d+)?(.*)$/)?.[1] ?? '';
        merged.repRange = `${baseRange}${existingSuffix}`;
        return merged;
      })
    );
  };

  const moveExercise = (id: string, dir: -1 | 1) => {
    setDraftCatalog((prev) => {
      const indices = prev
        .map((ex, idx) => (ex.session === tab ? idx : -1))
        .filter((i) => i !== -1);
      const posInSession = indices.findIndex((idx) => prev[idx].id === id);
      if (posInSession === -1) return prev;
      const targetPos = posInSession + dir;
      if (targetPos < 0 || targetPos >= indices.length) return prev;
      const idxA = indices[posInSession];
      const idxB = indices[targetPos];
      const copy = [...prev];
      const temp = copy[idxA];
      copy[idxA] = copy[idxB];
      copy[idxB] = temp;
      return copy;
    });
  };

  const deleteExercise = (id: string) => {
    if (sessionExercises.length <= 1) return;
    setDraftCatalog((prev) => prev.filter((ex) => ex.id !== id));
  };

  const addNewExercise = () => {
    if (tab === 'nuoto') return;
    const newId = `custom-${Date.now()}`;
    const newEx: ExerciseDefinition = {
      id: newId,
      name: 'Nuovo Esercizio',
      session: tab,
      defaultSets: 2,
      defaultReps: 10,
      repMin: 8,
      repMax: 12,
      repRange: '8-12',
      defaultWeightKg: 20,
      weightStepKg: 2.5,
      restSeconds: 90,
      isBarbell: false,
      isDropSet: false,
      defaultNotes: '',
      cue: 'Controllo tecnico e ROM completo',
      visualKey: 'custom',
      primaryMuscles: ['chest'],
      synergistMuscles: ['triceps'],
      primaryLabel: MUSCLE_LABELS_IT.chest,
      synergistLabel: MUSCLE_LABELS_IT.triceps,
      cues: [
        'Controlla la fase eccentrica per 2-3 secondi.',
        'Mantieni scapole stabili e core contratto.',
        'Esegui il movimento completo senza compensi.',
      ],
      phase1Label: 'Posizione di Partenza',
      phase2Label: 'Massima Contrazione',
    };
    setDraftCatalog((prev) => [...prev, newEx]);
  };

  const handleSave = () => {
    const sanitized = draftCatalog.map((ex) => ({
      ...ex,
      name: ex.name.trim() || 'Esercizio',
      defaultSets: Math.max(1, Math.min(10, Math.round(ex.defaultSets))),
      defaultReps: Math.max(1, Math.min(100, Math.round(ex.defaultReps))),
      repMin: Math.max(1, Math.min(100, Math.round(ex.repMin))),
      repMax: Math.max(
        Math.max(1, Math.round(ex.repMin)),
        Math.min(100, Math.round(ex.repMax))
      ),
      defaultWeightKg: Math.max(0, ex.defaultWeightKg),
      weightStepKg: Math.max(0.5, ex.weightStepKg),
      restSeconds: Math.max(15, Math.min(600, Math.round(ex.restSeconds))),
    }));
    onSave(sanitized, draftSwim);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-editor-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#0D111C] border border-cyan-500/25 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-white/10 bg-gradient-to-r from-[#111A2E] to-[#0D111C]">
          <div>
            <h2 id="schedule-editor-title" className="text-base sm:text-lg font-bold text-white">
              Modifica Scheda Allenamento
            </h2>
            <p className="text-xs text-[#A3ACBE]">
              Personalizza serie, range rep, recuperi, incrementi e tag DROP mantenendo serie e note esistenti.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi editor scheda"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/5 hover:bg-white/10 text-[#D6DAE4] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="px-4 sm:px-5 pt-3 pb-2 border-b border-white/8 grid grid-cols-3 gap-2 bg-[#0B0E17]">
          {[
            { id: 'palestra1' as const, label: 'Palestra 1' },
            { id: 'palestra2' as const, label: 'Palestra 2' },
            { id: 'nuoto' as const, label: 'Nuoto' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                tab === t.id
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-cyan-400/50'
                  : 'bg-[#141926] text-[#A3ACBE] border-white/10 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {tab !== 'nuoto' ? (
            <>
              {sessionExercises.map((ex, idx) => (
                <div
                  key={ex.id}
                  className={`rounded-2xl border p-3.5 space-y-3 ${
                    ex.isDropSet
                      ? 'bg-[#0C1D2E] border-sky-400/60'
                      : 'bg-[#131824] border-white/10'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                      <span className="font-mono-num text-xs font-bold text-[#8E98AD]">
                        #{idx + 1}
                      </span>
                      <input
                        type="text"
                        aria-label={`Nome esercizio ${ex.name}`}
                        value={ex.name}
                        onChange={(e) =>
                          updateExerciseField(ex.id, { name: e.target.value })
                        }
                        className="flex-1 min-h-[40px] rounded-xl bg-[#0B0E17] border border-white/12 px-3 text-sm font-bold text-white focus:outline-none focus:border-cyan-400"
                      />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateExerciseField(ex.id, {
                            isDropSet: !ex.isDropSet,
                          })
                        }
                        aria-pressed={Boolean(ex.isDropSet)}
                        className={`min-h-[38px] px-2.5 rounded-lg text-xs font-extrabold border inline-flex items-center gap-1 transition-colors ${
                          ex.isDropSet
                            ? 'bg-sky-500/25 text-sky-300 border-sky-400'
                            : 'bg-[#0B0E17] text-[#9BA1B0] border-white/10 hover:text-sky-300'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        DROP
                      </button>

                      <button
                        type="button"
                        onClick={() => moveExercise(ex.id, -1)}
                        disabled={idx === 0}
                        aria-label={`Sposta su ${ex.name}`}
                        className="min-h-[38px] min-w-[38px] rounded-lg bg-[#0B0E17] border border-white/10 text-[#D6DAE4] disabled:opacity-35 flex items-center justify-center"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => moveExercise(ex.id, 1)}
                        disabled={idx === sessionExercises.length - 1}
                        aria-label={`Sposta giù ${ex.name}`}
                        className="min-h-[38px] min-w-[38px] rounded-lg bg-[#0B0E17] border border-white/10 text-[#D6DAE4] disabled:opacity-35 flex items-center justify-center"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteExercise(ex.id)}
                        disabled={sessionExercises.length <= 1}
                        aria-label={`Elimina ${ex.name}`}
                        className="min-h-[38px] min-w-[38px] rounded-lg bg-[#0B0E17] border border-white/10 text-[#9BA1B0] hover:text-red-400 disabled:opacity-35 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    <div>
                      <label className="block text-[11px] text-[#9BA1B0] mb-1">
                        Serie
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="10"
                        value={ex.defaultSets}
                        onChange={(e) =>
                          updateExerciseField(ex.id, {
                            defaultSets: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className="w-full min-h-[38px] rounded-lg bg-[#0B0E17] border border-white/10 px-2.5 font-mono-num text-xs font-bold text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#9BA1B0] mb-1">
                        Rep Min
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={ex.repMin}
                        onChange={(e) =>
                          updateExerciseField(ex.id, {
                            repMin: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className="w-full min-h-[38px] rounded-lg bg-[#0B0E17] border border-white/10 px-2.5 font-mono-num text-xs font-bold text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#9BA1B0] mb-1">
                        Target Alto
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={ex.repMax}
                        onChange={(e) =>
                          updateExerciseField(ex.id, {
                            repMax: parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className="w-full min-h-[38px] rounded-lg bg-[#0B0E17] border border-white/10 px-2.5 font-mono-num text-xs font-bold text-cyan-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#9BA1B0] mb-1">
                        Base (kg)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        value={ex.defaultWeightKg}
                        onChange={(e) =>
                          updateExerciseField(ex.id, {
                            defaultWeightKg: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="w-full min-h-[38px] rounded-lg bg-[#0B0E17] border border-white/10 px-2.5 font-mono-num text-xs font-bold text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#9BA1B0] mb-1">
                        +Kg Auto
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        value={ex.weightStepKg}
                        onChange={(e) =>
                          updateExerciseField(ex.id, {
                            weightStepKg: parseFloat(e.target.value) || 1,
                          })
                        }
                        className="w-full min-h-[38px] rounded-lg bg-[#0B0E17] border border-white/10 px-2.5 font-mono-num text-xs font-bold text-emerald-300"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#9BA1B0] mb-1">
                        Rec. (s)
                      </label>
                      <input
                        type="number"
                        step="15"
                        min="15"
                        max="600"
                        value={ex.restSeconds}
                        onChange={(e) =>
                          updateExerciseField(ex.id, {
                            restSeconds: parseInt(e.target.value, 10) || 60,
                          })
                        }
                        className="w-full min-h-[38px] rounded-lg bg-[#0B0E17] border border-white/10 px-2.5 font-mono-num text-xs font-bold text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] text-[#9BA1B0] mb-1">
                        Muscolo Primario
                      </label>
                      <select
                        value={ex.primaryMuscles[0] ?? 'chest'}
                        onChange={(e) => {
                          const muscle = e.target.value as MuscleGroupId;
                          updateExerciseField(ex.id, {
                            primaryMuscles: [muscle],
                            primaryLabel: MUSCLE_LABELS_IT[muscle],
                          });
                        }}
                        className="w-full min-h-[38px] rounded-lg bg-[#0B0E17] border border-white/10 px-2.5 text-xs text-white"
                      >
                        {MUSCLE_OPTIONS.map(([id, label]) => (
                          <option key={id} value={id}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-7">
                      <label className="block text-[11px] text-[#9BA1B0] mb-1">
                        Cue sintetica (sotto il nome)
                      </label>
                      <input
                        type="text"
                        placeholder="Indicazione tecnica sintetica..."
                        value={ex.cue ?? ''}
                        onChange={(e) =>
                          updateExerciseField(ex.id, {
                            cue: e.target.value,
                          })
                        }
                        className="w-full min-h-[38px] rounded-lg bg-[#0B0E17] border border-white/10 px-2.5 text-xs text-white"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addNewExercise}
                className="w-full min-h-[46px] rounded-2xl border border-dashed border-cyan-500/40 bg-cyan-500/5 hover:bg-cyan-500/12 text-cyan-300 text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Aggiungi Esercizio a {tab === 'palestra1' ? 'Palestra 1' : 'Palestra 2'}
              </button>
            </>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#131824] border border-cyan-500/25 p-4 space-y-3">
                <h3 className="text-sm font-bold text-cyan-300">Sessione Nuoto Intenso</h3>
                <div>
                  <label className="block text-xs text-[#9BA1B0] mb-1">Titolo</label>
                  <input
                    type="text"
                    value={draftSwim.nuotoIntensoTitle}
                    onChange={(e) =>
                      setDraftSwim((prev) => ({
                        ...prev,
                        nuotoIntensoTitle: e.target.value,
                      }))
                    }
                    className="w-full min-h-[42px] rounded-xl bg-[#0B0E17] border border-white/12 px-3 text-sm font-semibold text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9BA1B0] mb-1">
                    Descrizione Scheda Fissa
                  </label>
                  <input
                    type="text"
                    value={draftSwim.nuotoIntensoSubtitle}
                    onChange={(e) =>
                      setDraftSwim((prev) => ({
                        ...prev,
                        nuotoIntensoSubtitle: e.target.value,
                      }))
                    }
                    className="w-full min-h-[42px] rounded-xl bg-[#0B0E17] border border-white/12 px-3 text-sm text-white"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#131824] border border-violet-500/25 p-4 space-y-3">
                <h3 className="text-sm font-bold text-violet-300">Sessione Nuoto Tecnico</h3>
                <div>
                  <label className="block text-xs text-[#9BA1B0] mb-1">Titolo</label>
                  <input
                    type="text"
                    value={draftSwim.nuotoTecnicoTitle}
                    onChange={(e) =>
                      setDraftSwim((prev) => ({
                        ...prev,
                        nuotoTecnicoTitle: e.target.value,
                      }))
                    }
                    className="w-full min-h-[42px] rounded-xl bg-[#0B0E17] border border-white/12 px-3 text-sm font-semibold text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#9BA1B0] mb-1">
                    Descrizione Scheda Fissa
                  </label>
                  <input
                    type="text"
                    value={draftSwim.nuotoTecnicoSubtitle}
                    onChange={(e) =>
                      setDraftSwim((prev) => ({
                        ...prev,
                        nuotoTecnicoSubtitle: e.target.value,
                      }))
                    }
                    className="w-full min-h-[42px] rounded-xl bg-[#0B0E17] border border-white/12 px-3 text-sm text-white"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-white/10 bg-[#0B0E17] flex flex-wrap items-center justify-between gap-2">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#9BA1B0] hover:text-amber-300 inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Ripristina Base
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setDraftCatalog(EXERCISES_CATALOG.map((e) => ({ ...e })));
                setDraftSwim({ ...DEFAULT_SWIM_TEMPLATES });
                setConfirmReset(false);
              }}
              className="min-h-[40px] px-3 rounded-xl bg-amber-500/20 border border-amber-500/40 text-xs font-bold text-amber-300"
            >
              Conferma Ripristino Base
            </button>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl bg-[#171C29] text-xs sm:text-sm font-semibold text-[#D6DAE4]"
            >
              Annulla
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-lg shadow-cyan-500/20"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              Salva Scheda
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import { ExerciseDefinition } from '../types/tracker';
import { ExecutionKeyframesSvg, MuscleMapSvg } from './ExerciseSvgVisuals';

interface ExerciseGuideDrawerProps {
  exercise: ExerciseDefinition | null;
  onClose: () => void;
}

export const ExerciseGuideDrawer: React.FC<ExerciseGuideDrawerProps> = ({
  exercise,
  onClose,
}) => {
  useEffect(() => {
    if (!exercise) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exercise, onClose]);

  if (!exercise) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center md:justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exercise-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-lg max-h-[90vh] md:h-full md:max-h-screen overflow-y-auto rounded-t-3xl md:rounded-none md:rounded-l-3xl bg-[#12141A] border-t md:border-t-0 md:border-l border-white/10 p-5 pb-8 text-[#F4F5F7] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile grab handle */}
        <div className="md:hidden w-10 h-1.5 bg-white/20 rounded-full mx-auto mb-4" />

        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/8">
          <div>
            <p className="text-xs font-medium text-[#9BA1B0]">
              {exercise.session === 'palestra1' ? 'Palestra 1' : 'Palestra 2'} · {exercise.defaultSets} serie × {exercise.repRange}
            </p>
            <h2 id="exercise-guide-title" className="text-xl font-bold tracking-tight mt-0.5">
              {exercise.name}
            </h2>
            {exercise.cue && (
              <p className="text-xs font-medium text-cyan-200/90 mt-1">
                {exercise.cue}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi guida esercizio"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#1A1D26] hover:bg-[#222633] text-[#F4F5F7] border border-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5 mt-5">
          {/* Muscle Map Section */}
          <section aria-labelledby="muscle-map-heading" className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="muscle-map-heading" className="text-sm font-semibold text-[#F4F5F7]">
                Mappa Muscolare
              </h3>
              <div className="flex items-center gap-3 text-xs text-[#9BA1B0]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#F97316] inline-block" aria-hidden="true" />
                  Target primario
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#38BDF8] inline-block" aria-hidden="true" />
                  Sinergici
                </span>
              </div>
            </div>

            <MuscleMapSvg
              primary={exercise.primaryMuscles}
              synergists={exercise.synergistMuscles}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-[#181B24] border border-white/6 px-3 py-2">
                <span className="block text-[#9BA1B0]">Primari</span>
                <span className="font-semibold text-orange-400">{exercise.primaryLabel}</span>
              </div>
              <div className="rounded-xl bg-[#181B24] border border-white/6 px-3 py-2">
                <span className="block text-[#9BA1B0]">Sinergici</span>
                <span className="font-semibold text-sky-400">{exercise.synergistLabel}</span>
              </div>
            </div>
          </section>

          {/* 2-Phase Keyframes */}
          <section aria-labelledby="execution-keyframes-heading" className="space-y-2.5">
            <h3 id="execution-keyframes-heading" className="text-sm font-semibold text-[#F4F5F7]">
              Schema Esecuzione (2 Fasi)
            </h3>
            <ExecutionKeyframesSvg
              visualKey={exercise.visualKey}
              phase1Label={exercise.phase1Label}
              phase2Label={exercise.phase2Label}
            />
          </section>

          {/* 3 Technical Cues */}
          <section aria-labelledby="technical-cues-heading" className="space-y-2.5">
            <h3 id="technical-cues-heading" className="text-sm font-semibold text-[#F4F5F7]">
              3 Punti Tecnici Essenziali
            </h3>
            <ul className="space-y-2">
              {exercise.cues.map((cue, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl bg-[#181B24] border border-white/6 px-3.5 py-2.5 text-sm text-[#D6DAE4] leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                  <span>{cue}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
};

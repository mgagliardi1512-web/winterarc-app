import React, { useState } from 'react';
import {
  Dumbbell,
  Waves,
  Check,
  Plus,
  Flag,
  RotateCcw,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  CycleProgressSummary,
  DailyNutritionSummary,
  formatSwimTime,
} from '../utils/calculations';
import { SwimTemplateConfig, TrainingCycle, WeekLogData } from '../types/tracker';

const ProgressRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  gradientId: string;
  startColor: string;
  endColor: string;
  label: string;
  sublabel: string;
}> = ({
  percent,
  size = 74,
  strokeWidth = 7,
  gradientId,
  startColor,
  endColor,
  label,
  sublabel,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex items-center gap-3.5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={startColor} />
              <stop offset="100%" stopColor={endColor} />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#1A2233"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={`url(#${gradientId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-mono-num text-sm font-bold text-white">{clamped}%</span>
        </div>
      </div>
      <div className="min-w-0">
        <div className="text-sm font-semibold text-white truncate">{label}</div>
        <div className="text-xs text-[#A8B3C7] mt-0.5">{sublabel}</div>
      </div>
    </div>
  );
};

interface WorkoutOverviewSummaryProps {
  cycles: TrainingCycle[];
  currentCycleId: string;
  currentWeek: number;
  weekData: WeekLogData;
  swimTemplates: SwimTemplateConfig;
  cycleProgress: CycleProgressSummary;
  onSelectCycle: (cycleId: string) => void;
  onCreateCycle: () => void;
  onCloseCycleEarly: (startNewCycle: boolean, carryOverLoads: boolean) => void;
  onReopenCycle: () => void;
  onSelectWeek: (weekNum: number) => void;
  onSelectSessionFocus: (focus: 'palestra1' | 'palestra2' | 'nuoto') => void;
}

export const WorkoutOverviewSummary: React.FC<WorkoutOverviewSummaryProps> = ({
  cycles,
  currentCycleId,
  currentWeek,
  weekData,
  swimTemplates,
  cycleProgress,
  onSelectCycle,
  onCreateCycle,
  onCloseCycleEarly,
  onReopenCycle,
  onSelectWeek,
  onSelectSessionFocus,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [carryOverLoads, setCarryOverLoads] = useState(true);

  const activeCycle = cycles.find((c) => c.id === currentCycleId);
  const activeCycleName = activeCycle?.name ?? cycleProgress.cycleName;
  const weekCode = currentWeek === 7 ? 'SC' : `S${currentWeek}`;
  const compactWeekStatus = cycleProgress.isClosed
    ? `${weekCode}/${cycleProgress.totalWeeks} · Chiuso`
    : cycleProgress.isDeloadWeek
    ? `${weekCode}/${cycleProgress.totalWeeks} · Scarico`
    : `${weekCode}/${cycleProgress.totalWeeks} · Carico`;

  const hybridItems = [
    {
      id: 'palestra1',
      title: 'Palestra 1',
      detail: 'Sessione A',
      done: weekData.palestra1Completed,
      activeStyle:
        'bg-gradient-to-br from-[#0F2442] to-[#0E1420] border-cyan-400/50 shadow-[0_0_20px_-8px_rgba(34,211,238,0.3)]',
      iconBg: 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/35',
      checkBg: 'bg-cyan-400 border-cyan-300 text-black',
      Icon: Dumbbell,
      action: () => onSelectSessionFocus('palestra1'),
    },
    {
      id: 'palestra2',
      title: 'Palestra 2',
      detail: 'Sessione B',
      done: weekData.palestra2Completed,
      activeStyle:
        'bg-gradient-to-br from-[#0D2B22] to-[#0E151B] border-emerald-400/50 shadow-[0_0_20px_-8px_rgba(16,185,129,0.3)]',
      iconBg: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35',
      checkBg: 'bg-emerald-400 border-emerald-300 text-black',
      Icon: Dumbbell,
      action: () => onSelectSessionFocus('palestra2'),
    },
    {
      id: 'nuotoIntenso',
      title: swimTemplates.nuotoIntensoTitle,
      detail:
        weekData.nuotoIntenso.timeSeconds > 0
          ? `52 vasche · ${formatSwimTime(weekData.nuotoIntenso.timeSeconds)}`
          : '52 vasche · 1.300m',
      done: weekData.nuotoIntenso.completed,
      activeStyle:
        'bg-gradient-to-br from-[#0B2838] to-[#0E1420] border-sky-400/50 shadow-[0_0_20px_-8px_rgba(56,189,248,0.3)]',
      iconBg: 'bg-sky-500/20 text-sky-300 border border-sky-400/35',
      checkBg: 'bg-sky-400 border-sky-300 text-black',
      Icon: Waves,
      action: () => onSelectSessionFocus('nuoto'),
    },
    {
      id: 'nuotoTecnico',
      title: swimTemplates.nuotoTecnicoTitle,
      detail: weekData.nuotoTecnico.completed
        ? '36 vasche · Fatto'
        : '36 vasche · Soft',
      done: weekData.nuotoTecnico.completed,
      activeStyle:
        'bg-gradient-to-br from-[#1B163C] to-[#0F1320] border-violet-400/50 shadow-[0_0_20px_-8px_rgba(167,139,250,0.3)]',
      iconBg: 'bg-violet-500/20 text-violet-300 border border-violet-400/35',
      checkBg: 'bg-violet-400 border-violet-300 text-black',
      Icon: Waves,
      action: () => onSelectSessionFocus('nuoto'),
    },
  ];

  const renderWeekButtons = () => (
    <div className="grid grid-cols-7 gap-1.5">
      {[1, 2, 3, 4, 5, 6, 7].map((w) => {
        const isActive = w === currentWeek;
        const isDeload = w === 7;
        const isAfterClose =
          cycleProgress.isClosed &&
          cycleProgress.closedAtWeek !== undefined &&
          w > cycleProgress.closedAtWeek;
        return (
          <button
            key={w}
            type="button"
            disabled={isAfterClose}
            onClick={() => onSelectWeek(w)}
            aria-label={
              isAfterClose
                ? `${isDeload ? 'Settimana 7 Scarico' : `Settimana ${w}`} non svolta (ciclo chiuso)`
                : isDeload
                ? 'Settimana 7 Scarico'
                : `Settimana ${w} Carico`
            }
            className={`min-h-[36px] rounded-lg font-mono-num text-xs font-bold border transition-all ${
              isAfterClose
                ? 'bg-[#0C0F17] text-[#495266] border-white/5 opacity-45 cursor-not-allowed'
                : isActive
                ? isDeload
                  ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-black border-amber-300'
                  : 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white border-blue-400'
                : isDeload
                ? 'bg-[#1D1812] text-amber-400 border-amber-500/30 hover:bg-amber-500/15'
                : 'bg-[#181C2B] text-[#A3ACBE] border-white/10 hover:text-white'
            }`}
          >
            {isDeload ? 'SC' : `S${w}`}
          </button>
        );
      })}
    </div>
  );

  return (
    <section
      aria-label="Riepilogo Ciclo e Settimana Ibrida"
      className="rounded-2xl bg-gradient-to-br from-[#111B33]/90 via-[#0E1422]/95 to-[#0B0E17] border border-cyan-500/25 p-3.5 sm:p-4 space-y-3 shadow-[0_8px_30px_-14px_rgba(6,182,212,0.2)]"
    >
      {/* Compact Top Bar (Always visible) */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="text-xs sm:text-sm font-bold text-white truncate">
            {activeCycleName}
          </span>
          <span
            className={`font-mono-num text-[11px] font-semibold px-2 py-0.5 rounded-md border shrink-0 ${
              cycleProgress.isClosed
                ? 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                : cycleProgress.isDeloadWeek
                ? 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                : 'bg-cyan-500/12 text-sky-300 border-cyan-400/30'
            }`}
          >
            {compactWeekStatus}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          aria-expanded={isExpanded}
          aria-controls="cycle-details-accordion"
          className="min-h-[36px] px-3 rounded-xl bg-[#161F34] hover:bg-[#1E2A45] border border-cyan-400/30 text-xs font-semibold text-cyan-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <span>Dettagli Ciclo</span>
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-cyan-300" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-cyan-300" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Closed State: Quick Week Selector Always Visible */}
      {!isExpanded && renderWeekButtons()}

      {/* Expanded State: Full Accordion Content */}
      {isExpanded && (
        <div
          id="cycle-details-accordion"
          className="pt-2.5 border-t border-white/10 space-y-3.5"
        >
          {/* 1. Cycle Selector + Nuovo Ciclo / Chiudi Ciclo (o Riapri) */}
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="cycle-select" className="sr-only">
              Seleziona ciclo di allenamento
            </label>
            <select
              id="cycle-select"
              value={currentCycleId}
              onChange={(e) => onSelectCycle(e.target.value)}
              className="min-h-[38px] w-full sm:w-auto sm:min-w-[220px] rounded-xl bg-[#1A2033] border border-white/12 px-3 py-1 text-xs sm:text-sm font-semibold text-white focus:outline-none focus:border-cyan-400 truncate"
            >
              {cycles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.closedAt ? `${c.name} (Chiuso)` : c.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onCreateCycle}
              aria-label="Crea nuovo ciclo 6+1 settimane"
              className="min-h-[38px] px-3 rounded-xl bg-[#1A2033] hover:bg-[#232A42] border border-white/12 text-xs font-medium text-[#D6DAE4] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              Nuovo Ciclo
            </button>

            {cycleProgress.isClosed ? (
              <button
                type="button"
                onClick={onReopenCycle}
                aria-label="Riapri ciclo chiuso"
                className="min-h-[38px] px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-xs font-medium text-amber-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Riapri Ciclo
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCloseModalOpen(true)}
                aria-label="Chiudi ciclo in anticipo"
                className="min-h-[38px] px-3 rounded-xl bg-[#1A1624] hover:bg-amber-500/15 border border-amber-500/30 text-xs font-medium text-amber-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                Chiudi Ciclo
              </button>
            )}
          </div>

          {/* 2. Week Status + Circular Progress Ring */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl bg-[#0B101C]/75 border border-white/8 p-3">
            <ProgressRing
              percent={cycleProgress.cyclePercent}
              size={64}
              strokeWidth={6}
              gradientId="cycleRingGrad"
              startColor={cycleProgress.isDeloadWeek ? '#F59E0B' : '#3B82F6'}
              endColor={cycleProgress.isDeloadWeek ? '#F97316' : '#06B6D4'}
              label={`Ciclo ${cycleProgress.completedWeeksCount}/${cycleProgress.totalWeeks} settimane`}
              sublabel={`${cycleProgress.totalHybridSessionsDone}/${cycleProgress.totalHybridSessionsPossible} sessioni ibride`}
            />

            <div className="flex sm:flex-col sm:items-end justify-between gap-1 text-xs">
              <span
                className={`font-semibold ${
                  cycleProgress.isClosed
                    ? 'text-amber-300'
                    : cycleProgress.isDeloadWeek
                    ? 'text-amber-400'
                    : 'text-sky-300'
                }`}
              >
                {cycleProgress.isClosed
                  ? `Ciclo chiuso · ${cycleProgress.closedAtWeek === 7 ? 'SC' : `S${cycleProgress.closedAtWeek}`}`
                  : cycleProgress.isDeloadWeek
                  ? 'Settimana 7 · Scarico (-20%)'
                  : `Settimana ${currentWeek} di 6 · Carico`}
              </span>
              <span className="text-[11px] text-[#A3ACBE] font-mono-num">
                {cycleProgress.isClosed
                  ? `Chiuso alla settimana ${cycleProgress.closedAtWeek === 7 ? 'SC' : `S${cycleProgress.closedAtWeek}`}`
                  : '6 Carico + 1 Scarico'}{' '}
                · <strong className="text-white">{weekCode}/{cycleProgress.totalWeeks}</strong>
              </span>
            </div>
          </div>

          {/* 3. Week Selector Bar S1..SC */}
          {renderWeekButtons()}

          {/* 4. 2x2 Interactive Session Grid (separated by subtle divider) */}
          <div className="border-t border-white/10 pt-3">
            <div className="grid grid-cols-2 gap-2">
              {hybridItems.map(
                ({ id, title, detail, done, activeStyle, iconBg, checkBg, Icon, action }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={action}
                    className={`text-left min-h-[54px] rounded-xl px-2.5 sm:px-3 py-2 border transition-all flex items-center justify-between gap-1.5 sm:gap-2 ${
                      done
                        ? activeStyle
                        : 'bg-[#0D0F16] border-white/8 hover:border-white/18'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}
                      >
                        <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] sm:text-xs font-semibold text-white truncate">
                          {title}
                        </div>
                        <div className="text-[10px] sm:text-[11px] text-[#A3ACBE] truncate font-mono-num">
                          {detail}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center shrink-0 border ${
                        done
                          ? checkBg
                          : 'bg-transparent border-white/15 text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[2.5]" />
                    </div>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Conferma Chiusura Anticipata Ciclo */}
      {closeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="close-cycle-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#0E1320] border border-amber-400/35 p-5 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-300 flex items-center justify-center shrink-0">
                  <Flag className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="close-cycle-modal-title"
                    className="text-base font-bold text-white"
                  >
                    Chiudi ciclo in anticipo
                  </h3>
                  <p className="text-xs text-[#A3ACBE]">
                    {cycleProgress.cycleName} · fino a{' '}
                    {currentWeek === 7 ? 'SC' : `Settimana ${currentWeek}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCloseModalOpen(false)}
                aria-label="Annulla chiusura ciclo"
                className="w-8 h-8 rounded-lg bg-[#182033] hover:bg-[#232D47] text-[#A3ACBE] hover:text-white flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[#CBD5E1]">
              Il ciclo si chiuderà definitivamente alla{' '}
              <span className="font-semibold text-white">
                {currentWeek === 7 ? 'Settimana 7' : `Settimana ${currentWeek}`}
              </span>{' '}
              senza alcuna settimana di scarico aggiuntiva (durata totale:{' '}
              <span className="font-semibold text-white">
                {currentWeek} {currentWeek === 1 ? 'settimana' : 'settimane'}
              </span>
              ). Tutti gli allenamenti, i carichi e i tempi nuoto registrati verranno mantenuti nello storico e nei grafici.
            </p>

            <div className="rounded-xl bg-cyan-500/10 border border-cyan-400/30 px-3 py-2.5 text-xs text-cyan-200 flex items-start gap-2">
              <Check className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <span className="font-semibold text-white">Backup automatico attivo:</span>{' '}
                appena chiudi il ciclo verrà scaricato il file JSON completo e salvato in Archivio.
              </span>
            </div>

            <label className="flex items-center gap-2.5 rounded-xl bg-[#090C13] border border-white/10 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={carryOverLoads}
                onChange={(e) => setCarryOverLoads(e.target.checked)}
                className="w-4 h-4 rounded accent-cyan-400"
              />
              <span className="text-xs text-[#E2E8F0]">
                Mantieni gli ultimi carichi e note nel nuovo ciclo
              </span>
            </label>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setCloseModalOpen(false);
                  onCloseCycleEarly(true, carryOverLoads);
                }}
                className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 hover:opacity-95 text-black text-xs sm:text-sm font-bold px-4"
              >
                Chiudi e Avvia Nuovo Ciclo
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCloseModalOpen(false);
                    onCloseCycleEarly(false, false);
                  }}
                  className="min-h-[40px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-xs font-semibold text-amber-200 px-3"
                >
                  Solo Chiudi Ciclo
                </button>
                <button
                  type="button"
                  onClick={() => setCloseModalOpen(false)}
                  className="min-h-[40px] rounded-xl bg-[#182033] hover:bg-[#222C45] border border-white/10 text-xs font-semibold text-[#CBD5E1] px-3"
                >
                  Annulla
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

interface DailyNutritionOverviewCardProps {
  nutritionSummary: DailyNutritionSummary;
  dayType: 'ON' | 'OFF';
}

export const DailyNutritionOverviewCard: React.FC<DailyNutritionOverviewCardProps> = ({
  nutritionSummary,
  dayType,
}) => {
  const dailyScorePct = Math.round(
    Math.min(100, nutritionSummary.proteinPercent) * 0.6 +
      Math.min(100, nutritionSummary.kcalPercent) * 0.4
  );

  return (
    <section
      aria-label="Progresso Giornaliero Nutrizione"
      className="rounded-2xl bg-gradient-to-br from-[#0F241D] via-[#12171D] to-[#101218] border border-emerald-500/25 p-4 sm:p-5"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
            Progresso Giornaliero · Giorno {dayType}
          </div>
          <ProgressRing
            percent={dailyScorePct}
            gradientId="dailyRingGrad"
            startColor="#10B981"
            endColor="#38BDF8"
            label={`${nutritionSummary.protein}g / ${nutritionSummary.proteinTarget}g Proteine`}
            sublabel={`${nutritionSummary.kcal} / ${nutritionSummary.kcalTarget} kcal`}
          />
        </div>

        <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-xl bg-[#0B0E14]/70 border border-emerald-500/20 p-3 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#A3ACBE]">
                Proteine ({nutritionSummary.proteinMin}–{nutritionSummary.proteinMax}g)
              </span>
              <span className="font-mono-num font-semibold text-emerald-400">
                {nutritionSummary.proteinPercent}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#1C232D] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300"
                style={{ width: `${nutritionSummary.proteinPercent}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#0B0E14]/70 border border-orange-500/20 p-3 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#A3ACBE]">Calorie</span>
              <span className="font-mono-num font-semibold text-orange-400">
                {nutritionSummary.kcalPercent}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-[#1C232D] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-300"
                style={{ width: `${nutritionSummary.kcalPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

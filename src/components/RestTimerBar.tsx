import React from 'react';
import { Play, Pause, RotateCcw, Timer, X } from 'lucide-react';

export interface RestTimerState {
  activeExerciseId: string | null;
  activeLabel: string;
  durationSec: number;
  remainingSec: number;
  isRunning: boolean;
  justFinished: boolean;
}

interface RestTimerBarProps {
  timer: RestTimerState;
  onSelectPreset: (sec: number) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onAdd15Sec: () => void;
}

export const RestTimerBar: React.FC<RestTimerBarProps> = ({
  timer,
  onSelectPreset,
  onToggleRun,
  onReset,
  onAdd15Sec,
}) => {
  const mm = String(Math.floor(timer.remainingSec / 60)).padStart(2, '0');
  const ss = String(timer.remainingSec % 60).padStart(2, '0');
  const pct =
    timer.durationSec > 0
      ? Math.round((timer.remainingSec / timer.durationSec) * 100)
      : 0;

  const ringSize = 54;
  const stroke = 4.5;
  const r = (ringSize - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (pct / 100) * circ;

  return (
    <section
      aria-label="Timer di Recupero"
      className={`rounded-2xl border p-4 sm:p-5 backdrop-blur-md transition-all ${
        timer.justFinished
          ? 'bg-gradient-to-r from-[#0C2A22]/95 via-[#0F1D20]/95 to-[#0B1018] border-emerald-400/65 shadow-[0_0_28px_-6px_rgba(16,185,129,0.45)]'
          : timer.isRunning
          ? 'bg-gradient-to-r from-[#0B1F3E]/95 via-[#101A30]/95 to-[#0B101A] border-cyan-400/65 shadow-[0_0_32px_-6px_rgba(34,211,238,0.42)]'
          : 'bg-gradient-to-r from-[#11192E]/95 via-[#0F1524]/95 to-[#0B0E17] border-cyan-500/25 shadow-[0_10px_28px_-14px_rgba(6,182,212,0.28)]'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Prominent Timer Readout + Circular Progress Ring */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="relative shrink-0" style={{ width: ringSize, height: ringSize }}>
              <svg width={ringSize} height={ringSize} className="-rotate-90" aria-hidden="true">
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={r}
                  fill="#0B1324"
                  stroke="#1B2840"
                  strokeWidth={stroke}
                />
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={r}
                  fill="transparent"
                  stroke={timer.justFinished ? '#10B981' : '#22D3EE'}
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <Timer
                  className={`w-5 h-5 ${
                    timer.justFinished
                      ? 'text-emerald-300'
                      : timer.isRunning
                      ? 'text-cyan-300'
                      : 'text-sky-400'
                  }`}
                  aria-hidden="true"
                />
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-cyan-200/85 truncate">
                  {timer.activeLabel}
                </span>
                {timer.isRunning && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    Attivo
                  </span>
                )}
                {timer.justFinished && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Pronto!
                  </span>
                )}
              </div>
              <div className="font-mono-num text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight mt-0.5">
                {mm}:{ss}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onAdd15Sec}
            className="sm:hidden min-h-[42px] px-3.5 rounded-xl bg-[#182238] border border-cyan-400/25 font-mono-num text-xs font-bold text-cyan-300 shrink-0"
          >
            +15s
          </button>
        </div>

        {/* Presets & Main Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="grid grid-cols-4 gap-1.5 flex-1 sm:flex-none">
            {[60, 90, 120, 180].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => onSelectPreset(sec)}
                className={`min-h-[42px] px-3 sm:px-3.5 rounded-xl font-mono-num text-xs font-bold border transition-all ${
                  timer.durationSec === sec && timer.isRunning
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-cyan-300/70 shadow-sm'
                    : 'bg-[#171E30] text-[#D6DAE4] border-white/10 hover:bg-[#202942]'
                }`}
              >
                {sec >= 60 ? `${sec / 60}m` : `${sec}s`}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onAdd15Sec}
              className="hidden sm:inline-flex min-h-[44px] px-3.5 rounded-xl bg-[#171E30] hover:bg-[#202942] border border-white/10 font-mono-num text-xs font-bold text-cyan-300 items-center"
            >
              +15s
            </button>

            <button
              type="button"
              onClick={onToggleRun}
              aria-label={timer.isRunning ? 'Metti in pausa timer' : 'Avvia timer recupero'}
              className={`flex-1 sm:flex-none min-h-[44px] px-5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 transition-all ${
                timer.isRunning
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-400/45'
                  : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white shadow-md shadow-cyan-500/20'
              }`}
            >
              {timer.isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {timer.isRunning ? 'Pausa' : 'Avvia'}
            </button>

            <button
              type="button"
              onClick={onReset}
              aria-label="Azzera timer recupero"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#171E30] hover:bg-[#202942] border border-white/10 text-[#D6DAE4]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Prominent Progress Bar */}
      <div className="mt-3.5 h-2 w-full rounded-full bg-[#172136] overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            timer.justFinished
              ? 'bg-emerald-400'
              : 'bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </section>
  );
};

interface PinnedBottomTimerBarProps {
  timer: RestTimerState;
  onToggleRun: () => void;
  onReset: () => void;
  onAdd15Sec: () => void;
  onDismiss: () => void;
}

export const PinnedBottomTimerBar: React.FC<PinnedBottomTimerBarProps> = ({
  timer,
  onToggleRun,
  onReset,
  onAdd15Sec,
  onDismiss,
}) => {
  const mm = String(Math.floor(timer.remainingSec / 60)).padStart(2, '0');
  const ss = String(timer.remainingSec % 60).padStart(2, '0');
  const pct =
    timer.durationSec > 0
      ? Math.round((timer.remainingSec / timer.durationSec) * 100)
      : 0;

  return (
    <aside
      aria-label="Barra timer recupero fissata in basso"
      className={`fixed bottom-[68px] left-2 right-2 md:bottom-4 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-[min(640px,calc(100vw-2rem))] z-40 rounded-2xl border overflow-hidden backdrop-blur-xl transition-all ${
        timer.justFinished
          ? 'bg-[#081F1A]/95 border-emerald-400/70 shadow-[0_8px_32px_rgba(16,185,129,0.35)]'
          : 'bg-[#081224]/95 border-cyan-400/60 shadow-[0_8px_32px_rgba(6,182,212,0.32)]'
      }`}
    >
      {/* Top progress strip */}
      <div className="h-1 w-full bg-[#152238]">
        <div
          className={`h-full transition-all duration-300 ${
            timer.justFinished
              ? 'bg-emerald-400'
              : 'bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="px-3 py-2.5 sm:px-4 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
              timer.justFinished
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                : 'bg-cyan-500/20 border-cyan-400/45 text-cyan-300'
            }`}
          >
            <Timer className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-white leading-none">
              {mm}:{ss}
            </div>
            <div className="text-[11px] font-medium text-cyan-200/85 truncate mt-0.5">
              {timer.justFinished ? 'Recupero completato!' : timer.activeLabel}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onAdd15Sec}
            className="min-h-[38px] px-2.5 rounded-xl bg-[#132038] hover:bg-[#1B2C4B] border border-white/10 font-mono-num text-xs font-bold text-cyan-300"
          >
            +15s
          </button>

          <button
            type="button"
            onClick={onToggleRun}
            aria-label={timer.isRunning ? 'Pausa timer fissato' : 'Riprendi timer fissato'}
            className={`min-h-[38px] min-w-[38px] px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors ${
              timer.isRunning
                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/45'
                : 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white'
            }`}
          >
            {timer.isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span className="hidden sm:inline">{timer.isRunning ? 'Pausa' : 'Avvia'}</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            aria-label="Azzera timer fissato"
            className="min-h-[38px] min-w-[38px] rounded-xl bg-[#132038] hover:bg-[#1B2C4B] border border-white/10 text-[#D6DAE4] flex items-center justify-center"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Chiudi barra timer"
            className="min-h-[38px] min-w-[36px] rounded-xl bg-white/5 hover:bg-white/12 text-[#A3ACBE] hover:text-white flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};

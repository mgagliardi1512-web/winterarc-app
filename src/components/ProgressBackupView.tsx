import React, { useRef, useState } from 'react';
import {
  Scale,
  Download,
  Upload,
  RotateCcw,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Archive,
  Pencil,
} from 'lucide-react';
import {
  BodyWeightEntry,
  CycleCloseBackupRecord,
  DailyNutritionLog,
} from '../types/tracker';
import { calculateWeightTrendStats } from '../utils/calculations';

interface ProgressBackupViewProps {
  profile: {
    heightCm: number;
    startWeightKg: number;
    targetWeightMinKg: number;
    targetWeightMaxKg: number;
  };
  weightHistory: BodyWeightEntry[];
  nutritionLogs: Record<string, DailyNutritionLog>;
  cycleBackups: CycleCloseBackupRecord[];
  onAddWeightEntry: (entry: Omit<BodyWeightEntry, 'id'>) => void;
  onDeleteWeightEntry: (id: string) => void;
  onExportBackup: () => void;
  onDownloadCycleBackup: (record: CycleCloseBackupRecord) => void;
  onImportBackup: (jsonText: string) => { ok: boolean; message: string };
  onResetDefaults: () => void;
  onOpenScheduleEditor: (initialSession?: 'palestra1' | 'palestra2' | 'nuoto') => void;
}

export const ProgressBackupView: React.FC<ProgressBackupViewProps> = ({
  profile,
  weightHistory,
  nutritionLogs,
  cycleBackups,
  onAddWeightEntry,
  onDeleteWeightEntry,
  onExportBackup,
  onDownloadCycleBackup,
  onImportBackup,
  onResetDefaults,
  onOpenScheduleEditor,
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [dateInput, setDateInput] = useState(todayIso);
  const [weightInput, setWeightInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [weightError, setWeightError] = useState<string | null>(null);

  const [backupFeedback, setBackupFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stats = calculateWeightTrendStats(weightHistory, nutritionLogs);

  const handleAddWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weightInput);
    if (!dateInput || Number.isNaN(w) || w < 40 || w > 200) {
      setWeightError('Inserisci un peso valido (tra 40 e 200 kg).');
      return;
    }
    setWeightError(null);
    onAddWeightEntry({
      date: dateInput,
      weightKg: Math.round(w * 10) / 10,
      note: noteInput.trim() || undefined,
    });
    setWeightInput('');
    setNoteInput('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = onImportBackup(text);
      setBackupFeedback({
        type: res.ok ? 'success' : 'error',
        text: res.message,
      });
    } catch {
      setBackupFeedback({
        type: 'error',
        text: 'Errore nella lettura del file selezionato.',
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-gradient-to-br from-[#10201C] via-[#12161E] to-[#101218] border border-emerald-500/20 p-4">
          <div className="text-xs text-emerald-200/80">Peso Attuale</div>
          <div className="font-mono-num text-2xl font-bold text-white mt-1">
            {stats.latestWeightKg !== null ? `${stats.latestWeightKg.toFixed(1)} kg` : '—'}
          </div>
          <div className="text-xs text-[#9BA1B0] mt-1">
            Obiettivo: {profile.targetWeightMinKg}–{profile.targetWeightMaxKg} kg
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#171625] via-[#12151E] to-[#101218] border border-violet-500/20 p-4">
          <div className="text-xs text-violet-200/80">Variazione Storica</div>
          <div
            className={`font-mono-num text-2xl font-bold mt-1 ${
              stats.deltaTotalKg !== null && stats.deltaTotalKg <= 0
                ? 'text-emerald-400'
                : 'text-amber-400'
            }`}
          >
            {stats.deltaTotalKg !== null
              ? `${stats.deltaTotalKg > 0 ? '+' : ''}${stats.deltaTotalKg.toFixed(1)} kg`
              : '—'}
          </div>
          <div className="text-xs text-[#9BA1B0] mt-1">
            Altezza riferimento: {profile.heightCm} cm
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#0F1E2A] via-[#12151E] to-[#101218] border border-sky-500/20 p-4">
          <div className="text-xs text-sky-200/80">Media Calorie (Log)</div>
          <div className="font-mono-num text-2xl font-bold text-sky-400 mt-1">
            {stats.averageCaloriesAllLogs !== null
              ? `${stats.averageCaloriesAllLogs} kcal`
              : '—'}
          </div>
          <div className="text-xs text-[#9BA1B0] mt-1">
            Storico pesate registrate: {weightHistory.length}
          </div>
        </div>
      </div>

      {/* Log Weight + History + Backup JSON */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Weight Form & List */}
        <section
          aria-labelledby="archivio-weight-heading"
          className="lg:col-span-7 rounded-2xl bg-gradient-to-br from-[#131722] to-[#101218] border border-white/10 p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="archivio-weight-heading"
              className="text-sm sm:text-base font-bold text-white flex items-center gap-2"
            >
              <Scale className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              Registro Peso Corporeo
            </h2>
            <span className="text-xs text-[#9BA1B0]">I grafici mensili sono in Statistiche</span>
          </div>

          <form onSubmit={handleAddWeight} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-4">
              <label htmlFor="weight-date" className="block text-xs text-[#9BA1B0] mb-1">
                Data
              </label>
              <input
                id="weight-date"
                type="date"
                value={dateInput}
                onChange={(e) => setDateInput(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#0D0F14] border border-white/10 px-3 font-mono-num text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="weight-kg" className="block text-xs text-[#9BA1B0] mb-1">
                Peso (kg)
              </label>
              <input
                id="weight-kg"
                type="number"
                step="0.1"
                placeholder="87.6"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[#0D0F14] border border-white/10 px-3 font-mono-num text-sm font-bold text-white placeholder-[#687082] focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="sm:col-span-5 flex items-end gap-2">
              <div className="flex-1">
                <label htmlFor="weight-note" className="block text-xs text-[#9BA1B0] mb-1">
                  Nota
                </label>
                <input
                  id="weight-note"
                  type="text"
                  placeholder="A digiuno..."
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-[#0D0F14] border border-white/10 px-3 text-sm text-white placeholder-[#687082] focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="submit"
                aria-label="Aggiungi misurazione peso"
                className="min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:brightness-110 text-black text-sm font-bold inline-flex items-center gap-1 shrink-0 transition-all"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Salva
              </button>
            </div>
          </form>

          {weightError && (
            <p className="text-xs text-red-400" role="alert">
              {weightError}
            </p>
          )}

          <ul className="divide-y divide-white/6 max-h-64 overflow-y-auto">
            {[...weightHistory]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((entry) => (
                <li
                  key={entry.id}
                  className="py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-mono-num text-sm font-bold text-white">
                      {entry.weightKg.toFixed(1)} kg{' '}
                      <span className="text-xs font-normal text-[#9BA1B0]">· {entry.date}</span>
                    </div>
                    {entry.note && (
                      <div className="text-xs text-[#9BA1B0] truncate">{entry.note}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteWeightEntry(entry.id)}
                    aria-label={`Elimina peso del ${entry.date}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#9BA1B0] hover:text-red-400 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
          </ul>
        </section>

        {/* Backup & Export/Import JSON inside Archivio */}
        <section
          aria-labelledby="archivio-backup-heading"
          className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#161526] via-[#121520] to-[#101218] border border-violet-500/20 p-4 sm:p-5 flex flex-col justify-start gap-5"
        >
          <div className="space-y-2">
            <h2
              id="archivio-backup-heading"
              className="text-sm sm:text-base font-bold text-white flex items-center gap-2"
            >
              <Archive className="w-4 h-4 text-violet-400" aria-hidden="true" />
              Backup & Archiviazione Dati
            </h2>
            <p className="text-xs text-[#9BA1B0] leading-relaxed">
              Tutti i dati (cicli 6+1, schede personalizzate, tempi nuoto, nutrizione, preferiti e storico peso) vengono salvati in locale nel browser ed esportati in un unico file JSON.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                onExportBackup();
                setBackupFeedback({
                  type: 'success',
                  text: 'File di backup JSON esportato correttamente.',
                });
              }}
              className="w-full min-h-[48px] px-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-500 hover:brightness-110 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all shadow-lg shadow-violet-500/20"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Esporta Backup Completo (.json)
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Seleziona file di backup JSON da importare"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#181B24] hover:bg-[#222633] border border-white/10 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Upload className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              Importa Backup da File (.json)
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[42px] px-4 rounded-xl bg-transparent hover:bg-red-500/10 border border-white/8 text-xs font-medium text-[#9BA1B0] hover:text-red-400 inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Ripristina Dati Predefiniti
              </button>
            ) : (
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3 space-y-2">
                <p className="text-xs text-red-300">
                  Confermi il ripristino dei dati iniziali? Esporta prima un backup se vuoi salvare lo storico.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDefaults();
                      setConfirmReset(false);
                      setBackupFeedback({
                        type: 'success',
                        text: 'Dati iniziali ripristinati.',
                      });
                    }}
                    className="flex-1 min-h-[38px] rounded-lg bg-red-600 text-white text-xs font-bold"
                  >
                    Conferma Ripristino
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 min-h-[38px] rounded-lg bg-[#181B24] text-white text-xs"
                  >
                    Annulla
                  </button>
                </div>
              </div>
            )}

            {backupFeedback && (
              <div
                role="status"
                className={`rounded-xl px-3 py-2 text-xs flex items-center gap-2 ${
                  backupFeedback.type === 'success'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-red-500/15 text-red-300 border border-red-500/30'
                }`}
              >
                {backupFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{backupFeedback.text}</span>
              </div>
            )}
          </div>

          <div className="border-t border-white/10 pt-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-violet-200/85">
                Backup Automatici Fine Ciclo
              </h3>
              <span className="font-mono-num text-[11px] text-[#9BA1B0]">
                {cycleBackups.length}
              </span>
            </div>

            {cycleBackups.length === 0 ? (
              <p className="text-xs text-[#9BA1B0]">
                Ogni volta che chiudi un ciclo viene scaricato un JSON automatico e salvato qui per sicurezza.
              </p>
            ) : (
              <ul className="space-y-2 max-h-48 overflow-y-auto">
                {cycleBackups.map((rec) => (
                  <li
                    key={rec.id}
                    className="rounded-xl bg-[#0D1018] border border-white/8 px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {rec.cycleName} ·{' '}
                        <span className="font-mono-num text-cyan-300">
                          {rec.closedAtWeek === 7 ? 'SC' : `S${rec.closedAtWeek}`}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono-num text-[#9BA1B0] truncate">
                        {rec.closedAt}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDownloadCycleBackup(rec)}
                      aria-label={`Scarica backup automatico ${rec.cycleName}`}
                      className="min-h-[34px] px-2.5 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/35 text-[11px] font-semibold text-violet-200 inline-flex items-center gap-1 shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Scarica
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Bottom Section: Schedule Editor moved from main workout page */}
      <section
        aria-labelledby="archivio-schedule-heading"
        className="rounded-2xl bg-gradient-to-r from-[#11192D] via-[#101522] to-[#0D1018] border border-cyan-500/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div className="space-y-1">
          <h2
            id="archivio-schedule-heading"
            className="text-sm sm:text-base font-bold text-white flex items-center gap-2"
          >
            <Pencil className="w-4 h-4 text-cyan-400" aria-hidden="true" />
            Personalizzazione Scheda Allenamento
          </h2>
          <p className="text-xs text-[#9BA1B0]">
            Modifica esercizi, serie, ripetizioni, recuperi, incrementi di carico e sessioni nuoto mantenendo intatto lo storico.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenScheduleEditor('palestra1')}
          className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-[#162035] to-[#121827] hover:from-[#1D2B47] hover:to-[#182034] border border-cyan-400/35 text-xs sm:text-sm font-semibold text-cyan-200 inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-all"
        >
          <Pencil className="w-4 h-4 text-cyan-400" aria-hidden="true" />
          Modifica Scheda
        </button>
      </section>
    </div>
  );
};

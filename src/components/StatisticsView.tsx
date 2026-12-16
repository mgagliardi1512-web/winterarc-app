import React, { useMemo, useState } from 'react';
import { Dumbbell, Waves, Scale, Calendar } from 'lucide-react';
import {
  BodyWeightEntry,
  DailyNutritionLog,
  ExerciseDefinition,
  SwimHistoryEntry,
  SwimTemplateConfig,
  TrainingCycle,
} from '../types/tracker';
import {
  calculateExerciseWeeklySeries,
  calculateMonthlyWeightData,
  calculateSwimHistorySeries,
  formatSwimTime,
  formatSwimTimeApostrophe,
} from '../utils/calculations';

interface StatisticsViewProps {
  cycles: TrainingCycle[];
  currentCycleId: string;
  currentWeek: number;
  catalog: ExerciseDefinition[];
  swimTemplates: SwimTemplateConfig;
  swimHistory?: SwimHistoryEntry[];
  weightHistory: BodyWeightEntry[];
  nutritionLogs: Record<string, DailyNutritionLog>;
  profile: {
    heightCm: number;
    startWeightKg: number;
    targetWeightMinKg: number;
    targetWeightMaxKg: number;
  };
}

export const StatisticsView: React.FC<StatisticsViewProps> = ({
  cycles,
  currentCycleId,
  currentWeek,
  catalog,
  swimTemplates,
  swimHistory,
  weightHistory,
  nutritionLogs,
  profile,
}) => {
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>('ALL_VOLUME');
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');

  const p1Exercises = useMemo(
    () => catalog.filter((e) => e.session === 'palestra1'),
    [catalog]
  );
  const p2Exercises = useMemo(
    () => catalog.filter((e) => e.session === 'palestra2'),
    [catalog]
  );

  const gymSeries = useMemo(
    () =>
      calculateExerciseWeeklySeries(
        cycles,
        selectedExerciseId,
        catalog,
        currentCycleId,
        currentWeek
      ),
    [cycles, selectedExerciseId, catalog, currentCycleId, currentWeek]
  );

  const swimSeries = useMemo(
    () => calculateSwimHistorySeries(swimHistory, cycles),
    [swimHistory, cycles]
  );

  const monthlyWeight = useMemo(
    () => calculateMonthlyWeightData(weightHistory, nutritionLogs, selectedMonth),
    [weightHistory, nutritionLogs, selectedMonth]
  );

  // Chart 1: Gym Weekly Progression Geometry
  const gW = 600;
  const gH = 196;
  const gPadL = 50;
  const gPadR = 24;
  const gPadT = 28;
  const gPadB = 30;
  const gPlotW = gW - gPadL - gPadR;
  const gPlotH = gH - gPadT - gPadB;
  const gInset = 22;

  const gVals = gymSeries.points.map((p) => p.value);
  const gRawMin = gVals.length ? Math.min(...gVals) : 0;
  const gRawMax = gVals.length ? Math.max(...gVals) : 100;
  const gMin = Math.max(0, gRawMin - Math.max(5, Math.round((gRawMax - gRawMin) * 0.25) || 10));
  const gMax = gRawMax + Math.max(5, Math.round((gRawMax - gRawMin) * 0.25) || 10);
  const gSpan = Math.max(5, gMax - gMin);

  const gxFor = (idx: number) =>
    gymSeries.points.length <= 1
      ? gPadL + gPlotW / 2
      : gPadL + gInset + (idx / (gymSeries.points.length - 1)) * (gPlotW - gInset * 2);
  const gyFor = (v: number) => gPadT + ((gMax - v) / gSpan) * gPlotH;

  const gymLinePath = gymSeries.points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${gxFor(idx).toFixed(1)} ${gyFor(p.value).toFixed(1)}`)
    .join(' ');
  const gymAreaPath =
    gymSeries.points.length > 1
      ? `${gymLinePath} L ${gxFor(gymSeries.points.length - 1).toFixed(1)} ${(gPadT + gPlotH).toFixed(1)} L ${gxFor(0).toFixed(1)} ${(gPadT + gPlotH).toFixed(1)} Z`
      : '';

  // Chart 2: Swim Weekly Times Geometry (lower time = higher/better visually or standard axis with mm:ss)
  const sW = 540;
  const sH = 190;
  const sPadL = 48;
  const sPadR = 22;
  const sPadT = 26;
  const sPadB = 30;
  const sPlotW = sW - sPadL - sPadR;
  const sPlotH = sH - sPadT - sPadB;
  const sInset = 24;

  const swimSecs: number[] = [];
  swimSeries.points.forEach((p) => {
    if (p.intenseSec) swimSecs.push(p.intenseSec);
  });
  const sMin = swimSecs.length ? Math.max(60, Math.min(...swimSecs) - 90) : 1200;
  const sMax = swimSecs.length ? Math.max(...swimSecs) + 90 : 2400;
  const sSpan = Math.max(120, sMax - sMin);

  const sxFor = (idx: number) =>
    swimSeries.points.length <= 1
      ? sPadL + sPlotW / 2
      : sPadL + sInset + (idx / (swimSeries.points.length - 1)) * (sPlotW - sInset * 2);
  const syFor = (sec: number) => sPadT + ((sMax - sec) / sSpan) * sPlotH;

  const buildSwimPath = () => {
    const valid = swimSeries.points
      .map((p, idx) => ({ idx, val: p.intenseSec }))
      .filter((item): item is { idx: number; val: number } => item.val !== null);
    if (valid.length < 2) return '';
    return valid
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sxFor(pt.idx).toFixed(1)} ${syFor(pt.val).toFixed(1)}`)
      .join(' ');
  };

  // Chart 3: Monthly Body Weight Geometry
  const wPoints = monthlyWeight.filteredStats.points;
  const wW = 540;
  const wH = 196;
  const wPadL = 46;
  const wPadR = 46;
  const wPadT = 28;
  const wPadB = 30;
  const wPlotW = wW - wPadL - wPadR;
  const wPlotH = wH - wPadT - wPadB;
  const wInset = 20;

  const wVals = wPoints.map((p) => p.weightKg);
  const wMin = Math.min(profile.targetWeightMinKg - 1, ...(wVals.length ? wVals : [80])) - 0.4;
  const wMax = Math.max(profile.targetWeightMaxKg + 2, ...(wVals.length ? wVals : [90])) + 0.8;
  const wSpan = Math.max(2, wMax - wMin);

  const kVals = wPoints.map((p) => p.avgKcal7d ?? 2500);
  const kMin = Math.min(1800, ...(kVals.length ? kVals : [2200]));
  const kMax = Math.max(3000, ...(kVals.length ? kVals : [2800]));
  const kSpan = Math.max(400, kMax - kMin);

  const wxFor = (idx: number) =>
    wPoints.length <= 1
      ? wPadL + wPlotW / 2
      : wPadL + wInset + (idx / (wPoints.length - 1)) * (wPlotW - wInset * 2);
  const wyWeight = (w: number) => wPadT + ((wMax - w) / wSpan) * wPlotH;
  const wyKcal = (k: number) => wPadT + ((kMax - k) / kSpan) * wPlotH;
  const weightPath = wPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${wxFor(idx).toFixed(1)} ${wyWeight(p.weightKg).toFixed(1)}`)
    .join(' ');
  const targetTop = wyWeight(profile.targetWeightMaxKg);
  const targetH = Math.max(4, wyWeight(profile.targetWeightMinKg) - targetTop);

  const selectedExerciseObj = catalog.find((e) => e.id === selectedExerciseId);

  return (
    <div className="space-y-4">
      {/* 1. COMPACT WEEKLY GYM PROGRESSION CHART (SINGLE EXERCISE OR TOTAL WORKOUT) */}
      <section
        aria-labelledby="gym-stats-heading"
        className="rounded-2xl bg-gradient-to-br from-[#0F1B33]/95 via-[#0E1422]/95 to-[#0B0E17] border border-cyan-500/25 p-4 sm:p-5 space-y-3.5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2
              id="gym-stats-heading"
              className="text-base font-bold text-white flex items-center gap-2"
            >
              <Dumbbell className="w-4 h-4 text-cyan-400" aria-hidden="true" />
              Miglioramento Settimanale Carichi
            </h2>
            <p className="text-xs text-[#A8B3C7]">
              {gymSeries.mode === 'ALL_VOLUME'
                ? 'Tonnellaggio totale allenamento (kg × rep completate) settimana per settimana'
                : `${selectedExerciseObj?.name ?? ''} · Carico settimanale (${selectedExerciseObj?.repRange ?? ''})`}
            </p>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <label htmlFor="stats-exercise-select" className="sr-only">
              Seleziona esercizio o volume totale
            </label>
            <select
              id="stats-exercise-select"
              value={selectedExerciseId}
              onChange={(e) => setSelectedExerciseId(e.target.value)}
              className="w-full sm:w-72 min-h-[42px] rounded-xl bg-[#131C30] border border-cyan-400/35 px-3 text-xs sm:text-sm font-semibold text-white focus:outline-none focus:border-cyan-300"
            >
              <option value="ALL_VOLUME">Totale Allenamento (Volume kg × rep)</option>
              <optgroup label="Palestra 1">
                {p1Exercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({ex.repRange})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Palestra 2">
                {p2Exercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({ex.repRange})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
        </div>

        {/* Compact Metric Summary Row */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#090D16] border border-white/8 px-3 py-2">
            <div className="text-[11px] text-[#8E98AD]">Partenza</div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-white">
              {gymSeries.startValue !== null ? `${gymSeries.startValue} kg` : '—'}
            </div>
          </div>
          <div className="rounded-xl bg-[#090D16] border border-white/8 px-3 py-2">
            <div className="text-[11px] text-[#8E98AD]">Attuale</div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-cyan-300">
              {gymSeries.latestValue !== null ? `${gymSeries.latestValue} kg` : '—'}
            </div>
          </div>
          <div className="rounded-xl bg-[#090D16] border border-white/8 px-3 py-2">
            <div className="text-[11px] text-[#8E98AD]">Delta Storico</div>
            <div
              className={`font-mono-num text-sm sm:text-base font-bold ${
                (gymSeries.deltaValue ?? 0) >= 0 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {gymSeries.deltaValue !== null
                ? `${gymSeries.deltaValue > 0 ? '+' : ''}${gymSeries.deltaValue} kg`
                : '—'}
            </div>
          </div>
        </div>

        {gymSeries.points.length === 0 ? (
          <div className="rounded-xl bg-[#090C13] border border-dashed border-white/10 p-6 text-center text-xs text-[#9BA1B0]">
            Completa almeno una serie per visualizzare il grafico settimanale.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${gW} ${gH}`}
              className="w-full min-w-[420px] h-auto rounded-xl bg-[#080B12] border border-white/8"
              role="img"
              aria-label="Grafico miglioramento settimanale carichi"
            >
              <defs>
                <linearGradient id="gymAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#22D3EE" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((r) => {
                const y = gPadT + r * gPlotH;
                const val = Math.round(gMax - r * gSpan);
                return (
                  <g key={r}>
                    <line
                      x1={gPadL}
                      y1={y}
                      x2={gW - gPadR}
                      y2={y}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="3 3"
                    />
                    <text x={gPadL - 6} y={y + 3} textAnchor="end" fill="#8B92A5" fontSize="9.5">
                      {val}
                    </text>
                  </g>
                );
              })}

              {gymAreaPath && <path d={gymAreaPath} fill="url(#gymAreaGrad)" />}
              {gymSeries.points.length > 1 && (
                <path
                  d={gymLinePath}
                  fill="none"
                  stroke="#22D3EE"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {gymSeries.points.map((pt, idx) => {
                const x = gxFor(idx);
                const y = gyFor(pt.value);
                return (
                  <g key={`${pt.label}-${idx}`}>
                    <circle
                      cx={x}
                      cy={y}
                      r="4.5"
                      fill={pt.isDeload ? '#F59E0B' : '#22D3EE'}
                      stroke="#080B12"
                      strokeWidth="1.5"
                    />
                    <text
                      x={x}
                      y={y - 9}
                      textAnchor="middle"
                      fill="#F4F5F7"
                      fontSize="9.5"
                      fontWeight="700"
                    >
                      {pt.value}
                    </text>
                    <text
                      x={x}
                      y={gH - 10}
                      textAnchor="middle"
                      fill={pt.isDeload ? '#FBBF24' : '#8B92A5'}
                      fontSize="9"
                      fontWeight="600"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </section>

      {/* 2 & 3: SWIM PROGRESSION + MONTHLY WEIGHT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Swim Chart */}
        <section
          aria-labelledby="swim-stats-heading"
          className="rounded-2xl bg-gradient-to-br from-[#0B1F2E]/95 via-[#0E1422]/95 to-[#0B0E17] border border-sky-500/25 p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="swim-stats-heading"
                className="text-base font-bold text-white flex items-center gap-2"
              >
                <Waves className="w-4 h-4 text-sky-400" aria-hidden="true" />
                Progressione Tempi Nuoto (52 vasche · 1.300 m)
              </h2>
              <p className="text-xs text-[#A8B3C7]">
                Vasca da 25 m · Andamento cronometrico e passo medio /100m
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#090D16] border border-cyan-500/20 px-3 py-2">
              <div className="text-[11px] text-cyan-300/80">
                Record 1.300 m
              </div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-white">
                {swimSeries.bestIntenseSec
                  ? formatSwimTimeApostrophe(swimSeries.bestIntenseSec)
                  : '—'}
              </div>
            </div>
            <div className="rounded-xl bg-[#090D16] border border-emerald-500/20 px-3 py-2">
              <div className="text-[11px] text-emerald-300/80">
                Miglior Passo
              </div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-emerald-300">
                {swimSeries.bestPaceLabel ?? '—'}
              </div>
            </div>
            <div className="rounded-xl bg-[#090D16] border border-white/8 px-3 py-2">
              <div className="text-[11px] text-[#8E98AD]">
                Ultima Sessione
              </div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-cyan-300">
                {swimSeries.points.length > 0 && swimSeries.points[swimSeries.points.length - 1].intenseSec
                  ? formatSwimTimeApostrophe(swimSeries.points[swimSeries.points.length - 1].intenseSec!)
                  : '—'}
              </div>
            </div>
          </div>

          {swimSeries.points.length === 0 ? (
            <div className="rounded-xl bg-[#090C13] border border-dashed border-white/10 p-6 text-center text-xs text-[#9BA1B0]">
              Inserisci un tempo in {swimTemplates.nuotoIntensoTitle} per vedere la progressione.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${sW} ${sH}`}
                className="w-full min-w-[380px] h-auto rounded-xl bg-[#080B12] border border-white/8"
                role="img"
                aria-label="Grafico progressione tempi nuoto intenso"
              >
                {[0, 0.5, 1].map((r) => {
                  const y = sPadT + r * sPlotH;
                  const secVal = Math.round(sMax - r * sSpan);
                  return (
                    <g key={r}>
                      <line
                        x1={sPadL}
                        y1={y}
                        x2={sW - sPadR}
                        y2={y}
                        stroke="rgba(255,255,255,0.06)"
                        strokeDasharray="3 3"
                      />
                      <text x={sPadL - 6} y={y + 3} textAnchor="end" fill="#8B92A5" fontSize="9">
                        {formatSwimTime(secVal)}
                      </text>
                    </g>
                  );
                })}

                {buildSwimPath() && (
                  <path
                    d={buildSwimPath()}
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                )}

                {swimSeries.points.map((pt, idx) => {
                  const x = sxFor(idx);
                  return (
                    <g key={`sw-${pt.label}-${idx}`}>
                      {pt.intenseSec !== null && (
                        <>
                          <circle
                            cx={x}
                            cy={syFor(pt.intenseSec)}
                            r="4"
                            fill="#22D3EE"
                            stroke="#080B12"
                            strokeWidth="1.5"
                          />
                          <text
                            x={x}
                            y={syFor(pt.intenseSec) - 8}
                            textAnchor="middle"
                            fill="#67E8F9"
                            fontSize="8.5"
                            fontWeight="700"
                          >
                            {formatSwimTimeApostrophe(pt.intenseSec)}
                          </text>
                        </>
                      )}
                      <text
                        x={x}
                        y={sH - 10}
                        textAnchor="middle"
                        fill="#8B92A5"
                        fontSize="9"
                        fontWeight="600"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </section>

        {/* Monthly Body Weight Chart */}
        <section
          aria-labelledby="weight-stats-heading"
          className="rounded-2xl bg-gradient-to-br from-[#0F241D]/95 via-[#0F1520]/95 to-[#0B0E17] border border-emerald-500/25 p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="weight-stats-heading"
                className="text-base font-bold text-white flex items-center gap-2"
              >
                <Scale className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                Peso Mensile vs Calorie
              </h2>
              <p className="text-xs text-[#A8B3C7]">
                Banda verde = target {profile.targetWeightMinKg}–{profile.targetWeightMaxKg} kg
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <label htmlFor="stats-month-select" className="sr-only">
                Filtra per mese
              </label>
              <select
                id="stats-month-select"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="min-h-[38px] rounded-xl bg-[#101C1B] border border-emerald-500/30 px-2.5 text-xs font-semibold text-white focus:outline-none focus:border-emerald-400"
              >
                <option value="ALL">Tutti i mesi</option>
                {monthlyWeight.months.map((m) => (
                  <option key={m.monthKey} value={m.monthKey}>
                    {m.label} ({m.avgWeightKg} kg)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {monthlyWeight.months.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {monthlyWeight.months.slice(-3).map((m) => (
                <div
                  key={m.monthKey}
                  className="rounded-xl bg-[#090D16] border border-white/8 px-3 py-1.5 text-xs"
                >
                  <span className="text-[#9BA1B0]">{m.label}: </span>
                  <span className="font-mono-num font-bold text-emerald-400">
                    {m.avgWeightKg.toFixed(1)} kg
                  </span>
                  <span className="text-[#8E98AD] font-mono-num">
                    {' '}
                    ({m.minWeightKg}–{m.maxWeightKg})
                  </span>
                </div>
              ))}
            </div>
          )}

          {wPoints.length === 0 ? (
            <div className="rounded-xl bg-[#090C13] border border-dashed border-white/10 p-6 text-center text-xs text-[#9BA1B0]">
              Nessuna pesata registrata per il periodo selezionato.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${wW} ${wH}`}
                className="w-full min-w-[380px] h-auto rounded-xl bg-[#080B12] border border-white/8"
                role="img"
                aria-label="Grafico peso mensile e calorie medie"
              >
                <rect
                  x={wPadL}
                  y={targetTop}
                  width={wPlotW}
                  height={targetH}
                  fill="#10B981"
                  fillOpacity="0.1"
                />

                {[0, 0.5, 1].map((ratio) => {
                  const y = wPadT + ratio * wPlotH;
                  const wVal = (wMax - ratio * wSpan).toFixed(1);
                  const kVal = Math.round(kMax - ratio * kSpan);
                  return (
                    <g key={ratio}>
                      <line
                        x1={wPadL}
                        y1={y}
                        x2={wW - wPadR}
                        y2={y}
                        stroke="rgba(255,255,255,0.06)"
                        strokeDasharray="3 3"
                      />
                      <text x={wPadL - 6} y={y + 3} textAnchor="end" fill="#8B92A5" fontSize="9">
                        {wVal}
                      </text>
                      <text x={wW - wPadR + 6} y={y + 3} textAnchor="start" fill="#38BDF8" fontSize="9">
                        {kVal}
                      </text>
                    </g>
                  );
                })}

                {wPoints.map((p, idx) => {
                  if (p.avgKcal7d === null) return null;
                  const barH = Math.max(4, wPadT + wPlotH - wyKcal(p.avgKcal7d));
                  return (
                    <rect
                      key={`wb-${p.date}-${idx}`}
                      x={wxFor(idx) - 9}
                      y={wyKcal(p.avgKcal7d)}
                      width="18"
                      height={barH}
                      rx="3"
                      fill="#38BDF8"
                      fillOpacity="0.24"
                    />
                  );
                })}

                {wPoints.length > 1 && (
                  <path
                    d={weightPath}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                )}

                {wPoints.map((p, idx) => {
                  const x = wxFor(idx);
                  const y = wyWeight(p.weightKg);
                  return (
                    <g key={`wp-${p.date}-${idx}`}>
                      <circle
                        cx={x}
                        cy={y}
                        r="4"
                        fill="#10B981"
                        stroke="#080B12"
                        strokeWidth="1.5"
                      />
                      <text
                        x={x}
                        y={y - 8}
                        textAnchor="middle"
                        fill="#F4F5F7"
                        fontSize="9"
                        fontWeight="700"
                      >
                        {p.weightKg.toFixed(1)}
                      </text>
                      <text
                        x={x}
                        y={wH - 10}
                        textAnchor="middle"
                        fill="#8B92A5"
                        fontSize="8.5"
                      >
                        {p.date.slice(5)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

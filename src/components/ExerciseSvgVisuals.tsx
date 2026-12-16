import React from 'react';
import { ExerciseVisualKey, MuscleGroupId } from '../types/tracker';

interface MuscleMapSvgProps {
  primary: MuscleGroupId[];
  synergists: MuscleGroupId[];
}

export const MuscleMapSvg: React.FC<MuscleMapSvgProps> = ({ primary, synergists }) => {
  const fillFor = (id: MuscleGroupId) => {
    if (primary.includes(id)) return '#F97316'; // Bright Coral/Orange for Primary
    if (synergists.includes(id)) return '#38BDF8'; // Sky Blue for Synergist
    return '#222632';
  };

  const opacityFor = (id: MuscleGroupId) => {
    if (primary.includes(id)) return 0.95;
    if (synergists.includes(id)) return 0.78;
    return 0.65;
  };

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 320 220"
        className="w-full h-auto rounded-xl bg-[#0D0F14] border border-white/8 p-2"
        role="img"
        aria-label="Mappa muscolare fronte e retro"
      >
        {/* Subtle grid lines */}
        <line x1="160" y1="12" x2="160" y2="208" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
        <text x="80" y="18" textAnchor="middle" fill="#8B92A5" fontSize="9" fontWeight="600">
          FRONTE
        </text>
        <text x="240" y="18" textAnchor="middle" fill="#8B92A5" fontSize="9" fontWeight="600">
          RETRO
        </text>

        {/* FRONT SILHOUETTE (Center X = 80) */}
        <g transform="translate(0, 8)">
          {/* Head & Neck */}
          <circle cx="80" cy="26" r="10" fill="#1A1D26" stroke="#323846" strokeWidth="1" />
          <rect x="75" y="36" width="10" height="7" rx="2" fill="#1A1D26" />

          {/* Upper Chest */}
          <path
            d="M58 45 Q80 42 102 45 L99 54 Q80 51 61 54 Z"
            fill={fillFor('upperChest')}
            fillOpacity={opacityFor('upperChest')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          {/* Chest */}
          <path
            d="M60 54 Q70 54 79 56 L79 68 Q66 69 59 62 Z"
            fill={fillFor('chest')}
            fillOpacity={opacityFor('chest')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <path
            d="M100 54 Q90 54 81 56 L81 68 Q94 69 101 62 Z"
            fill={fillFor('chest')}
            fillOpacity={opacityFor('chest')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Front & Side Delts */}
          <ellipse
            cx="53"
            cy="52"
            rx="7"
            ry="9"
            fill={primary.includes('frontDelts') || primary.includes('sideDelts') ? '#F97316' : synergists.includes('frontDelts') || synergists.includes('sideDelts') ? '#38BDF8' : '#222632'}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <ellipse
            cx="107"
            cy="52"
            rx="7"
            ry="9"
            fill={primary.includes('frontDelts') || primary.includes('sideDelts') ? '#F97316' : synergists.includes('frontDelts') || synergists.includes('sideDelts') ? '#38BDF8' : '#222632'}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Core / Abs */}
          <path
            d="M68 69 L92 69 L90 104 L70 104 Z"
            fill={fillFor('core')}
            fillOpacity={opacityFor('core')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          {/* Ab segments */}
          <line x1="80" y1="70" x2="80" y2="103" stroke="#0D0F14" strokeWidth="1" />
          <line x1="70" y1="80" x2="90" y2="80" stroke="#0D0F14" strokeWidth="0.9" />
          <line x1="70" y1="91" x2="90" y2="91" stroke="#0D0F14" strokeWidth="0.9" />

          {/* Biceps */}
          <rect
            x="45"
            y="61"
            width="9"
            height="22"
            rx="4"
            fill={fillFor('biceps')}
            fillOpacity={opacityFor('biceps')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <rect
            x="106"
            y="61"
            width="9"
            height="22"
            rx="4"
            fill={fillFor('biceps')}
            fillOpacity={opacityFor('biceps')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Forearms */}
          <path
            d="M45 84 L53 84 L50 108 L43 108 Z"
            fill={fillFor('forearms')}
            fillOpacity={opacityFor('forearms')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <path
            d="M107 84 L115 84 L117 108 L110 108 Z"
            fill={fillFor('forearms')}
            fillOpacity={opacityFor('forearms')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Quads */}
          <path
            d="M64 108 L78 108 L77 152 L63 148 Z"
            fill={fillFor('quads')}
            fillOpacity={opacityFor('quads')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <path
            d="M82 108 L96 108 L97 148 L83 152 Z"
            fill={fillFor('quads')}
            fillOpacity={opacityFor('quads')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Shins / Calves Front */}
          <path d="M65 154 L75 154 L73 194 L66 194 Z" fill="#1C202B" stroke="#090A0D" strokeWidth="0.8" />
          <path d="M85 154 L95 154 L94 194 L87 194 Z" fill="#1C202B" stroke="#090A0D" strokeWidth="0.8" />
        </g>

        {/* BACK SILHOUETTE (Center X = 240) */}
        <g transform="translate(160, 8)">
          {/* Head & Neck */}
          <circle cx="80" cy="26" r="10" fill="#1A1D26" stroke="#323846" strokeWidth="1" />
          <rect x="75" y="36" width="10" height="7" rx="2" fill="#1A1D26" />

          {/* Upper Back / Traps & Rhomboids */}
          <path
            d="M62 43 L80 39 L98 43 L92 64 L80 68 L68 64 Z"
            fill={fillFor('upperBack')}
            fillOpacity={opacityFor('upperBack')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Rear Delts */}
          <ellipse
            cx="54"
            cy="51"
            rx="7"
            ry="8"
            fill={fillFor('rearDelts')}
            fillOpacity={opacityFor('rearDelts')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <ellipse
            cx="106"
            cy="51"
            rx="7"
            ry="8"
            fill={fillFor('rearDelts')}
            fillOpacity={opacityFor('rearDelts')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Lats */}
          <path
            d="M58 58 L69 65 L76 86 L65 86 Z"
            fill={fillFor('lats')}
            fillOpacity={opacityFor('lats')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <path
            d="M102 58 L91 65 L84 86 L95 86 Z"
            fill={fillFor('lats')}
            fillOpacity={opacityFor('lats')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Lower Back / Spinal Erectors */}
          <path
            d="M72 70 L88 70 L87 98 L73 98 Z"
            fill={fillFor('lowerBack')}
            fillOpacity={opacityFor('lowerBack')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Triceps */}
          <rect
            x="45"
            y="60"
            width="9"
            height="23"
            rx="4"
            fill={fillFor('triceps')}
            fillOpacity={opacityFor('triceps')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <rect
            x="106"
            y="60"
            width="9"
            height="23"
            rx="4"
            fill={fillFor('triceps')}
            fillOpacity={opacityFor('triceps')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Forearms Back */}
          <path
            d="M45 84 L53 84 L50 108 L43 108 Z"
            fill={fillFor('forearms')}
            fillOpacity={opacityFor('forearms')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <path
            d="M107 84 L115 84 L117 108 L110 108 Z"
            fill={fillFor('forearms')}
            fillOpacity={opacityFor('forearms')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Glutes */}
          <path
            d="M64 99 L79 99 L79 118 Q68 121 63 113 Z"
            fill={fillFor('glutes')}
            fillOpacity={opacityFor('glutes')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <path
            d="M81 99 L96 99 L97 113 Q92 121 81 118 Z"
            fill={fillFor('glutes')}
            fillOpacity={opacityFor('glutes')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Hamstrings */}
          <path
            d="M64 120 L78 120 L76 152 L64 150 Z"
            fill={fillFor('hamstrings')}
            fillOpacity={opacityFor('hamstrings')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <path
            d="M82 120 L96 120 L96 150 L84 152 Z"
            fill={fillFor('hamstrings')}
            fillOpacity={opacityFor('hamstrings')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />

          {/* Calves */}
          <path
            d="M65 155 Q70 152 75 155 L74 178 Q70 182 66 178 Z"
            fill={fillFor('calves')}
            fillOpacity={opacityFor('calves')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <path
            d="M85 155 Q90 152 95 155 L94 178 Q90 182 86 178 Z"
            fill={fillFor('calves')}
            fillOpacity={opacityFor('calves')}
            stroke="#090A0D"
            strokeWidth="0.8"
          />
          <rect x="68" y="179" width="4" height="14" fill="#1C202B" />
          <rect x="88" y="179" width="4" height="14" fill="#1C202B" />
        </g>
      </svg>
    </div>
  );
};

interface ExecutionKeyframesSvgProps {
  visualKey: ExerciseVisualKey;
  phase1Label: string;
  phase2Label: string;
}

const PoseFigure: React.FC<{
  head: [number, number];
  shoulder: [number, number];
  hip: [number, number];
  knee: [number, number];
  ankle: [number, number];
  elbow: [number, number];
  wrist: [number, number];
  accentColor?: string;
}> = ({
  head,
  shoulder,
  hip,
  knee,
  ankle,
  elbow,
  wrist,
  accentColor = '#3B82F6',
}) => (
  <g strokeLinecap="round" strokeLinejoin="round">
    {/* Legs */}
    <line x1={hip[0]} y1={hip[1]} x2={knee[0]} y2={knee[1]} stroke="#CBD5E1" strokeWidth="4" />
    <line x1={knee[0]} y1={knee[1]} x2={ankle[0]} y2={ankle[1]} stroke="#CBD5E1" strokeWidth="3.5" />
    {/* Torso */}
    <line x1={hip[0]} y1={hip[1]} x2={shoulder[0]} y2={shoulder[1]} stroke="#F8FAFC" strokeWidth="4.8" />
    {/* Arms */}
    <line x1={shoulder[0]} y1={shoulder[1]} x2={elbow[0]} y2={elbow[1]} stroke={accentColor} strokeWidth="3.5" />
    <line x1={elbow[0]} y1={elbow[1]} x2={wrist[0]} y2={wrist[1]} stroke={accentColor} strokeWidth="3" />
    {/* Joints */}
    <circle cx={shoulder[0]} cy={shoulder[1]} r="2.8" fill={accentColor} />
    <circle cx={hip[0]} cy={hip[1]} r="2.8" fill="#F97316" />
    <circle cx={knee[0]} cy={knee[1]} r="2.3" fill="#94A3B8" />
    {/* Head */}
    <circle cx={head[0]} cy={head[1]} r="6.5" fill="#1E293B" stroke="#F8FAFC" strokeWidth="1.8" />
  </g>
);

export const ExecutionKeyframesSvg: React.FC<ExecutionKeyframesSvgProps> = ({
  visualKey,
  phase1Label,
  phase2Label,
}) => {
  const renderScene = () => {
    switch (visualKey) {
      case 'high_bar_squat':
        return (
          <>
            {/* Frame 1: Standing */}
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <PoseFigure
                head={[78, 30]}
                shoulder={[77, 42]}
                hip={[75, 72]}
                knee={[79, 93]}
                ankle={[77, 113]}
                elbow={[73, 55]}
                wrist={[79, 41]}
              />
              {/* Barbell */}
              <circle cx="76" cy="40" r="5" fill="#F97316" />
              <line x1="60" y1="40" x2="92" y2="40" stroke="#94A3B8" strokeWidth="2" />
              <path d="M98 55 L98 78" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="3 2" />
              <polygon points="98,82 95,76 101,76" fill="#38BDF8" />
            </g>
            {/* Frame 2: Deep Squat */}
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <PoseFigure
                head={[86, 54]}
                shoulder={[78, 65]}
                hip={[62, 92]}
                knee={[94, 90]}
                ankle={[82, 113]}
                elbow={[72, 77]}
                wrist={[79, 63]}
              />
              <circle cx="77" cy="62" r="5" fill="#F97316" />
              <line x1="61" y1="62" x2="93" y2="62" stroke="#94A3B8" strokeWidth="2" />
              <line x1="50" y1="90" x2="108" y2="90" stroke="#10B981" strokeWidth="1" strokeDasharray="2 2" />
            </g>
          </>
        );

      case 'romanian_deadlift':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <PoseFigure
                head={[80, 30]}
                shoulder={[78, 42]}
                hip={[76, 72]}
                knee={[79, 93]}
                ankle={[77, 113]}
                elbow={[82, 58]}
                wrist={[84, 74]}
              />
              <circle cx="85" cy="75" r="5" fill="#F97316" />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <PoseFigure
                head={[108, 63]}
                shoulder={[97, 68]}
                hip={[60, 72]}
                knee={[75, 93]}
                ankle={[77, 113]}
                elbow={[95, 81]}
                wrist={[92, 96]}
              />
              <circle cx="92" cy="97" r="5" fill="#F97316" />
              {/* Hip hinge arrow */}
              <path d="M72 64 L54 64" stroke="#38BDF8" strokeWidth="1.5" />
              <polygon points="50,64 56,61 56,67" fill="#38BDF8" />
            </g>
          </>
        );

      case 'weighted_dips':
        return (
          <>
            <g>
              {/* Dip bars */}
              <line x1="55" y1="68" x2="105" y2="68" stroke="#475569" strokeWidth="3" />
              <line x1="60" y1="68" x2="60" y2="115" stroke="#334155" strokeWidth="2" />
              <line x1="100" y1="68" x2="100" y2="115" stroke="#334155" strokeWidth="2" />
              <PoseFigure
                head={[84, 24]}
                shoulder={[80, 36]}
                hip={[78, 66]}
                knee={[76, 86]}
                ankle={[70, 102]}
                elbow={[80, 52]}
                wrist={[80, 66]}
              />
            </g>
            <g transform="translate(160,0)">
              <line x1="55" y1="68" x2="105" y2="68" stroke="#475569" strokeWidth="3" />
              <line x1="60" y1="68" x2="60" y2="115" stroke="#334155" strokeWidth="2" />
              <line x1="100" y1="68" x2="100" y2="115" stroke="#334155" strokeWidth="2" />
              <PoseFigure
                head={[92, 42]}
                shoulder={[85, 53]}
                hip={[74, 80]}
                knee={[72, 96]}
                ankle={[64, 108]}
                elbow={[69, 55]}
                wrist={[82, 66]}
              />
            </g>
          </>
        );

      case 'weighted_chinups':
        return (
          <>
            <g>
              {/* Bar */}
              <line x1="50" y1="22" x2="110" y2="22" stroke="#64748B" strokeWidth="3" />
              <PoseFigure
                head={[80, 48]}
                shoulder={[80, 58]}
                hip={[80, 86]}
                knee={[78, 102]}
                ankle={[74, 114]}
                elbow={[80, 39]}
                wrist={[80, 23]}
                accentColor="#10B981"
              />
            </g>
            <g transform="translate(160,0)">
              <line x1="50" y1="22" x2="110" y2="22" stroke="#64748B" strokeWidth="3" />
              <PoseFigure
                head={[82, 20]}
                shoulder={[80, 32]}
                hip={[78, 62]}
                knee={[77, 82]}
                ankle={[72, 98]}
                elbow={[70, 44]}
                wrist={[80, 23]}
                accentColor="#10B981"
              />
            </g>
          </>
        );

      case 'bulgarian_split_squat':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <rect x="26" y="88" width="26" height="27" rx="2" fill="#1E293B" stroke="#334155" />
              <PoseFigure
                head={[84, 34]}
                shoulder={[82, 46]}
                hip={[74, 72]}
                knee={[92, 92]}
                ankle={[92, 113]}
                elbow={[82, 62]}
                wrist={[84, 76]}
              />
              {/* Back leg on bench */}
              <line x1="74" y1="72" x2="54" y2="90" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
              <line x1="54" y1="90" x2="40" y2="88" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <rect x="26" y="88" width="26" height="27" rx="2" fill="#1E293B" stroke="#334155" />
              <PoseFigure
                head={[88, 52]}
                shoulder={[82, 63]}
                hip={[70, 90]}
                knee={[98, 92]}
                ankle={[94, 113]}
                elbow={[82, 78]}
                wrist={[84, 92]}
              />
              <line x1="70" y1="90" x2="56" y2="103" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
              <line x1="56" y1="103" x2="40" y2="88" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
            </g>
          </>
        );

      case 'military_press':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <PoseFigure
                head={[78, 32]}
                shoulder={[79, 44]}
                hip={[79, 73]}
                knee={[80, 94]}
                ankle={[79, 113]}
                elbow={[88, 54]}
                wrist={[86, 42]}
              />
              <circle cx="86" cy="40" r="4.5" fill="#F97316" />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <PoseFigure
                head={[80, 34]}
                shoulder={[79, 45]}
                hip={[79, 73]}
                knee={[80, 94]}
                ankle={[79, 113]}
                elbow={[80, 30]}
                wrist={[80, 16]}
              />
              <circle cx="80" cy="14" r="4.5" fill="#F97316" />
              <path d="M96 42 L96 18" stroke="#38BDF8" strokeWidth="1.5" />
              <polygon points="96,14 93,20 99,20" fill="#38BDF8" />
            </g>
          </>
        );

      case 'incline_db_press':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              {/* 30 deg bench */}
              <line x1="45" y1="90" x2="88" y2="68" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
              <line x1="88" y1="88" x2="110" y2="88" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
              <PoseFigure
                head={[50, 74]}
                shoulder={[62, 76]}
                hip={[88, 86]}
                knee={[108, 88]}
                ankle={[112, 113]}
                elbow={[58, 92]}
                wrist={[68, 76]}
                accentColor="#10B981"
              />
              <rect x="64" y="70" width="8" height="4" rx="1" fill="#F97316" />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <line x1="45" y1="90" x2="88" y2="68" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
              <line x1="88" y1="88" x2="110" y2="88" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
              <PoseFigure
                head={[50, 74]}
                shoulder={[62, 76]}
                hip={[88, 86]}
                knee={[108, 88]}
                ankle={[112, 113]}
                elbow={[66, 60]}
                wrist={[68, 44]}
                accentColor="#10B981"
              />
              <rect x="64" y="40" width="8" height="4" rx="1" fill="#F97316" />
            </g>
          </>
        );

      case 'lat_machine':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <rect x="52" y="84" width="32" height="6" rx="2" fill="#334155" />
              <line x1="80" y1="12" x2="80" y2="30" stroke="#38BDF8" strokeWidth="1.5" />
              <line x1="62" y1="30" x2="98" y2="30" stroke="#94A3B8" strokeWidth="2.5" />
              <PoseFigure
                head={[76, 52]}
                shoulder={[76, 63]}
                hip={[72, 85]}
                knee={[94, 86]}
                ankle={[94, 113]}
                elbow={[76, 46]}
                wrist={[78, 31]}
                accentColor="#10B981"
              />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <rect x="52" y="84" width="32" height="6" rx="2" fill="#334155" />
              <line x1="80" y1="12" x2="80" y2="58" stroke="#38BDF8" strokeWidth="1.5" />
              <line x1="62" y1="58" x2="98" y2="58" stroke="#94A3B8" strokeWidth="2.5" />
              <PoseFigure
                head={[74, 52]}
                shoulder={[75, 63]}
                hip={[72, 85]}
                knee={[94, 86]}
                ankle={[94, 113]}
                elbow={[67, 74]}
                wrist={[78, 59]}
                accentColor="#10B981"
              />
            </g>
          </>
        );

      case 'chest_supported_row':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <line x1="64" y1="90" x2="90" y2="54" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
              <PoseFigure
                head={[96, 46]}
                shoulder={[85, 56]}
                hip={[62, 82]}
                knee={[52, 98]}
                ankle={[48, 113]}
                elbow={[98, 66]}
                wrist={[110, 74]}
                accentColor="#10B981"
              />
              <circle cx="112" cy="75" r="4" fill="#F97316" />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <line x1="64" y1="90" x2="90" y2="54" stroke="#475569" strokeWidth="5" strokeLinecap="round" />
              <PoseFigure
                head={[96, 46]}
                shoulder={[85, 56]}
                hip={[62, 82]}
                knee={[52, 98]}
                ankle={[48, 113]}
                elbow={[66, 62]}
                wrist={[78, 70]}
                accentColor="#10B981"
              />
              <circle cx="80" cy="71" r="4" fill="#F97316" />
            </g>
          </>
        );

      case 'pulley_basso':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <line x1="94" y1="74" x2="132" y2="74" stroke="#38BDF8" strokeWidth="1.5" />
              <PoseFigure
                head={[62, 42]}
                shoulder={[62, 54]}
                hip={[58, 88]}
                knee={[84, 92]}
                ankle={[112, 92]}
                elbow={[80, 64]}
                wrist={[96, 73]}
                accentColor="#10B981"
              />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <line x1="66" y1="74" x2="132" y2="74" stroke="#38BDF8" strokeWidth="1.5" />
              <PoseFigure
                head={[56, 42]}
                shoulder={[56, 54]}
                hip={[58, 88]}
                knee={[84, 92]}
                ankle={[112, 92]}
                elbow={[46, 68]}
                wrist={[66, 74]}
                accentColor="#10B981"
              />
            </g>
          </>
        );

      case 'skull_crushers':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <rect x="40" y="84" width="66" height="6" rx="2" fill="#334155" />
              <PoseFigure
                head={[46, 76]}
                shoulder={[58, 79]}
                hip={[92, 81]}
                knee={[112, 84]}
                ankle={[114, 113]}
                elbow={[52, 56]}
                wrist={[46, 36]}
              />
              <circle cx="46" cy="34" r="4" fill="#F97316" />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <rect x="40" y="84" width="66" height="6" rx="2" fill="#334155" />
              <PoseFigure
                head={[46, 76]}
                shoulder={[58, 79]}
                hip={[92, 81]}
                knee={[112, 84]}
                ankle={[114, 113]}
                elbow={[52, 56]}
                wrist={[34, 68]}
              />
              <circle cx="32" cy="69" r="4" fill="#F97316" />
            </g>
          </>
        );

      case 'curl_esorcista':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <line x1="30" y1="20" x2="30" y2="115" stroke="#334155" strokeWidth="3" />
              <line x1="32" y1="92" x2="62" y2="75" stroke="#38BDF8" strokeWidth="1.5" />
              <PoseFigure
                head={[82, 32]}
                shoulder={[80, 44]}
                hip={[78, 72]}
                knee={[80, 93]}
                ankle={[79, 113]}
                elbow={[70, 60]}
                wrist={[62, 74]}
                accentColor="#10B981"
              />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <line x1="30" y1="20" x2="30" y2="115" stroke="#334155" strokeWidth="3" />
              <line x1="32" y1="92" x2="82" y2="52" stroke="#38BDF8" strokeWidth="1.5" />
              <PoseFigure
                head={[82, 32]}
                shoulder={[80, 44]}
                hip={[78, 72]}
                knee={[80, 93]}
                ankle={[79, 113]}
                elbow={[70, 60]}
                wrist={[82, 51]}
                accentColor="#10B981"
              />
            </g>
          </>
        );

      case 'leg_curl':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <line x1="38" y1="84" x2="92" y2="78" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
              <PoseFigure
                head={[42, 68]}
                shoulder={[54, 74]}
                hip={[82, 76]}
                knee={[102, 80]}
                ankle={[124, 86]}
                elbow={[48, 86]}
                wrist={[42, 92]}
                accentColor="#10B981"
              />
              <circle cx="122" cy="83" r="4" fill="#F97316" />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <line x1="38" y1="84" x2="92" y2="78" stroke="#334155" strokeWidth="5" strokeLinecap="round" />
              <PoseFigure
                head={[42, 68]}
                shoulder={[54, 74]}
                hip={[82, 76]}
                knee={[102, 80]}
                ankle={[90, 52]}
                elbow={[48, 86]}
                wrist={[42, 92]}
                accentColor="#10B981"
              />
              <circle cx="88" cy="54" r="4" fill="#F97316" />
            </g>
          </>
        );

      case 'leg_extension':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <rect x="46" y="84" width="38" height="6" rx="2" fill="#334155" />
              <PoseFigure
                head={[52, 42]}
                shoulder={[52, 54]}
                hip={[58, 82]}
                knee={[84, 82]}
                ankle={[84, 108]}
                elbow={[56, 70]}
                wrist={[66, 82]}
              />
              <circle cx="87" cy="104" r="4" fill="#F97316" />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <rect x="46" y="84" width="38" height="6" rx="2" fill="#334155" />
              <PoseFigure
                head={[52, 42]}
                shoulder={[52, 54]}
                hip={[58, 82]}
                knee={[84, 82]}
                ankle={[116, 82]}
                elbow={[56, 70]}
                wrist={[66, 82]}
              />
              <circle cx="114" cy="86" r="4" fill="#F97316" />
            </g>
          </>
        );

      case 'farmers_carries':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <PoseFigure
                head={[78, 30]}
                shoulder={[78, 42]}
                hip={[78, 72]}
                knee={[80, 93]}
                ankle={[79, 113]}
                elbow={[78, 60]}
                wrist={[78, 78]}
                accentColor="#10B981"
              />
              <rect x="71" y="78" width="14" height="7" rx="2" fill="#F97316" />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <PoseFigure
                head={[84, 30]}
                shoulder={[82, 42]}
                hip={[78, 72]}
                knee={[92, 92]}
                ankle={[96, 113]}
                elbow={[82, 60]}
                wrist={[82, 78]}
                accentColor="#10B981"
              />
              <line x1="78" y1="72" x2="66" y2="93" stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="66" y1="93" x2="60" y2="112" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
              <rect x="75" y="78" width="14" height="7" rx="2" fill="#F97316" />
              <path d="M98 46 L116 46" stroke="#38BDF8" strokeWidth="1.5" />
              <polygon points="120,46 114,43 114,49" fill="#38BDF8" />
            </g>
          </>
        );

      case 'cable_crunch':
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <line x1="112" y1="22" x2="88" y2="54" stroke="#38BDF8" strokeWidth="1.5" />
              <PoseFigure
                head={[82, 48]}
                shoulder={[76, 58]}
                hip={[68, 92]}
                knee={[70, 112]}
                ankle={[42, 113]}
                elbow={[86, 56]}
                wrist={[86, 48]}
              />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <line x1="112" y1="22" x2="90" y2="80" stroke="#38BDF8" strokeWidth="1.5" />
              <PoseFigure
                head={[88, 76]}
                shoulder={[78, 78]}
                hip={[66, 92]}
                knee={[70, 112]}
                ankle={[42, 113]}
                elbow={[84, 92]}
                wrist={[88, 80]}
              />
            </g>
          </>
        );

      case 'custom':
      default:
        return (
          <>
            <g>
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <PoseFigure
                head={[78, 32]}
                shoulder={[79, 44]}
                hip={[79, 73]}
                knee={[80, 94]}
                ankle={[79, 113]}
                elbow={[90, 58]}
                wrist={[96, 72]}
              />
            </g>
            <g transform="translate(160,0)">
              <line x1="20" y1="115" x2="140" y2="115" stroke="#2D3342" strokeWidth="1.5" />
              <PoseFigure
                head={[78, 32]}
                shoulder={[79, 44]}
                hip={[79, 73]}
                knee={[80, 94]}
                ankle={[79, 113]}
                elbow={[88, 52]}
                wrist={[92, 34]}
                accentColor="#38BDF8"
              />
              <path d="M104 68 L104 38" stroke="#38BDF8" strokeWidth="1.5" />
              <polygon points="104,34 101,40 107,40" fill="#38BDF8" />
            </g>
          </>
        );
    }
  };

  return (
    <div className="space-y-2">
      <svg
        viewBox="0 0 320 132"
        className="w-full h-auto rounded-xl bg-[#0D0F14] border border-white/8"
        role="img"
        aria-label="Schema esecuzione in 2 fasi"
      >
        <line x1="160" y1="10" x2="160" y2="122" stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
        <text x="16" y="18" fill="#8B92A5" fontSize="8.5" fontWeight="700">
          FASE 1 · PARTENZA
        </text>
        <text x="174" y="18" fill="#F97316" fontSize="8.5" fontWeight="700">
          FASE 2 · PICCO / STRETCH
        </text>
        {renderScene()}
      </svg>
      <div className="grid grid-cols-2 gap-2 text-xs text-[#9BA1B0]">
        <div className="rounded-lg bg-[#141720] px-2.5 py-1.5 border border-white/6">
          <span className="text-[#F4F5F7] font-medium">1.</span> {phase1Label}
        </div>
        <div className="rounded-lg bg-[#141720] px-2.5 py-1.5 border border-white/6">
          <span className="text-orange-400 font-medium">2.</span> {phase2Label}
        </div>
      </div>
    </div>
  );
};

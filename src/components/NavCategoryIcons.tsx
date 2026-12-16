import React from 'react';

interface IconProps {
  active?: boolean;
  className?: string;
}

export const AllenamentoNavIcon: React.FC<IconProps> = ({ active, className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M3 10v4M6 8v8M18 8v8M21 10v4"
      stroke="currentColor"
      strokeWidth={active ? 2.2 : 1.8}
      strokeLinecap="round"
    />
    <path
      d="M6 12h12"
      stroke="currentColor"
      strokeWidth={active ? 2.2 : 1.8}
      strokeLinecap="round"
    />
    <circle cx="12" cy="12" r="2.2" fill={active ? '#22D3EE' : 'none'} stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const NutrizioneNavIcon: React.FC<IconProps> = ({ active, className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 12.5h16a8 8 0 0 1-16 0Z"
      fill={active ? 'rgba(16,185,129,0.22)' : 'none'}
      stroke="currentColor"
      strokeWidth={active ? 2 : 1.7}
      strokeLinejoin="round"
    />
    <path
      d="M12 9.5c0-3 2.2-5 5-5 0 2.8-2 5-5 5Z"
      fill={active ? '#10B981' : 'none'}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M8.5 19.5h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const StatisticheNavIcon: React.FC<IconProps> = ({ active, className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 19h16"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    <path
      d="M5 15l4.5-4.5 3.5 3L19 6.5"
      stroke={active ? '#38BDF8' : 'currentColor'}
      strokeWidth={active ? 2.2 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="9.5" cy="10.5" r="1.5" fill={active ? '#38BDF8' : 'currentColor'} />
    <circle cx="13" cy="13.5" r="1.5" fill={active ? '#38BDF8' : 'currentColor'} />
    <circle cx="19" cy="6.5" r="1.8" fill={active ? '#22D3EE' : 'currentColor'} />
  </svg>
);

export const ArchivioNavIcon: React.FC<IconProps> = ({ active, className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect
      x="3.5"
      y="4.5"
      width="17"
      height="4.5"
      rx="1.5"
      fill={active ? 'rgba(167,139,250,0.25)' : 'none'}
      stroke="currentColor"
      strokeWidth={active ? 2 : 1.7}
    />
    <path
      d="M5 9v9.5a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5V9"
      stroke="currentColor"
      strokeWidth={active ? 2 : 1.7}
      strokeLinejoin="round"
    />
    <path
      d="M9.5 13.5h5"
      stroke={active ? '#A78BFA' : 'currentColor'}
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

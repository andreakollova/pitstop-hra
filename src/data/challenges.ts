export type GameScreen = 'HOME' | 'RACING' | 'PIT_STOP' | 'FINISH';

export interface F1Team {
  id: string;
  name: string;
  short: string;
  primary: string;   // Map dot & trail color
  carBody: string;   // Top-down formula chassis fill
  carTrim: string;   // Subtle minimal wing/halo detail
  glowRgb: string;   // RGB triplet for radial glow & trail alpha
}

export const F1_TEAMS: F1Team[] = [
  {
    id: 'ferrari',
    name: 'Scuderia Ferrari',
    short: 'FER',
    primary: '#E10600',
    carBody: '#dc2626',
    carTrim: '#facc15',
    glowRgb: '225, 6, 0',
  },
  {
    id: 'mclaren',
    name: 'McLaren',
    short: 'MCL',
    primary: '#FF8000',
    carBody: '#f97316',
    carTrim: '#27272a',
    glowRgb: '255, 128, 0',
  },
  {
    id: 'mercedes',
    name: 'Mercedes',
    short: 'MER',
    primary: '#00D2BE',
    carBody: '#0d9488',
    carTrim: '#e4e4e7',
    glowRgb: '0, 210, 190',
  },
  {
    id: 'redbull',
    name: 'Red Bull Racing',
    short: 'RBR',
    primary: '#3B82F6',
    carBody: '#1d4ed8',
    carTrim: '#facc15',
    glowRgb: '59, 130, 246',
  },
  {
    id: 'aston',
    name: 'Aston Martin',
    short: 'AMR',
    primary: '#10B981',
    carBody: '#059669',
    carTrim: '#bef264',
    glowRgb: '16, 185, 129',
  },
];

export type ChallengePhaseId = 'formation' | 'race' | 'cooldown';

export interface PhaseConfig {
  id: ChallengePhaseId;
  name: string;
  subtitle: string;
  durationSec: number;
  accentColor: string;
  tireLabel: string;
}

export const PHASE_CONFIGS: Record<ChallengePhaseId, PhaseConfig> = {
  formation: {
    id: 'formation',
    name: 'Formation Lap',
    subtitle: 'Warm-up · Jemné rozohriatie',
    durationSec: 30,
    accentColor: '#38bdf8',
    tireLabel: 'Medium · Warm-up',
  },
  race: {
    id: 'race',
    name: 'Race Mode',
    subtitle: 'Hlavná fáza · Plný plyn',
    durationSec: 45,
    accentColor: '#E10600',
    tireLabel: 'Soft · Plný plyn',
  },
  cooldown: {
    id: 'cooldown',
    name: 'Cool-down Lap',
    subtitle: 'Záver · Nežný dojazd',
    durationSec: 30,
    accentColor: '#f59e0b',
    tireLabel: 'Hard · Nežný dojazd',
  },
};

export function getPhaseForLap(lap: number): ChallengePhaseId {
  if (lap <= 2) return 'formation';
  if (lap % 8 === 0) return 'cooldown';
  return 'race';
}

export type TireCompoundId = 'soft' | 'medium' | 'hard' | 'wet';

export interface TireCompoundMeta {
  id: TireCompoundId;
  code: 'S' | 'M' | 'H' | 'W';
  name: string;
  vibe: string;
  color: string;
  textOnBadge: string;
}

export const TIRE_COMPOUNDS: Record<TireCompoundId, TireCompoundMeta> = {
  soft: {
    id: 'soft',
    code: 'S',
    name: 'Soft',
    vibe: 'Jemne · Nežne',
    color: '#E10600',
    textOnBadge: '#ffffff',
  },
  medium: {
    id: 'medium',
    code: 'M',
    name: 'Medium',
    vibe: 'Hravo · Stredné tempo',
    color: '#F59E0B',
    textOnBadge: '#09090b',
  },
  hard: {
    id: 'hard',
    code: 'H',
    name: 'Hard',
    vibe: 'Vášnivo · Naplno',
    color: '#F4F4F5',
    textOnBadge: '#09090b',
  },
  wet: {
    id: 'wet',
    code: 'W',
    name: 'Wet',
    vibe: 'Vlhko · Zmyselne',
    color: '#38BDF8',
    textOnBadge: '#09090b',
  },
};

export const TIRE_ORDER: TireCompoundId[] = ['soft', 'medium', 'hard', 'wet'];

export function getTirePoolForPhase(phase: ChallengePhaseId): TireCompoundId[] {
  return phase === 'cooldown' ? ['soft', 'medium'] : TIRE_ORDER;
}

export interface FourWheelCombo {
  tire: TireCompoundId; // 1. koleso (prvé): Pneumatika (S / M / H / W)
  action: string;       // 2. koleso: Čo (bozk, pohladenie...)
  bodyPart: string;     // 3. koleso: Miesto na tele
  style: string;        // 4. koleso: Štýl
}

export const ACTIONS_BY_TIRE: Record<TireCompoundId, string[]> = {
  soft: [
    'Jemný bozk',
    'Nežné pohladenie',
    'Sladký bozk',
    'Ľahký dotyk perami',
    'Pomalý jemný bozk',
  ],
  medium: [
    'Bozk',
    'Hravé bozkávanie',
    'Bozk a objatie',
    'Masáž a bozk',
    'Krátka séria bozkov',
  ],
  hard: [
    'Vášnivý bozk',
    'Horúci bozk',
    'Jemné uhryznutie',
    'Pritiahnutie a bozk',
    'Hlboký vášnivý bozk',
  ],
  wet: [
    'Francúzsky bozk',
    'Mokrý bozk',
    'Zmyselný bozk',
    'Bozk s jazykom',
    'Pomalý vlhký bozk',
  ],
};

export const BODY_PARTS_BY_PHASE: Record<ChallengePhaseId, string[]> = {
  formation: [
    'na krk',
    'na líce',
    'na kľúčnu kosť',
    'na pery',
    'pod ucho',
    'na zápästie',
    'na čelo',
    'na rameno',
  ],
  race: [
    'na krk',
    'na pery',
    'na šiju',
    'na kľúčnu kosť',
    'na boky',
    'na zápästie',
    'za ucho',
    'na spodnú peru',
    'na plece',
    'na pás',
  ],
  cooldown: [
    'na pery',
    'na viečka',
    'na čelo',
    'na dlane',
    'na kútik úst',
    'na krk',
    'na rameno',
  ],
};

export const STYLES_BY_PHASE: Record<ChallengePhaseId, string[]> = {
  formation: [
    'So zatvorenými očami',
    'S jemným vzdychom',
    'Pomaly a zblízka',
    'S tichým úsmevom',
    'Očný kontakt pred bozkom',
    'Hladkajúc jej líce',
  ],
  race: [
    'So zatvorenými očami',
    'S jemným vzdychom',
    'Rukami vo vlasoch',
    'S prstami v jej dlani',
    'Dlane na jej lícach',
    'Neprerušujúc bozk',
    'Pritiahnutá bližšie k sebe',
    'S tichým vzdychnutím',
  ],
  cooldown: [
    'So zatvorenými očami',
    'S jemným vzdychom',
    'V dlhom objatí',
    'S úsmevom na perách',
    'Ruky okolo krku',
    'Úplne zblízka',
  ],
};

export function pickRandomFrom<T>(arr: T[], exclude?: T): T {
  const filtered = exclude !== undefined ? arr.filter((x) => x !== exclude) : arr;
  const source = filtered.length > 0 ? filtered : arr;
  return source[Math.floor(Math.random() * source.length)];
}

export function rollAllWheels(phase: ChallengePhaseId, prev?: FourWheelCombo): FourWheelCombo {
  const tirePool = getTirePoolForPhase(phase);
  const tire = pickRandomFrom(tirePool, prev?.tire);

  return {
    tire,
    action: pickRandomFrom(ACTIONS_BY_TIRE[tire], prev?.action),
    bodyPart: pickRandomFrom(BODY_PARTS_BY_PHASE[phase], prev?.bodyPart),
    style: pickRandomFrom(STYLES_BY_PHASE[phase], prev?.style),
  };
}

export function formatComboSummary(combo: FourWheelCombo): string {
  const meta = TIRE_COMPOUNDS[combo.tire];
  return `${meta.name} (${meta.code}) · ${combo.action} ${combo.bodyPart} · ${combo.style}`;
}

export interface LapPitRecord {
  lap: number;
  phase: ChallengePhaseId;
  combo: FourWheelCombo;
  challengeText: string;
  status: 'completed' | 'skipped';
}

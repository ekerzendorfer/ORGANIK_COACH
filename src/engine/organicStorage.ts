import type {
  DuelLeaderboardEntry,
  HighscoreEntry,
  OrganicErrorCategory,
  PersistedOrganicState,
} from '../types/organic';

const STORAGE_KEY = 'organik_coach_v1_state';

export const ORGANIC_ERROR_CATEGORY_META: Record<
  OrganicErrorCategory,
  { label: string; short: string; tip: string }
> = {
  chain: {
    label: 'Kettenfindung',
    short: 'Ketten',
    tip: 'Immer die längste durchgehende C-Kette inklusive Hauptfunktionsgruppe suchen – auch über Knicke hinweg!',
  },
  numbering: {
    label: 'Nummerierung',
    short: 'Lokanten',
    tip: 'Hauptfunktionsgruppe erhält kleinstmöglichen Lokanten, danach Mehrfachbindungen, dann Substituenten.',
  },
  groups: {
    label: 'Gruppen-Abgrenzung',
    short: 'Gruppen',
    tip: 'Zusammengesetzte Gruppen (Carboxyl, Ester, Amid, Phenol) immer als Ganzes erkennen – niemals zerlegen!',
  },
  iupac: {
    label: 'IUPAC-Regeln',
    short: 'IUPAC',
    tip: 'Substituenten alphabetisch ordnen (di-/tri- ignorieren), Bindestriche zwischen Zahl und Buchstabe setzen.',
  },
  isomerism: {
    label: 'Isomerie',
    short: 'Isomerie',
    tip: 'Erst Summenformel & Verknüpfung (Konstitution) prüfen, dann E/Z an C=C oder Spiegelbild-Deckung (Enantiomere).',
  },
  stereo: {
    label: 'CIP / Chiralität',
    short: 'CIP / R,S',
    tip: 'C* braucht 4 verschiedene Substituenten. CIP nach Ordnungszahl Z; zeigt Priorität 4 nach vorne (Keil), Ergebnis umdrehen!',
  },
};

export interface RankDef {
  id: string;
  name: string;
  minXp: number;
  subtitle: string;
}

export const ORGANIC_RANKS: RankDef[] = [
  { id: 'scout', name: 'Skelett-Scout', minXp: 0, subtitle: 'Liest Zickzack-Strukturen sicher' },
  { id: 'tracker', name: 'Ketten-Fährtenleser', minXp: 150, subtitle: 'Findet jede Hauptkette und Lokanten' },
  { id: 'groups', name: 'Gruppen-Kenner', minXp: 400, subtitle: 'Trennt Ester, Amide & Carboxyle fehlerfrei' },
  { id: 'architect', name: 'IUPAC-Architekt', minXp: 800, subtitle: 'Konstruiert komplexe Namen nach Regelwerk' },
  { id: 'stereo', name: 'Stereo-Stratege', minXp: 1350, subtitle: 'Beherrscht Isomerie, E/Z und CIP (R/S)' },
  { id: 'master', name: 'Organik-Meister', minXp: 2100, subtitle: 'Matura- und Studienbrücken-Niveau' },
];

export function getRankForXp(xp: number): {
  current: RankDef;
  next: RankDef | null;
  progress: number;
} {
  let idx = 0;
  for (let i = 0; i < ORGANIC_RANKS.length; i++) {
    if (xp >= ORGANIC_RANKS[i].minXp) idx = i;
  }
  const current = ORGANIC_RANKS[idx];
  const next = ORGANIC_RANKS[idx + 1] ?? null;
  if (!next) return { current, next: null, progress: 1 };
  const span = next.minXp - current.minXp;
  const progress = Math.max(0, Math.min(1, (xp - current.minXp) / span));
  return { current, next, progress };
}

export function createInitialOrganicState(): PersistedOrganicState {
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  return {
    darkMode: Boolean(prefersDark),
    xp: 0,
    totalSolved: 0,
    totalCorrect: 0,
    bestCombo: 0,
    weaknesses: {},
    categoryErrors: {
      chain: 0,
      numbering: 0,
      groups: 0,
      iupac: 0,
      isomerism: 0,
      stereo: 0,
    },
    highscores: [],
    duelLeaderboard: [],
  };
}

export function loadOrganicState(): PersistedOrganicState {
  const fallback = createInitialOrganicState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedOrganicState>;
    return {
      ...fallback,
      ...parsed,
      weaknesses: parsed.weaknesses ?? {},
      categoryErrors: {
        ...fallback.categoryErrors,
        ...(parsed.categoryErrors ?? {}),
      },
      highscores: Array.isArray(parsed.highscores) ? parsed.highscores : [],
      duelLeaderboard: Array.isArray(parsed.duelLeaderboard) ? parsed.duelLeaderboard : [],
    };
  } catch {
    return fallback;
  }
}

export function saveOrganicState(state: PersistedOrganicState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function recordOrganicAttempt(
  state: PersistedOrganicState,
  opts: {
    moleculeId: string;
    isCorrect: boolean;
    xpGain: number;
    combo: number;
    errorCategory?: OrganicErrorCategory;
    usedHint?: boolean;
  }
): PersistedOrganicState {
  const prev = state.weaknesses[opts.moleculeId] ?? {
    moleculeId: opts.moleculeId,
    mistakes: 0,
    hintsUsed: 0,
    streak: 0,
    lastSeen: 0,
  };

  const nextWeakness = {
    ...prev,
    mistakes: opts.isCorrect ? prev.mistakes : prev.mistakes + 1,
    hintsUsed: opts.usedHint ? prev.hintsUsed + 1 : prev.hintsUsed,
    streak: opts.isCorrect && !opts.usedHint ? prev.streak + 1 : 0,
    lastSeen: Date.now(),
  };

  const nextCategoryErrors = { ...state.categoryErrors };
  if (!opts.isCorrect && opts.errorCategory) {
    nextCategoryErrors[opts.errorCategory] =
      (nextCategoryErrors[opts.errorCategory] ?? 0) + 1;
  }

  return {
    ...state,
    xp: state.xp + opts.xpGain,
    totalSolved: state.totalSolved + 1,
    totalCorrect: state.totalCorrect + (opts.isCorrect ? 1 : 0),
    bestCombo: Math.max(state.bestCombo, opts.combo),
    weaknesses: {
      ...state.weaknesses,
      [opts.moleculeId]: nextWeakness,
    },
    categoryErrors: nextCategoryErrors,
  };
}

export function recordSpickzettelUsage(
  state: PersistedOrganicState,
  moleculeId: string
): PersistedOrganicState {
  const prev = state.weaknesses[moleculeId] ?? {
    moleculeId,
    mistakes: 0,
    hintsUsed: 0,
    streak: 0,
    lastSeen: 0,
  };
  return {
    ...state,
    weaknesses: {
      ...state.weaknesses,
      [moleculeId]: {
        ...prev,
        hintsUsed: prev.hintsUsed + 1,
        streak: 0,
        lastSeen: Date.now(),
      },
    },
  };
}

export function addHighscore(
  state: PersistedOrganicState,
  entry: Omit<HighscoreEntry, 'id' | 'date'>
): PersistedOrganicState {
  const nextEntry: HighscoreEntry = {
    ...entry,
    id: `hs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    date: Date.now(),
  };
  const nextList = [nextEntry, ...state.highscores]
    .sort((a, b) => b.score - a.score || b.accuracy - a.accuracy)
    .slice(0, 30);
  return { ...state, highscores: nextList };
}

export function addDuelLeaderboardEntry(
  state: PersistedOrganicState,
  entry: Omit<DuelLeaderboardEntry, 'id' | 'date'>
): PersistedOrganicState {
  const nextEntry: DuelLeaderboardEntry = {
    ...entry,
    id: `dl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    date: Date.now(),
  };
  const nextList = [nextEntry, ...state.duelLeaderboard]
    .sort((a, b) => b.score - a.score || a.timeSec - b.timeSec)
    .slice(0, 40);
  return { ...state, duelLeaderboard: nextList };
}

export function getWeakMoleculeIds(state: PersistedOrganicState): string[] {
  return Object.values(state.weaknesses)
    .filter((w) => w.mistakes > 0 || w.hintsUsed > 0)
    .filter((w) => w.streak < 3)
    .sort((a, b) => b.mistakes * 2 + b.hintsUsed - (a.mistakes * 2 + a.hintsUsed))
    .map((w) => w.moleculeId);
}

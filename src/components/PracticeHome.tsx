import React from 'react';
import {
  BookOpen,
  Blocks,
  Flame,
  Heart,
  Layers,
  Play,
  Radar,
  Route,
  Shuffle,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { hapticTap } from '../utils/haptics';
import type {
  GameMode,
  LevelId,
  OrganicFocusFilter,
  OrganicPracticeMode,
} from '../types/organic';

interface PracticeHomeProps {
  level: LevelId;
  practiceMode: OrganicPracticeMode;
  gameMode: GameMode;
  focus: OrganicFocusFilter;
  moleculeCountByLevel: Record<LevelId, number>;
  weakCount: number;
  onChangeLevel: (lvl: LevelId) => void;
  onChangePracticeMode: (mode: OrganicPracticeMode) => void;
  onChangeGameMode: (mode: GameMode) => void;
  onClearFocus: () => void;
  onStart: () => void;
  onStartWeaknessDrill: () => void;
}

const LEVELS: { id: LevelId; title: string; subtitle: string; badge: string }[] = [
  {
    id: 1,
    title: 'Stufe 1',
    subtitle: 'SEK 2 Einstieg',
    badge: 'Alkane · Alkene · Alkohole',
  },
  {
    id: 2,
    title: 'Stufe 2',
    subtitle: 'Kernstoff',
    badge: 'Carbonyle · Ester · Ringe',
  },
  {
    id: 3,
    title: 'Stufe 3',
    subtitle: 'Biochemie & Stereo',
    badge: 'Prioritäten · E/Z · CIP (R/S)',
  },
];

const FOCUS_LABELS: Record<Exclude<OrganicFocusFilter, 'all'>, string> = {
  rings: 'Fokus: Ringe & Aromaten',
  biochem: 'Fokus: Biochemie & Biomoleküle',
  isomerism: 'Fokus: Isomerie & E/Z',
  chiral: 'Fokus: Chiralität & CIP (R/S)',
};

export const PracticeHome: React.FC<PracticeHomeProps> = ({
  level,
  practiceMode,
  gameMode,
  focus,
  moleculeCountByLevel,
  weakCount,
  onChangeLevel,
  onChangePracticeMode,
  onChangeGameMode,
  onClearFocus,
  onStart,
  onStartWeaknessDrill,
}) => {
  const expertMeta =
    level === 1
      ? { title: 'Fehler & Isomerie', desc: 'Swipe-Fehler · Vergleiche' }
      : level === 2
        ? { title: 'Fehler & Isomerie', desc: 'Fehlersuche · Konstitution' }
        : { title: 'Isomerie & CIP', desc: 'E/Z · Chiralität · R/S' };

  const coreModes: {
    id: Exclude<OrganicPracticeMode, 'mixed'>;
    title: string;
    desc: string;
    Icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'groups',
      title: 'Gruppen-Radar',
      desc: 'Erkennen & Antippen',
      Icon: Radar,
    },
    {
      id: 'chain',
      title: 'Ketten-Trace',
      desc: 'Hauptkette & C-1',
      Icon: Route,
    },
    {
      id: 'iupac',
      title: 'IUPAC-Baukasten',
      desc: 'Namen zusammensetzen',
      Icon: Blocks,
    },
    {
      id: 'expert',
      title: expertMeta.title,
      desc: expertMeta.desc,
      Icon: Layers,
    },
  ];

  const gameModes: {
    id: GameMode;
    label: string;
    sub: string;
    Icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'free', label: 'Freies Üben', sub: 'Ohne Zeitdruck', Icon: BookOpen },
    { id: 'sprint', label: '90s Sprint', sub: 'Kombo-Multi', Icon: Timer },
    { id: 'survival', label: 'Überleben', sub: '3 Herzen', Icon: Heart },
  ];

  return (
    <div className="flex-1 overflow-y-auto px-3.5 pt-2.5 pb-24 max-w-lg mx-auto w-full space-y-3">
      {focus !== 'all' && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/90 dark:bg-indigo-950/50 px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span className="text-xs font-extrabold text-indigo-800 dark:text-indigo-200 truncate">
              {FOCUS_LABELS[focus]}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onClearFocus();
            }}
            aria-label="Fokus aufheben"
            className="p-1 rounded-lg text-indigo-500 hover:text-indigo-800 dark:hover:text-indigo-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 1. Niveau / Stufe */}
      <section className="space-y-1.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            1. Kompetenzstufe
          </h2>
          <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 tabular-nums">
            {moleculeCountByLevel[level]} Moleküle
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {LEVELS.map((lvl) => {
            const active = level === lvl.id;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => {
                  hapticTap();
                  onChangeLevel(lvl.id);
                }}
                className={`min-h-[68px] rounded-xl border p-2 text-left transition flex flex-col justify-between cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-indigo-400'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold">{lvl.title}</span>
                  <span
                    className={`text-[10px] font-bold tabular-nums ${
                      active ? 'text-indigo-100' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {moleculeCountByLevel[lvl.id]}
                  </span>
                </div>
                <div>
                  <div
                    className={`text-[11px] font-bold leading-tight ${
                      active ? 'text-white' : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {lvl.subtitle}
                  </div>
                  <div
                    className={`text-[9.5px] leading-tight mt-0.5 line-clamp-1 ${
                      active ? 'text-indigo-100' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {lvl.badge}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Trainingsmodul */}
      <section className="space-y-1.5">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
          2. Trainingsmodus
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {coreModes.map(({ id, title, desc, Icon }) => {
            const active = practiceMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  hapticTap();
                  onChangePracticeMode(id);
                }}
                className={`min-h-[62px] rounded-xl border px-3 py-2 text-left transition flex items-start gap-2.5 cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/90 dark:bg-indigo-950/50 text-indigo-900 dark:text-indigo-100 ring-1 ring-indigo-500'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-indigo-400'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center mt-0.5 ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold leading-tight truncate">{title}</div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 line-clamp-2">
                    {desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Full-width Misch-Modus directly below 2x2 grid */}
        <button
          type="button"
          onClick={() => {
            hapticTap();
            onChangePracticeMode('mixed');
          }}
          className={`w-full min-h-[48px] rounded-xl border px-3 py-2 text-left transition flex items-center justify-between gap-2.5 cursor-pointer ${
            practiceMode === 'mixed'
              ? 'border-teal-600 bg-teal-50/90 dark:bg-teal-950/45 text-teal-900 dark:text-teal-100 ring-1 ring-teal-500'
              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-teal-400'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${
                practiceMode === 'mixed'
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Shuffle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-extrabold leading-tight">
                Misch-Modus (Alle Themen der Stufe)
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 truncate">
                Wechselt automatisch zwischen Gruppen, Ketten, IUPAC & Spezialaufgaben
              </div>
            </div>
          </div>
          {practiceMode === 'mixed' && (
            <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wide text-teal-700 dark:text-teal-300">
              Aktiv
            </span>
          )}
        </button>
      </section>

      {/* 3. Spielmodus */}
      <section className="space-y-1.5">
        <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-0.5">
          3. Spielmodus
        </h2>
        <div className="grid grid-cols-3 gap-2">
          {gameModes.map(({ id, label, sub, Icon }) => {
            const active = gameMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  hapticTap();
                  onChangeGameMode(id);
                }}
                className={`min-h-[54px] rounded-xl border px-2 py-2 flex flex-col items-center justify-center text-center transition cursor-pointer ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 ring-1 ring-indigo-500'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                }`}
              >
                <div className="flex items-center gap-1 text-xs font-extrabold">
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </div>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{sub}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Primary CTA */}
      <div className="pt-1 space-y-2">
        <button
          type="button"
          onClick={() => {
            hapticTap();
            onStart();
          }}
          className="w-full min-h-[50px] rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Training starten</span>
        </button>

        {weakCount > 0 && (
          <button
            type="button"
            onClick={() => {
              hapticTap();
              onStartWeaknessDrill();
            }}
            className="w-full min-h-[42px] rounded-xl border border-amber-300/90 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200 text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Flame className="w-4 h-4 text-amber-500" />
            <span>
              Schwächen-Drill ({weakCount} {weakCount === 1 ? 'Molekül' : 'Moleküle'} fällig)
            </span>
          </button>
        )}
      </div>
    </div>
  );
};

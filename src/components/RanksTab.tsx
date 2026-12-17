import React, { useState } from 'react';
import { Award, CheckCircle2, Flame, Trophy } from 'lucide-react';
import { getRankForXp, ORGANIC_RANKS } from '../engine/organicStorage';
import { hapticTap } from '../utils/haptics';
import type { LevelId, OrganicPracticeMode, PersistedOrganicState } from '../types/organic';

interface RanksTabProps {
  state: PersistedOrganicState;
}

const MODE_LABELS: Record<OrganicPracticeMode, string> = {
  groups: 'Gruppen-Radar',
  chain: 'Ketten-Trace',
  iupac: 'IUPAC-Baukasten',
  expert: 'Fehler · Isomerie · CIP',
  mixed: 'Misch-Modus',
};

export const RanksTab: React.FC<RanksTabProps> = ({ state }) => {
  const [filterLevel, setFilterLevel] = useState<LevelId | 'all'>('all');

  const rankInfo = getRankForXp(state.xp);
  const accuracy =
    state.totalSolved > 0 ? Math.round((state.totalCorrect / state.totalSolved) * 100) : 0;

  const filteredScores = state.highscores.filter(
    (h) => filterLevel === 'all' || h.level === filterLevel
  );

  return (
    <div className="flex-1 overflow-y-auto px-3.5 pt-3 pb-24 max-w-lg mx-auto w-full space-y-3.5">
      {/* Rank Progress Card */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Aktueller Rang
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white leading-tight truncate">
              {rankInfo.current.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
              {rankInfo.current.subtitle}
            </p>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-slate-700 dark:text-slate-200 tabular-nums">{state.xp} XP</span>
            <span className="text-slate-400 dark:text-slate-500 tabular-nums">
              {rankInfo.next ? `Nächster Rang: ${rankInfo.next.name} (${rankInfo.next.minXp} XP)` : 'Höchster Rang erreicht!'}
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all"
              style={{ width: `${Math.round(rankInfo.progress * 100)}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 text-center">
            <div className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">Gelöst</div>
            <div className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
              {state.totalSolved}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 text-center">
            <div className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">Quote</div>
            <div className="text-lg font-extrabold text-teal-600 dark:text-teal-400 tabular-nums">
              {accuracy}%
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 text-center">
            <div className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-center gap-0.5">
              <Flame className="w-3 h-3 text-amber-500" />
              Kombo
            </div>
            <div className="text-lg font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
              {state.bestCombo}
            </div>
          </div>
        </div>
      </section>

      {/* Rank ladder */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Organik-Karriereleiter
        </h3>
        <div className="space-y-1.5">
          {ORGANIC_RANKS.map((rank) => {
            const reached = state.xp >= rank.minXp;
            const isCurrent = rank.id === rankInfo.current.id;
            return (
              <div
                key={rank.id}
                className={`rounded-xl px-3 py-2 flex items-center justify-between gap-2 border ${
                  isCurrent
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                    : 'border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      reached ? 'text-teal-600 dark:text-teal-400' : 'text-slate-300 dark:text-slate-700'
                    }`}
                  />
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-extrabold truncate ${
                        reached
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {rank.name}
                    </div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                      {rank.subtitle}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                  {rank.minXp} XP
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Highscores */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Bestleistungen
            </h3>
          </div>
          <div className="flex gap-1">
            {(['all', 1, 2, 3] as const).map((lvl) => (
              <button
                key={String(lvl)}
                type="button"
                onClick={() => {
                  hapticTap();
                  setFilterLevel(lvl);
                }}
                className={`px-2 py-1 rounded-lg text-[10.5px] font-extrabold cursor-pointer ${
                  filterLevel === lvl
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {lvl === 'all' ? 'Alle' : `S${lvl}`}
              </button>
            ))}
          </div>
        </div>

        {filteredScores.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-3">
            Noch keine Sessions abgeschlossen. Starte ein Training, um Highscores zu sammeln!
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredScores.slice(0, 12).map((hs) => (
              <div key={hs.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                    Stufe {hs.level} · {MODE_LABELS[hs.practiceMode]}
                  </div>
                  <div className="text-[10.5px] text-slate-400 dark:text-slate-500">
                    {hs.gameMode === 'duel'
                      ? `Duell ${hs.seed ?? ''}`
                      : hs.gameMode === 'sprint'
                        ? '90s Sprint'
                        : hs.gameMode === 'survival'
                          ? 'Überleben'
                          : 'Freies Üben'}{' '}
                    · {hs.solved} Aufgaben · {hs.accuracy}%
                  </div>
                </div>
                <div className="shrink-0 text-sm font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {hs.score} Pkt
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

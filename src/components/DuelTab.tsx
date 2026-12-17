import React, { useState } from 'react';
import { Copy, Check, Dices, Play, Swords, Trophy, Clock } from 'lucide-react';
import { generateDuelSeed, parseDuelSeed } from '../engine/prng';
import { hapticTap } from '../utils/haptics';
import type { DuelLeaderboardEntry, LevelId } from '../types/organic';

interface DuelTabProps {
  initialLevel: LevelId;
  leaderboard: DuelLeaderboardEntry[];
  onStartDuel: (seed: string, level: LevelId) => void;
}

export const DuelTab: React.FC<DuelTabProps> = ({
  initialLevel,
  leaderboard,
  onStartDuel,
}) => {
  const [level, setLevel] = useState<LevelId>(initialLevel);
  const [seedInput, setSeedInput] = useState<string>(() => generateDuelSeed(initialLevel));
  const [copied, setCopied] = useState(false);

  const handleLevelSwitch = (nextLvl: LevelId) => {
    hapticTap();
    setLevel(nextLvl);
    setSeedInput(generateDuelSeed(nextLvl));
  };

  const handleRollSeed = () => {
    hapticTap();
    setSeedInput(generateDuelSeed(level));
  };

  const parsed = parseDuelSeed(seedInput);
  const effectiveLevel = parsed.level ?? level;
  const effectiveSeed = parsed.normalized || generateDuelSeed(level);

  const handleCopyLink = async () => {
    hapticTap();
    try {
      const url = new URL(window.location.href);
      url.search = '';
      url.searchParams.set('seed', effectiveSeed);
      url.searchParams.set('level', String(effectiveLevel));
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const matchingSeedEntries = leaderboard.filter((e) => e.seed === effectiveSeed);
  const displayedBoard = matchingSeedEntries.length > 0 ? matchingSeedEntries : leaderboard.slice(0, 10);

  return (
    <div className="flex-1 overflow-y-auto px-3.5 pt-3 pb-24 max-w-lg mx-auto w-full space-y-3.5">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Swords className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
              Klassen-Duell (Seed)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
              Alle mit demselben Seed erhalten exakt dieselben 15 gemischten Aufgaben – 100 % offline ohne Server.
            </p>
          </div>
        </div>

        {/* Level selector */}
        <div className="grid grid-cols-3 gap-1.5">
          {([1, 2, 3] as LevelId[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => handleLevelSwitch(lvl)}
              className={`min-h-[38px] rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                effectiveLevel === lvl
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              Stufe {lvl}
            </button>
          ))}
        </div>

        {/* Seed input + dice + copy */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Duell-Code (Seed)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value.toUpperCase())}
              placeholder="z.B. O2-4918"
              maxLength={12}
              className="flex-1 min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-sm font-extrabold tracking-wider text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={handleRollSeed}
              aria-label="Neuen Seed würfeln"
              className="w-11 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:border-indigo-500 cursor-pointer"
            >
              <Dices className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              aria-label="Duell-Link kopieren"
              className="w-11 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:border-indigo-500 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-teal-600" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          {copied && (
            <p className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
              Duell-Link in die Zwischenablage kopiert!
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            hapticTap();
            onStartDuel(effectiveSeed, effectiveLevel);
          }}
          className="w-full min-h-[48px] rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>15-Aufgaben-Duell starten</span>
        </button>
      </div>

      {/* Local Leaderboard */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              {matchingSeedEntries.length > 0
                ? `Rangliste · ${effectiveSeed}`
                : 'Lokale Klassen-Rangliste'}
            </h3>
          </div>
          <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
            {displayedBoard.length} Einträge
          </span>
        </div>

        {displayedBoard.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
            Noch keine Duell-Ergebnisse gespeichert. Starte ein Klassen-Duell und trage dein Ergebnis ein!
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {displayedBoard.map((entry, idx) => (
              <div key={entry.id} className="py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-[11px] font-extrabold tabular-nums ${
                      idx === 0
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
                        : idx === 1
                          ? 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
                          : idx === 2
                            ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300'
                            : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                      {entry.name}
                    </div>
                    <div className="text-[10.5px] font-mono text-slate-400 dark:text-slate-500 flex items-center gap-2">
                      <span>{entry.seed}</span>
                      <span>· {entry.accuracy}%</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        {entry.timeSec}s
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {entry.score} Pkt
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

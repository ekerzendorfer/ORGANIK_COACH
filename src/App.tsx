import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Flame,
  Hexagon,
  Moon,
  Settings,
  Sun,
  Swords,
} from 'lucide-react';
import { PracticeHome } from './components/PracticeHome';
import { ExerciseSession } from './components/ExerciseSession';
import { DuelTab } from './components/DuelTab';
import { WeaknessTab } from './components/WeaknessTab';
import { RanksTab } from './components/RanksTab';
import { TeacherPresetModal } from './components/TeacherPresetModal';
import {
  addDuelLeaderboardEntry,
  addHighscore,
  getWeakMoleculeIds,
  loadOrganicState,
  recordOrganicAttempt,
  recordSpickzettelUsage,
  saveOrganicState,
} from './engine/organicStorage';
import { parseDuelSeed } from './engine/prng';
import { usePWAInstall } from './hooks/usePWAInstall';
import { hapticTap } from './utils/haptics';
import type {
  GameMode,
  LevelId,
  MoleculesDatabase,
  NavTab,
  OrganicErrorCategory,
  OrganicFocusFilter,
  OrganicPracticeMode,
  PersistedOrganicState,
  TeacherPreset,
} from './types/organic';

interface ActiveSessionConfig {
  level: LevelId;
  practiceMode: OrganicPracticeMode;
  gameMode: GameMode | 'duel';
  focus: OrganicFocusFilter;
  duelSeed?: string;
  onlyMoleculeIds?: string[];
}

export function App() {
  const [db, setDb] = useState<MoleculesDatabase | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [state, setState] = useState<PersistedOrganicState>(() => loadOrganicState());
  const [activeTab, setActiveTab] = useState<NavTab>('practice');
  const [level, setLevel] = useState<LevelId>(1);
  const [practiceMode, setPracticeMode] = useState<OrganicPracticeMode>('mixed');
  const [gameMode, setGameMode] = useState<GameMode>('free');
  const [focus, setFocus] = useState<OrganicFocusFilter>('all');
  const [session, setSession] = useState<ActiveSessionConfig | null>(null);
  const [presetModalOpen, setPresetModalOpen] = useState(false);

  const { isInstallable: canInstall, isInstalled, isIOS, install: promptInstall } = usePWAInstall();

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    saveOrganicState(state);
  }, [state]);

  // Load molecules database via strictly relative path
  useEffect(() => {
    let cancelled = false;
    fetch('./molecules_db.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<MoleculesDatabase>;
      })
      .then((data) => {
        if (!cancelled) setDb(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : 'Molekül-Datenbank konnte nicht geladen werden.'
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Parse URL query parameters (?level=2&mode=iupac&focus=rings&seed=O2-4918)
  useEffect(() => {
    if (!db) return;
    const params = new URLSearchParams(window.location.search);
    const seedParam = params.get('seed');
    const levelParam = params.get('level');
    const modeParam = params.get('mode');
    const focusParam = params.get('focus');

    let parsedLevel: LevelId | null = null;
    if (levelParam === '1' || levelParam === '2' || levelParam === '3') {
      parsedLevel = Number(levelParam) as LevelId;
      setLevel(parsedLevel);
    }

    if (
      modeParam === 'groups' ||
      modeParam === 'chain' ||
      modeParam === 'iupac' ||
      modeParam === 'expert' ||
      modeParam === 'mixed'
    ) {
      setPracticeMode(modeParam);
    }

    if (
      focusParam === 'all' ||
      focusParam === 'rings' ||
      focusParam === 'biochem' ||
      focusParam === 'isomerism' ||
      focusParam === 'chiral'
    ) {
      setFocus(focusParam);
    }

    if (seedParam) {
      const parsed = parseDuelSeed(seedParam);
      const targetLevel = parsed.level ?? parsedLevel ?? 2;
      setLevel(targetLevel);
      setSession({
        level: targetLevel,
        practiceMode: 'mixed',
        gameMode: 'duel',
        focus: 'all',
        duelSeed: parsed.normalized,
      });
    }
  }, [db]);

  const moleculeCountByLevel = useMemo<Record<LevelId, number>>(() => {
    if (!db) return { 1: 0, 2: 0, 3: 0 };
    return {
      1: db.molecules.filter((m) => m.level === 1).length,
      2: db.molecules.filter((m) => m.level === 2).length,
      3: db.molecules.filter((m) => m.level === 3).length,
    };
  }, [db]);

  const weakIds = useMemo(() => getWeakMoleculeIds(state), [state]);

  const handleRecordAttempt = useCallback(
    (opts: {
      moleculeId: string;
      isCorrect: boolean;
      xpGain: number;
      combo: number;
      errorCategory?: OrganicErrorCategory;
      usedHint?: boolean;
    }) => {
      setState((prev) => recordOrganicAttempt(prev, opts));
    },
    []
  );

  const handleUseSpickzettel = useCallback((moleculeId: string) => {
    setState((prev) => recordSpickzettelUsage(prev, moleculeId));
  }, []);

  const handleSessionFinish = useCallback(
    (summary: {
      score: number;
      solved: number;
      correct: number;
      accuracy: number;
      timeSec: number;
      seed?: string;
    }) => {
      if (!session || summary.solved <= 0) return;
      setState((prev) =>
        addHighscore(prev, {
          level: session.level,
          practiceMode: session.practiceMode,
          gameMode: session.gameMode,
          score: summary.score,
          accuracy: summary.accuracy,
          solved: summary.solved,
          seed: summary.seed,
        })
      );
    },
    [session]
  );

  const handleSaveDuelScore = useCallback(
    (entry: {
      name: string;
      seed: string;
      level: LevelId;
      score: number;
      accuracy: number;
      timeSec: number;
    }) => {
      setState((prev) => addDuelLeaderboardEntry(prev, entry));
    },
    []
  );

  const handleApplyPreset = (preset: TeacherPreset) => {
    setLevel(preset.level);
    setPracticeMode(preset.practiceMode);
    setFocus(preset.focus);
    setSession(null);
    setActiveTab('practice');
    setPresetModalOpen(false);
  };

  const handleStartWeaknessDrill = (ids: string[]) => {
    if (ids.length === 0) return;
    setSession({
      level,
      practiceMode: 'mixed',
      gameMode: 'free',
      focus: 'all',
      onlyMoleculeIds: ids,
    });
  };

  const navItems: {
    id: NavTab;
    label: string;
    Icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'practice', label: 'Üben', Icon: BookOpen },
    { id: 'duel', label: 'Duell', Icon: Swords },
    { id: 'weakness', label: 'Schwächen', Icon: Flame, badge: weakIds.length },
    { id: 'ranks', label: 'Ränge', Icon: Award },
  ];

  return (
    <div className="h-dvh w-full flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-50 no-select">
      {/* Compact fixed top header */}
      <header className="shrink-0 h-13 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm z-40">
        <div className="max-w-lg mx-auto h-full px-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              hapticTap();
              setSession(null);
              setActiveTab('practice');
            }}
            className="flex items-center gap-2 min-w-0 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Hexagon className="w-4.5 h-4.5 stroke-[2.4]" />
            </div>
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="text-sm font-black tracking-tight text-slate-900 dark:text-white truncate">
                ORGANIK-COACH
              </span>
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                v1.0
              </span>
            </div>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Dark Mode umschalten"
              onClick={() => {
                hapticTap();
                setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
              }}
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:border-indigo-400 cursor-pointer"
            >
              {state.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              aria-label="Lehrkraft-Preset & Einstellungen"
              onClick={() => {
                hapticTap();
                setPresetModalOpen(true);
              }}
              className="w-9 h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:border-indigo-400 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {loadError ? (
        <div className="flex-1 flex items-center justify-center px-6 text-center">
          <div className="max-w-sm rounded-2xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 p-5 space-y-2">
            <h2 className="text-sm font-extrabold text-rose-700 dark:text-rose-300">
              Datenbank konnte nicht geladen werden
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{loadError}</p>
          </div>
        </div>
      ) : !db ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400">
          <Hexagon className="w-8 h-8 text-indigo-500 animate-pulse" />
          <span className="text-xs font-bold">Lade Molekül-Datenbank …</span>
        </div>
      ) : session ? (
        <ExerciseSession
          db={db}
          state={state}
          level={session.level}
          practiceMode={session.practiceMode}
          gameMode={session.gameMode}
          focus={session.focus}
          duelSeed={session.duelSeed}
          onlyMoleculeIds={session.onlyMoleculeIds}
          onRecordAttempt={handleRecordAttempt}
          onUseSpickzettel={handleUseSpickzettel}
          onSessionFinish={handleSessionFinish}
          onSaveDuelScore={handleSaveDuelScore}
          onExit={() => setSession(null)}
        />
      ) : (
        <>
          {activeTab === 'practice' && (
            <PracticeHome
              level={level}
              practiceMode={practiceMode}
              gameMode={gameMode}
              focus={focus}
              moleculeCountByLevel={moleculeCountByLevel}
              weakCount={weakIds.length}
              onChangeLevel={setLevel}
              onChangePracticeMode={setPracticeMode}
              onChangeGameMode={setGameMode}
              onClearFocus={() => setFocus('all')}
              onStart={() =>
                setSession({
                  level,
                  practiceMode,
                  gameMode,
                  focus,
                })
              }
              onStartWeaknessDrill={() => handleStartWeaknessDrill(weakIds)}
            />
          )}

          {activeTab === 'duel' && (
            <DuelTab
              initialLevel={level}
              leaderboard={state.duelLeaderboard}
              onStartDuel={(seed, duelLevel) =>
                setSession({
                  level: duelLevel,
                  practiceMode: 'mixed',
                  gameMode: 'duel',
                  focus: 'all',
                  duelSeed: seed,
                })
              }
            />
          )}

          {activeTab === 'weakness' && (
            <WeaknessTab
              db={db}
              state={state}
              onTrainWeakMolecules={handleStartWeaknessDrill}
            />
          )}

          {activeTab === 'ranks' && <RanksTab state={state} />}

          {/* Fixed Bottom Navigation */}
          <nav
            aria-label="Hauptnavigation"
            className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md bottom-bar-safe"
          >
            <div className="max-w-lg mx-auto px-2 pt-1.5 grid grid-cols-4 gap-1">
              {navItems.map(({ id, label, Icon, badge }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      hapticTap();
                      setActiveTab(id);
                    }}
                    className={`relative min-h-[46px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
                      active
                        ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <div className="relative">
                      <Icon className="w-5 h-5" />
                      {badge !== undefined && badge > 0 && (
                        <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-white text-[9.5px] font-extrabold flex items-center justify-center tabular-nums">
                          {badge > 9 ? '9+' : badge}
                        </span>
                      )}
                    </div>
                    <span className="text-[10.5px] font-extrabold leading-none">{label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </>
      )}

      {/* Teacher Preset & PWA Modal */}
      {presetModalOpen && (
        <TeacherPresetModal
          currentPreset={{ level, practiceMode, focus }}
          canInstall={canInstall}
          isInstalled={isInstalled}
          isIOS={isIOS}
          onInstall={promptInstall}
          onApply={handleApplyPreset}
          onClose={() => setPresetModalOpen(false)}
        />
      )}
    </div>
  );
}

export default App;

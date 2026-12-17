import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Copy,
  Flame,
  Heart,
  RotateCcw,
  Share2,
  Sparkles,
  Timer,
  Trash2,
  XCircle,
} from 'lucide-react';
import { MoleculeCanvas } from './MoleculeCanvas';
import { OrganicSwipeCard } from './OrganicSwipeCard';
import {
  areAtomsBonded,
  ERROR_CARD_CATEGORY_LABELS,
  formatMoleculeHeaderName,
  getAlkaneStem,
  getBestHintForMolecule,
  getCatalogItem,
  ISOMER_RELATION_LABELS,
  mapErrorCardCategoryToOrganic,
  validateChainNumbering,
  validateChainTrace,
  validateChiralScan,
  validateCipConfig,
  validateGroupIdentify,
  validateGroupTap,
  validateIupacBuild,
} from '../engine/organicEngine';
import { generateDuelDeck, generateOrganicTask } from '../engine/organicTaskGenerator';
import { getRankForXp } from '../engine/organicStorage';
import { hapticError, hapticSuccess, hapticTap } from '../utils/haptics';
import type {
  ErrorCardCategory,
  GameMode,
  IndexedChip,
  IsomerRelation,
  LevelId,
  MoleculesDatabase,
  OrganicErrorCategory,
  OrganicFocusFilter,
  OrganicPracticeMode,
  OrganicTask,
  PersistedOrganicState,
} from '../types/organic';

export interface ExerciseSessionProps {
  db: MoleculesDatabase;
  state: PersistedOrganicState;
  level: LevelId;
  practiceMode: OrganicPracticeMode;
  gameMode: GameMode | 'duel';
  focus?: OrganicFocusFilter;
  duelSeed?: string;
  onlyMoleculeIds?: string[];
  onRecordAttempt: (opts: {
    moleculeId: string;
    isCorrect: boolean;
    xpGain: number;
    combo: number;
    errorCategory?: OrganicErrorCategory;
    usedHint?: boolean;
  }) => void;
  onUseSpickzettel: (moleculeId: string) => void;
  onSessionFinish: (summary: {
    score: number;
    solved: number;
    correct: number;
    accuracy: number;
    timeSec: number;
    seed?: string;
  }) => void;
  onSaveDuelScore?: (entry: {
    name: string;
    seed: string;
    level: LevelId;
    score: number;
    accuracy: number;
    timeSec: number;
  }) => void;
  onExit: () => void;
}

interface FeedbackState {
  ok: boolean;
  title: string;
  detail: string;
  commonNameBadge?: string | null;
}

const MODE_SHORT_LABEL: Record<OrganicPracticeMode, string> = {
  groups: 'Gruppen-Radar',
  chain: 'Ketten-Trace',
  iupac: 'IUPAC-Baukasten',
  expert: 'Fehler · Isomerie · CIP',
  mixed: 'Misch-Modus',
};

export const ExerciseSession: React.FC<ExerciseSessionProps> = ({
  db,
  state,
  level,
  practiceMode,
  gameMode,
  focus = 'all',
  duelSeed,
  onlyMoleculeIds,
  onRecordAttempt,
  onUseSpickzettel,
  onSessionFinish,
  onSaveDuelScore,
  onExit,
}) => {
  const isDuel = gameMode === 'duel';
  const duelDeck = useMemo(
    () => (isDuel && duelSeed ? generateDuelDeck(db, level, duelSeed) : null),
    [db, isDuel, duelSeed, level]
  );

  const [stepIdx, setStepIdx] = useState(0);
  const [recentMolIds, setRecentMolIds] = useState<string[]>([]);
  const [task, setTask] = useState<OrganicTask>(() => {
    if (duelDeck && duelDeck.length > 0) return duelDeck[0];
    return generateOrganicTask({
      db,
      level,
      practiceMode,
      focus,
      weaknesses: state.weaknesses,
      onlyMoleculeIds,
      stepIndex: 0,
    });
  });

  const [score, setScore] = useState(0);
  const [solved, setSolved] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(90);
  const [finished, setFinished] = useState(false);
  const startTimeRef = useRef(Date.now());
  const [elapsedSec, setElapsedSec] = useState(0);

  const [checked, setChecked] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [usedHintThisTask, setUsedHintThisTask] = useState(false);

  const [tappedAtomId, setTappedAtomId] = useState<string | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);

  const [chainStep, setChainStep] = useState<'trace' | 'number'>('trace');
  const [tracedChain, setTracedChain] = useState<string[]>([]);
  const [numberedChain, setNumberedChain] = useState<string[]>([]);
  const [chosenEnd, setChosenEnd] = useState<'A' | 'B' | null>(null);

  const [selectedChips, setSelectedChips] = useState<IndexedChip[]>([]);
  const [selectedRelation, setSelectedRelation] = useState<IsomerRelation | null>(null);
  const [chiralPick, setChiralPick] = useState<string | 'ACHIRAL' | null>(null);

  const [cipStep, setCipStep] = useState<'order' | 'rs'>('order');
  const [cipOrderedIds, setCipOrderedIds] = useState<string[]>([]);
  const [cipStep1Note, setCipStep1Note] = useState<{ ok: boolean; text: string } | null>(null);
  const [cipStep1HadMistake, setCipStep1HadMistake] = useState(false);
  const [selectedRS, setSelectedRS] = useState<'R' | 'S' | null>(null);

  const [playerName, setPlayerName] = useState('');
  const [duelSaved, setDuelSaved] = useState(false);
  const [copiedResult, setCopiedResult] = useState(false);

  const resetTaskUi = useCallback(() => {
    setChecked(false);
    setFeedback(null);
    setHintOpen(false);
    setUsedHintThisTask(false);
    setTappedAtomId(null);
    setSelectedGroupId(null);
    setChainStep('trace');
    setTracedChain([]);
    setNumberedChain([]);
    setChosenEnd(null);
    setSelectedChips([]);
    setSelectedRelation(null);
    setChiralPick(null);
    setCipStep('order');
    setCipOrderedIds([]);
    setCipStep1Note(null);
    setCipStep1HadMistake(false);
    setSelectedRS(null);
  }, []);

  const triggerFinish = useCallback(
    (finalScore: number, finalSolved: number, finalCorrect: number) => {
      const sec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      setElapsedSec(sec);
      setFinished(true);
      const accuracy = finalSolved > 0 ? Math.round((finalCorrect / finalSolved) * 100) : 0;
      onSessionFinish({
        score: finalScore,
        solved: finalSolved,
        correct: finalCorrect,
        accuracy,
        timeSec: sec,
        seed: duelSeed,
      });
    },
    [duelSeed, onSessionFinish]
  );

  useEffect(() => {
    if (gameMode !== 'sprint' || finished) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          triggerFinish(score, solved, correctCount);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [gameMode, finished, score, solved, correctCount, triggerFinish]);

  const multiplier = Math.min(4, 1 + Math.floor(combo / 3));

  const finalizeOutcome = useCallback(
    (opts: {
      ok: boolean;
      title: string;
      detail: string;
      errorCategory?: OrganicErrorCategory;
      commonNameBadge?: string | null;
    }) => {
      if (checked) return;
      setChecked(true);
      setFeedback({
        ok: opts.ok,
        title: opts.title,
        detail: opts.detail,
        commonNameBadge: opts.commonNameBadge,
      });

      const nextSolved = solved + 1;
      const nextCorrect = opts.ok ? correctCount + 1 : correctCount;
      const nextCombo = opts.ok ? combo + 1 : 0;
      const nextMult = Math.min(4, 1 + Math.floor(combo / 3));
      const basePts = opts.ok ? (usedHintThisTask ? 6 : 10) : 0;
      const gain = basePts * (gameMode === 'sprint' || isDuel ? nextMult : 1);
      const nextScore = score + gain;

      setSolved(nextSolved);
      setCorrectCount(nextCorrect);
      setCombo(nextCombo);
      setScore(nextScore);

      if (opts.ok) hapticSuccess();
      else hapticError();

      onRecordAttempt({
        moleculeId: task.molecule.id,
        isCorrect: opts.ok,
        xpGain: opts.ok ? (usedHintThisTask ? 6 : 12) : 2,
        combo: nextCombo,
        errorCategory: opts.ok ? undefined : opts.errorCategory,
        usedHint: usedHintThisTask,
      });

      if (gameMode === 'survival' && !opts.ok) {
        const remaining = lives - 1;
        setLives(remaining);
        if (remaining <= 0) {
          window.setTimeout(() => {
            triggerFinish(nextScore, nextSolved, nextCorrect);
          }, 950);
        }
      }
    },
    [
      checked,
      combo,
      correctCount,
      gameMode,
      isDuel,
      lives,
      onRecordAttempt,
      score,
      solved,
      task.molecule.id,
      triggerFinish,
      usedHintThisTask,
    ]
  );

  const handleNextTask = () => {
    hapticTap();
    if (isDuel && duelDeck) {
      const nextIdx = stepIdx + 1;
      if (nextIdx >= duelDeck.length) {
        triggerFinish(score, solved, correctCount);
        return;
      }
      setStepIdx(nextIdx);
      setTask(duelDeck[nextIdx]);
      resetTaskUi();
      return;
    }

    const nextIdx = stepIdx + 1;
    const nextRecent = [...recentMolIds, task.molecule.id].slice(-6);
    setRecentMolIds(nextRecent);
    setStepIdx(nextIdx);
    const nextTask = generateOrganicTask({
      db,
      level,
      practiceMode,
      focus,
      weaknesses: state.weaknesses,
      onlyMoleculeIds,
      recentMoleculeIds: nextRecent,
      stepIndex: nextIdx,
    });
    setTask(nextTask);
    resetTaskUi();
  };

  const handleSpickzettel = () => {
    hapticTap();
    setHintOpen((v) => !v);
    if (!usedHintThisTask) {
      setUsedHintThisTask(true);
      onUseSpickzettel(task.molecule.id);
    }
  };

  const handleChainTraceStart = (atomId: string) => {
    if (checked || chainStep !== 'trace') return;
    const atom = task.molecule.atoms.find((a) => a.id === atomId);
    if (!atom || atom.el !== 'C') return;
    hapticTap();

    setTracedChain((prev) => {
      if (prev.length === 0) return [atomId];
      if (prev[prev.length - 1] === atomId) return prev.slice(0, -1);
      if (!prev.includes(atomId) && areAtomsBonded(task.molecule, prev[prev.length - 1], atomId)) {
        return [...prev, atomId];
      }
      if (!prev.includes(atomId) && areAtomsBonded(task.molecule, prev[0], atomId)) {
        return [atomId, ...prev];
      }
      return [atomId];
    });
  };

  const handleChainTraceEnter = (atomId: string) => {
    if (checked || chainStep !== 'trace') return;
    const atom = task.molecule.atoms.find((a) => a.id === atomId);
    if (!atom || atom.el !== 'C') return;

    setTracedChain((prev) => {
      if (prev.length === 0) return [atomId];
      if (prev.length >= 2 && prev[prev.length - 2] === atomId) {
        hapticTap();
        return prev.slice(0, -1);
      }
      if (!prev.includes(atomId) && areAtomsBonded(task.molecule, prev[prev.length - 1], atomId)) {
        hapticTap();
        return [...prev, atomId];
      }
      return prev;
    });
  };

  const handlePickChainEnd = (which: 'A' | 'B') => {
    if (checked || chainStep !== 'number' || tracedChain.length === 0) return;
    hapticTap();
    setChosenEnd(which);
    setNumberedChain(which === 'A' ? [...tracedChain] : [...tracedChain].reverse());
  };

  const handleCipSubstituentTap = (subId: string) => {
    if (checked || cipStep !== 'order' || !task.chiralCenter) return;
    if (cipOrderedIds.includes(subId)) return;
    const sub = task.chiralCenter.substituents.find((s) => s.id === subId);
    if (!sub) return;
    const expectedPriority = cipOrderedIds.length + 1;

    if (sub.priority === expectedPriority) {
      hapticTap();
      const next = [...cipOrderedIds, subId];
      setCipOrderedIds(next);
      setCipStep1Note({ ok: true, text: `Priorität ${sub.priority} (${sub.label}): ${sub.reason}` });
      if (next.length === 4) {
        hapticSuccess();
        window.setTimeout(() => {
          setCipStep('rs');
        }, 380);
      }
    } else {
      hapticError();
      setCipStep1HadMistake(true);
      setCipStep1Note({
        ok: false,
        text: `Noch nicht Priorität ${expectedPriority}: ${sub.label} hat Priorität ${sub.priority} (${sub.reason})`,
      });
    }
  };

  const canCheck = useMemo(() => {
    if (checked) return false;
    switch (task.kind) {
      case 'groups_tap':
        return tappedAtomId !== null;
      case 'groups_identify':
        return selectedGroupId !== null;
      case 'chain_trace':
        return chainStep === 'trace' ? tracedChain.length >= 2 : numberedChain.length >= 2;
      case 'iupac_build':
        return selectedChips.length > 0;
      case 'isomer_compare':
        return selectedRelation !== null;
      case 'chiral_scan':
        return chiralPick !== null;
      case 'cip_rs':
        return cipStep === 'rs' && selectedRS !== null;
      case 'error_swipe':
        return false;
    }
  }, [
    checked,
    task.kind,
    tappedAtomId,
    selectedGroupId,
    chainStep,
    tracedChain.length,
    numberedChain.length,
    selectedChips.length,
    selectedRelation,
    chiralPick,
    cipStep,
    selectedRS,
  ]);

  const handleCheck = () => {
    if (!canCheck) return;

    if (task.kind === 'groups_tap' && task.targetGroup && tappedAtomId) {
      finalizeOutcome(validateGroupTap(db, task.molecule, task.targetGroup, tappedAtomId));
      return;
    }
    if (task.kind === 'groups_identify' && task.targetGroup && selectedGroupId) {
      finalizeOutcome(validateGroupIdentify(db, task.targetGroup, selectedGroupId));
      return;
    }
    if (task.kind === 'chain_trace') {
      if (chainStep === 'trace') {
        const res = validateChainTrace(task.molecule, tracedChain);
        if (res.ok) {
          hapticSuccess();
          setChainStep('number');
          return;
        }
        setTracedChain(task.molecule.chainTrace?.validNumberedChains[0] ?? []);
        finalizeOutcome(res);
        return;
      } else {
        const res = validateChainNumbering(task.molecule, numberedChain);
        if (!res.ok) {
          setNumberedChain(task.molecule.chainTrace?.validNumberedChains[0] ?? []);
        }
        finalizeOutcome(res);
        return;
      }
    }
    if (task.kind === 'iupac_build') {
      const res = validateIupacBuild(
        task.molecule,
        selectedChips.map((c) => c.text)
      );
      finalizeOutcome({ ...res, commonNameBadge: task.molecule.commonName });
      return;
    }
    if (task.kind === 'isomer_compare' && task.isomerPair && selectedRelation) {
      const ok = selectedRelation === task.isomerPair.relation;
      const correctLabel = ISOMER_RELATION_LABELS[task.isomerPair.relation].label;
      finalizeOutcome({
        ok,
        title: ok ? `Richtig: ${correctLabel}` : `Korrekt ist: ${correctLabel}`,
        detail: task.isomerPair.explanation,
        errorCategory: ok ? undefined : 'isomerism',
      });
      return;
    }
    if (task.kind === 'chiral_scan' && chiralPick) {
      finalizeOutcome(validateChiralScan(task.molecule, chiralPick));
      return;
    }
    if (task.kind === 'cip_rs' && task.chiralCenter && selectedRS) {
      const res = validateCipConfig(task.chiralCenter, selectedRS);
      finalizeOutcome({
        ...res,
        ok: res.ok && !cipStep1HadMistake,
        title:
          res.ok && cipStep1HadMistake
            ? `Konfiguration (${task.chiralCenter.config}) richtig – kleine Korrektur bei CIP-Schritt 1`
            : res.title,
        errorCategory: res.ok && !cipStep1HadMistake ? undefined : 'stereo',
      });
    }
  };

  const handleSwipeResolve = (
    userSaidCorrect: boolean,
    pickedCategory: Exclude<ErrorCardCategory, null> | null
  ) => {
    if (!task.errorCard) return;
    const card = task.errorCard;

    if (userSaidCorrect) {
      if (card.isCorrect) {
        finalizeOutcome({
          ok: true,
          title: 'Stimmt – diese Angabe ist korrekt!',
          detail: card.explanation,
        });
      } else {
        finalizeOutcome({
          ok: false,
          title: 'Da steckt ein Fehler drin!',
          detail: card.explanation,
          errorCategory: mapErrorCardCategoryToOrganic(card.errorCategory),
        });
      }
      return;
    }

    if (card.isCorrect) {
      finalizeOutcome({
        ok: false,
        title: 'Eigentlich war die Aussage richtig!',
        detail: card.explanation,
        errorCategory: 'iupac',
      });
      return;
    }

    if (pickedCategory === card.errorCategory) {
      finalizeOutcome({
        ok: true,
        title: `Fehler exakt erkannt (${ERROR_CARD_CATEGORY_LABELS[card.errorCategory!]})!`,
        detail: card.explanation,
      });
    } else {
      const rightLabel = card.errorCategory
        ? ERROR_CARD_CATEGORY_LABELS[card.errorCategory]
        : 'IUPAC';
      finalizeOutcome({
        ok: false,
        title: `Falsch erkannt, aber Ursache war: ${rightLabel}`,
        detail: card.explanation,
        errorCategory: mapErrorCardCategoryToOrganic(card.errorCategory),
      });
    }
  };

  const groupsTapHighlightIds = useMemo(() => {
    if (task.kind !== 'groups_tap' || !task.targetGroup) return [];
    if (checked) {
      return task.molecule.functionalGroups
        .filter((g) => g.type === task.targetGroup!.type)
        .flatMap((g) => g.atomIds);
    }
    if (!tappedAtomId) return [];
    const hitGroup = task.molecule.functionalGroups.find((g) =>
      g.atomIds.includes(tappedAtomId)
    );
    return hitGroup ? hitGroup.atomIds : [tappedAtomId];
  }, [task, checked, tappedAtomId]);

  const groupsTapErrorIds = useMemo(() => {
    if (task.kind !== 'groups_tap' || !checked || !tappedAtomId || feedback?.ok) return [];
    return [tappedAtomId];
  }, [task.kind, checked, tappedAtomId, feedback?.ok]);

  const chainSideBranchIds = useMemo(() => {
    if (task.kind !== 'chain_trace' || tracedChain.length < 2) return [];
    const set = new Set(tracedChain);
    return task.molecule.atoms
      .filter((a) => a.el === 'C' && !set.has(a.id))
      .map((a) => a.id);
  }, [task.kind, task.molecule.atoms, tracedChain]);

  if (finished) {
    const accuracy = solved > 0 ? Math.round((correctCount / solved) * 100) : 0;
    const rankInfo = getRankForXp(state.xp);
    const shareText = isDuel
      ? `ORGANIK-COACH Klassen-Duell (${duelSeed}) – ${score} Punkte · ${accuracy}% richtig (${correctCount}/15) in ${elapsedSec}s!`
      : `ORGANIK-COACH Stufe ${level} (${MODE_SHORT_LABEL[practiceMode]}) – ${score} Punkte · ${accuracy}% richtig!`;

    const handleCopyShare = async () => {
      try {
        if (navigator.share) {
          await navigator.share({ title: 'ORGANIK-COACH Ergebnis', text: shareText });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(shareText);
          setCopiedResult(true);
          window.setTimeout(() => setCopiedResult(false), 2000);
        }
      } catch {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(shareText).catch(() => {});
          setCopiedResult(true);
          window.setTimeout(() => setCopiedResult(false), 2000);
        }
      }
    };

    return (
      <div className="flex-1 flex flex-col overflow-y-auto px-4 pt-4 pb-28 max-w-lg mx-auto w-full">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center shadow-xs">
          <div className="w-12 h-12 mx-auto rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <h2 className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
            {isDuel ? `Duell ${duelSeed} beendet!` : 'Training abgeschlossen!'}
          </h2>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            Rang: <span className="font-bold text-indigo-600 dark:text-indigo-400">{rankInfo.current.name}</span> · {state.xp} XP
          </p>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Punkte</div>
              <div className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">{score}</div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Quote</div>
              <div className="text-xl font-extrabold text-teal-600 dark:text-teal-400 tabular-nums">{accuracy}%</div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Zeit</div>
              <div className="text-xl font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">{elapsedSec}s</div>
            </div>
          </div>

          {isDuel && duelSeed && onSaveDuelScore && !duelSaved && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-left">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                In lokale Klassen-Rangliste eintragen
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={24}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Vorname / Kürzel"
                  className="flex-1 min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  disabled={!playerName.trim()}
                  onClick={() => {
                    onSaveDuelScore({
                      name: playerName.trim(),
                      seed: duelSeed,
                      level,
                      score,
                      accuracy,
                      timeSec: elapsedSec,
                    });
                    setDuelSaved(true);
                    hapticSuccess();
                  }}
                  className="px-4 rounded-xl bg-indigo-600 text-white text-sm font-bold disabled:opacity-40 cursor-pointer"
                >
                  Speichern
                </button>
              </div>
            </div>
          )}

          {duelSaved && (
            <p className="mt-3 text-xs font-bold text-teal-600 dark:text-teal-400">
              In der Klassen-Rangliste gespeichert!
            </p>
          )}

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={handleCopyShare}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-bold cursor-pointer"
            >
              {copiedResult ? <Copy className="w-4 h-4 text-teal-600" /> : <Share2 className="w-4 h-4" />}
              <span>{copiedResult ? 'Kopiert!' : 'Teilen'}</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="flex-1 min-h-[44px] rounded-xl bg-indigo-600 text-white text-sm font-bold cursor-pointer"
            >
              Fertig
            </button>
          </div>
        </div>
      </div>
    );
  }

  const headerName = formatMoleculeHeaderName(task.molecule);
  const showMoleculeNameHeader =
    task.kind === 'groups_tap' ||
    task.kind === 'groups_identify' ||
    task.kind === 'chain_trace' ||
    task.kind === 'chiral_scan' ||
    task.kind === 'cip_rs';

  const targetCat = task.targetGroup ? getCatalogItem(db, task.targetGroup.type) : undefined;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="shrink-0 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs">
        <div className="max-w-lg mx-auto px-3.5 h-11 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              if (solved > 0 && gameMode === 'free') triggerFinish(score, solved, correctCount);
              else onExit();
            }}
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 py-1 pr-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isDuel ? duelSeed : `Stufe ${level}`}</span>
          </button>

          <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
            {isDuel && <span className="text-indigo-600 dark:text-indigo-400">{stepIdx + 1} / 15</span>}
            {gameMode === 'sprint' && (
              <span className={`inline-flex items-center gap-1 ${timeLeft <= 15 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'}`}>
                <Timer className="w-3.5 h-3.5" />
                {timeLeft}s
              </span>
            )}
            {gameMode === 'survival' && (
              <span className="inline-flex items-center gap-0.5">
                {[0, 1, 2].map((i) => (
                  <Heart key={i} className={`w-3.5 h-3.5 ${i < lives ? 'fill-rose-500 text-rose-500' : 'text-slate-300 dark:text-slate-700'}`} />
                ))}
              </span>
            )}
            {combo >= 2 && (
              <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                <Flame className="w-3.5 h-3.5" />×{multiplier}
              </span>
            )}
            <span className="text-slate-900 dark:text-white">{score} Pkt</span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3.5 pt-2.5 pb-24 max-w-lg mx-auto w-full space-y-2.5">
        {showMoleculeNameHeader && task.molecule.showCommonName && task.molecule.commonName && (
          <div className="flex items-baseline justify-between gap-2 px-0.5">
            <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
              {headerName.primary}
              {headerName.secondary && (
                <span className="ml-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  ({headerName.secondary})
                </span>
              )}
            </div>
            <span className="shrink-0 text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
              {task.molecule.formula}
            </span>
          </div>
        )}

        {task.kind === 'groups_tap' && task.targetGroup && (
          <div className="space-y-2.5">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
              Tippe auf die{' '}
              <span className="text-teal-700 dark:text-teal-400 underline decoration-teal-400/60 underline-offset-2">
                {targetCat?.name ?? task.targetGroup.type}
              </span>
              !
            </p>
            <MoleculeCanvas
              molecule={task.molecule}
              heightClass="h-[192px] sm:h-[212px]"
              interactive={!checked}
              highlightGroupAtomIds={groupsTapHighlightIds}
              errorAtomIds={groupsTapErrorIds}
              onAtomTap={(atomId) => {
                if (checked) return;
                hapticTap();
                setTappedAtomId(atomId);
              }}
            />
            {!checked && (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                {tappedAtomId
                  ? 'Gruppe markiert – tippe „Prüfen“ oder wähle ein anderes Atom.'
                  : 'Tippe direkt auf ein Atom der gesuchten funktionellen Gruppe.'}
              </p>
            )}
          </div>
        )}

        {task.kind === 'groups_identify' && task.targetGroup && task.groupOptions && (
          <div className="space-y-2.5">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
              Welche funktionelle Gruppe ist{' '}
              <span className="text-teal-600 dark:text-teal-400">smaragdgrün</span> markiert?
            </p>
            <MoleculeCanvas
              molecule={task.molecule}
              heightClass="h-[172px] sm:h-[190px]"
              highlightGroupAtomIds={task.targetGroup.atomIds}
            />
            <div className="grid grid-cols-2 gap-2">
              {task.groupOptions.map((opt) => {
                const isSelected = selectedGroupId === opt.id;
                const isRight = checked && opt.id === task.targetGroup?.type;
                const isWrongPick = checked && isSelected && !isRight;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={checked}
                    onClick={() => {
                      hapticTap();
                      setSelectedGroupId(opt.id);
                    }}
                    className={`min-h-[48px] px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                      isRight
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200'
                        : isWrongPick
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200'
                          : isSelected
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 ring-1 ring-indigo-500'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-indigo-400'
                    }`}
                  >
                    <div className="text-xs font-extrabold leading-tight">{opt.short}</div>
                    <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {opt.suffix ? `Endung: ${opt.suffix}` : opt.prefix ? `Präfix: ${opt.prefix}` : opt.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {task.kind === 'chain_trace' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
                {chainStep === 'trace'
                  ? '1. Markiere die längste Hauptkette (C-Atome)'
                  : '2. Tippe Ende A oder B als C-1 an!'}
              </p>
              {!checked && chainStep === 'trace' && tracedChain.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    hapticTap();
                    setTracedChain([]);
                  }}
                  className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Zurücksetzen
                </button>
              )}
            </div>

            <MoleculeCanvas
              molecule={task.molecule}
              heightClass="h-[186px] sm:h-[204px]"
              dragTraceMode={!checked && chainStep === 'trace'}
              interactive={!checked && chainStep === 'number'}
              selectedChainAtomIds={tracedChain}
              numberedChainIds={numberedChain}
              sideBranchAtomIds={chainSideBranchIds}
              chainEndMarkers={
                !checked && chainStep === 'number' && tracedChain.length >= 2
                  ? { aId: tracedChain[0], bId: tracedChain[tracedChain.length - 1] }
                  : null
              }
              onTraceStart={handleChainTraceStart}
              onTraceEnter={handleChainTraceEnter}
              onAtomTap={(atomId) => {
                if (chainStep !== 'number' || checked) return;
                if (atomId === tracedChain[0]) handlePickChainEnd('A');
                else if (atomId === tracedChain[tracedChain.length - 1]) handlePickChainEnd('B');
              }}
            />

            {chainStep === 'trace' && (
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {tracedChain.length > 0
                    ? `${tracedChain.length} C-Atome – ${getAlkaneStem(tracedChain.length)}`
                    : 'Tippe oder ziehe über die C-Atome'}
                </span>
                {chainSideBranchIds.length > 0 && (
                  <span className="font-semibold text-amber-600 dark:text-amber-400">
                    {chainSideBranchIds.length} Seiten-C
                  </span>
                )}
              </div>
            )}

            {chainStep === 'number' && !checked && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handlePickChainEnd('A')}
                  className={`min-h-[42px] rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                    chosenEnd === 'A'
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                  }`}
                >
                  Ende A = C-1
                </button>
                <button
                  type="button"
                  onClick={() => handlePickChainEnd('B')}
                  className={`min-h-[42px] rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                    chosenEnd === 'B'
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
                  }`}
                >
                  Ende B = C-1
                </button>
              </div>
            )}
          </div>
        )}

        {task.kind === 'iupac_build' && task.shuffledChips && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Baue den exakten IUPAC-Namen:
              </p>
              <span className="text-xs font-mono font-semibold text-slate-500 dark:text-slate-400">
                {task.molecule.formula}
              </span>
            </div>

            <MoleculeCanvas molecule={task.molecule} heightClass="h-[158px] sm:h-[176px]" />

            <div className="min-h-[50px] rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 px-2.5 py-2 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1 flex-1">
                {selectedChips.length === 0 ? (
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    Bausteine unten der Reihe nach antippen …
                  </span>
                ) : (
                  selectedChips.map((chip) => (
                    <button
                      key={chip.uid}
                      type="button"
                      disabled={checked}
                      onClick={() => {
                        hapticTap();
                        setSelectedChips((prev) => prev.filter((c) => c.uid !== chip.uid));
                      }}
                      className="px-2 py-1 rounded-lg bg-indigo-600 text-white text-xs font-extrabold shadow-xs active:scale-95 transition cursor-pointer disabled:cursor-default"
                    >
                      {chip.text}
                    </button>
                  ))
                )}
              </div>
              {!checked && selectedChips.length > 0 && (
                <button
                  type="button"
                  aria-label="Auswahl leeren"
                  onClick={() => {
                    hapticTap();
                    setSelectedChips([]);
                  }}
                  className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {selectedChips.length > 0 && (
              <div className="text-center font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                {selectedChips.map((c) => c.text).join('')}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {task.shuffledChips.map((chip) => {
                const isUsed = selectedChips.some((c) => c.uid === chip.uid);
                return (
                  <button
                    key={chip.uid}
                    type="button"
                    disabled={checked || isUsed}
                    onClick={() => {
                      hapticTap();
                      setSelectedChips((prev) => [...prev, chip]);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      isUsed
                        ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/40 text-slate-300 dark:text-slate-600'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-indigo-500 active:scale-95'
                    }`}
                  >
                    {chip.text}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {task.kind === 'error_swipe' && task.errorCard && (
          <OrganicSwipeCard
            key={task.id}
            molecule={task.molecule}
            errorCard={task.errorCard}
            level={level}
            checked={checked}
            onResolve={handleSwipeResolve}
          />
        )}

        {task.kind === 'isomer_compare' && task.isomerPair && task.partnerMolecule && (
          <div className="space-y-2">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              In welcher Beziehung stehen Molekül A und B?
            </p>
            <div className="space-y-1.5">
              <MoleculeCanvas
                molecule={task.molecule}
                heightClass="h-[114px] sm:h-[124px]"
                cornerTag={checked ? `A · ${task.molecule.formula}` : 'A'}
              />
              <MoleculeCanvas
                molecule={task.partnerMolecule}
                heightClass="h-[114px] sm:h-[124px]"
                cornerTag={checked ? `B · ${task.partnerMolecule.formula}` : 'B'}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              {(level === 3
                ? (['identical', 'constitutional', 'ez', 'enantiomer'] as IsomerRelation[])
                : (['identical', 'constitutional'] as IsomerRelation[])
              ).map((rel) => {
                const isSelected = selectedRelation === rel;
                const isRight = checked && rel === task.isomerPair?.relation;
                const isWrong = checked && isSelected && !isRight;
                return (
                  <button
                    key={rel}
                    type="button"
                    disabled={checked}
                    onClick={() => {
                      hapticTap();
                      setSelectedRelation(rel);
                    }}
                    className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                      isRight
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200'
                        : isWrong
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200'
                          : isSelected
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 ring-1 ring-indigo-500'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-indigo-400'
                    }`}
                  >
                    {ISOMER_RELATION_LABELS[rel].label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {task.kind === 'chiral_scan' && (
          <div className="space-y-2.5">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
              Tippe das <span className="text-amber-600 dark:text-amber-400">Chiralitätszentrum C*</span> an – oder markiere achiral:
            </p>
            <MoleculeCanvas
              molecule={task.molecule}
              heightClass="h-[188px] sm:h-[204px]"
              interactive={!checked}
              chiralStarAtomIds={
                checked
                  ? task.molecule.chiralCenters.map((c) => c.atomId)
                  : chiralPick && chiralPick !== 'ACHIRAL'
                    ? [chiralPick]
                    : []
              }
              errorAtomIds={
                checked && !feedback?.ok && chiralPick && chiralPick !== 'ACHIRAL'
                  ? [chiralPick]
                  : []
              }
              onAtomTap={(atomId) => {
                if (checked) return;
                hapticTap();
                setChiralPick(atomId);
              }}
            />

            <button
              type="button"
              disabled={checked}
              onClick={() => {
                hapticTap();
                setChiralPick('ACHIRAL');
              }}
              className={`w-full min-h-[44px] px-3 rounded-xl border text-xs font-extrabold transition cursor-pointer ${
                checked && task.molecule.chiralCenters.length === 0
                  ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200'
                  : chiralPick === 'ACHIRAL'
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 ring-1 ring-indigo-500'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
              }`}
            >
              Kein Chiralitätszentrum (achiral)
            </button>
          </div>
        )}

        {task.kind === 'cip_rs' && task.chiralCenter && task.shuffledSubstituents && (
          <div className="space-y-2">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug">
              {cipStep === 'order'
                ? `1. CIP-Prioritäten am C*: Tippe von 1 (höchste) bis 4 (${cipOrderedIds.length}/4)`
                : '2. Bestimme die Konfiguration: (R) oder (S)?'}
            </p>

            <MoleculeCanvas
              molecule={task.molecule}
              heightClass="h-[168px] sm:h-[186px]"
              chiralStarAtomIds={[task.chiralCenter.atomId]}
              cipOverlay={cipStep === 'rs' ? { center: task.chiralCenter, showArrow: true } : null}
            />

            {cipStep === 'order' && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {task.shuffledSubstituents.map((sub) => {
                    const orderIdx = cipOrderedIds.indexOf(sub.id);
                    const isPicked = orderIdx !== -1;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        disabled={isPicked}
                        onClick={() => handleCipSubstituentTap(sub.id)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs font-extrabold transition cursor-pointer ${
                          isPicked
                            ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200'
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-indigo-500 active:scale-[0.98]'
                        }`}
                      >
                        <span className="truncate">{sub.label}</span>
                        <span
                          className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-[11px] font-extrabold ${
                            isPicked
                              ? 'bg-teal-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                          }`}
                        >
                          {isPicked ? orderIdx + 1 : '?'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {cipStep1Note && (
                  <div
                    className={`rounded-xl px-3 py-2 text-xs font-semibold border ${
                      cipStep1Note.ok
                        ? 'border-teal-200 dark:border-teal-900/60 bg-teal-50/70 dark:bg-teal-950/30 text-teal-800 dark:text-teal-200'
                        : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    {cipStep1Note.text}
                  </div>
                )}
              </div>
            )}

            {cipStep === 'rs' && (
              <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                {(['R', 'S'] as const).map((cfg) => {
                  const isSelected = selectedRS === cfg;
                  const isRight = checked && cfg === task.chiralCenter?.config;
                  const isWrong = checked && isSelected && !isRight;
                  return (
                    <button
                      key={cfg}
                      type="button"
                      disabled={checked}
                      onClick={() => {
                        hapticTap();
                        setSelectedRS(cfg);
                      }}
                      className={`min-h-[52px] rounded-xl border flex flex-col items-center justify-center transition cursor-pointer ${
                        isRight
                          ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200'
                          : isWrong
                            ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200'
                            : isSelected
                              ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 ring-1 ring-indigo-500'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white hover:border-indigo-400'
                      }`}
                    >
                      <span className="text-lg font-extrabold leading-none">({cfg})</span>
                      <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                        {cfg === 'R' ? 'rectus · rechts' : 'sinister · links'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {hintOpen && !checked && (
          <div className="rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/70 dark:bg-indigo-950/35 px-3 py-2 text-xs text-indigo-900 dark:text-indigo-200">
            <span className="font-extrabold">Spickzettel: </span>
            {getBestHintForMolecule(task.molecule)}
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-xl border p-3 space-y-1.5 ${
              feedback.ok
                ? 'border-teal-300 dark:border-teal-800 bg-teal-50/85 dark:bg-teal-950/40'
                : 'border-rose-300 dark:border-rose-800 bg-rose-50/85 dark:bg-rose-950/40'
            }`}
          >
            <div className="flex items-start gap-2">
              {feedback.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-teal-600 dark:text-teal-400 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <p
                  className={`text-xs font-extrabold leading-snug ${
                    feedback.ok ? 'text-teal-900 dark:text-teal-200' : 'text-rose-900 dark:text-rose-200'
                  }`}
                >
                  {feedback.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {feedback.detail}
                </p>
              </div>
            </div>

            {feedback.commonNameBadge && (
              <div className="mt-1.5 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center gap-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                <span>
                  Fachwelt / Biochemie: <strong className="font-extrabold">{feedback.commonNameBadge}</strong>
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      <div
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md"
        style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
      >
        <div className="max-w-lg mx-auto px-3.5 pt-2.5 flex items-center gap-2.5">
          {!checked && (
            <button
              type="button"
              onClick={handleSpickzettel}
              aria-label="Spickzettel anzeigen"
              className={`min-h-[46px] px-3.5 rounded-xl border inline-flex items-center justify-center gap-1.5 text-xs font-bold transition cursor-pointer ${
                hintOpen
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Tipp</span>
            </button>
          )}

          {!checked ? (
            <button
              type="button"
              disabled={!canCheck}
              onClick={handleCheck}
              className="flex-1 min-h-[46px] rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 text-white text-sm font-extrabold shadow-xs active:scale-[0.99] transition cursor-pointer disabled:cursor-not-allowed"
            >
              {task.kind === 'error_swipe'
                ? 'Wische oder wähle oben'
                : task.kind === 'cip_rs' && cipStep === 'order'
                  ? 'Prioritäten 1 → 4 antippen'
                  : task.kind === 'chain_trace' && chainStep === 'trace'
                    ? 'Hauptkette prüfen'
                    : 'Prüfen'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNextTask}
              className="flex-1 min-h-[46px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shadow-xs active:scale-[0.99] transition cursor-pointer"
            >
              <span>{isDuel && stepIdx >= 14 ? 'Ergebnis ansehen' : 'Nächste Aufgabe'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Flame,
  Play,
  ShieldCheck,
} from 'lucide-react';
import {
  getWeakMoleculeIds,
  ORGANIC_ERROR_CATEGORY_META,
} from '../engine/organicStorage';
import { formatMoleculeHeaderName, getCatalogItem, getMoleculeById } from '../engine/organicEngine';
import { hapticTap } from '../utils/haptics';
import type {
  LevelId,
  MoleculesDatabase,
  OrganicErrorCategory,
  PersistedOrganicState,
} from '../types/organic';

interface WeaknessTabProps {
  db: MoleculesDatabase;
  state: PersistedOrganicState;
  onTrainWeakMolecules: (moleculeIds: string[]) => void;
}

const CATEGORIES: OrganicErrorCategory[] = [
  'chain',
  'numbering',
  'groups',
  'iupac',
  'isomerism',
  'stereo',
];

export const WeaknessTab: React.FC<WeaknessTabProps> = ({
  db,
  state,
  onTrainWeakMolecules,
}) => {
  const [openCatalogLevel, setOpenCatalogLevel] = useState<LevelId | null>(null);

  const weakIds = getWeakMoleculeIds(state);
  const weakMolecules = weakIds
    .map((id) => ({
      mol: getMoleculeById(db, id),
      rec: state.weaknesses[id],
    }))
    .filter((item): item is { mol: NonNullable<typeof item.mol>; rec: NonNullable<typeof item.rec> } =>
      Boolean(item.mol && item.rec)
    );

  const maxCatError = Math.max(
    1,
    ...CATEGORIES.map((c) => state.categoryErrors[c] ?? 0)
  );
  const totalCatErrors = CATEGORIES.reduce((acc, c) => acc + (state.categoryErrors[c] ?? 0), 0);

  return (
    <div className="flex-1 overflow-y-auto px-3.5 pt-3 pb-24 max-w-lg mx-auto w-full space-y-3.5">
      {/* Problem molecules card */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Spaced-Repetition Schwächen
            </h2>
          </div>
          <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400 tabular-nums">
            {weakMolecules.length} fällig
          </span>
        </div>

        {weakMolecules.length === 0 ? (
          <div className="rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-900/60 p-3 flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            <p className="text-xs font-semibold text-teal-800 dark:text-teal-200 leading-snug">
              Aktuell keine Problem-Moleküle offen! Fehlerhafte oder mit Spickzettel gelöste Moleküle erscheinen hier automatisch.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
              {weakMolecules.slice(0, 12).map(({ mol, rec }) => {
                const name = formatMoleculeHeaderName(mol);
                return (
                  <div
                    key={mol.id}
                    className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                        {name.primary}
                      </div>
                      <div className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                        <span>Stufe {mol.level}</span>
                        <span className="font-mono">{mol.formula}</span>
                        <span>· Serie {rec.streak}/3</span>
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-1.5 text-[10.5px] font-extrabold tabular-nums">
                      {rec.mistakes > 0 && (
                        <span className="px-1.5 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                          {rec.mistakes}× Fehler
                        </span>
                      )}
                      {rec.hintsUsed > 0 && (
                        <span className="px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                          {rec.hintsUsed}× Tipp
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                hapticTap();
                onTrainWeakMolecules(weakMolecules.map((w) => w.mol.id));
              }}
              className="w-full min-h-[46px] rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Problem-Moleküle gezielt trainieren</span>
            </button>
          </>
        )}
      </section>

      {/* 6 Error Categories */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500" />
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Fehler-Diagnose nach Thema
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 tabular-nums">
            {totalCatErrors} gesamt
          </span>
        </div>

        <div className="space-y-2.5">
          {CATEGORIES.map((cat) => {
            const count = state.categoryErrors[cat] ?? 0;
            const meta = ORGANIC_ERROR_CATEGORY_META[cat];
            const pct = totalCatErrors > 0 ? Math.round((count / maxCatError) * 100) : 0;
            return (
              <div key={cat} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200">{meta.label}</span>
                  <span className="font-extrabold text-slate-500 dark:text-slate-400 tabular-nums">
                    {count}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      count > 0 ? 'bg-rose-500 dark:bg-rose-400' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                    style={{ width: `${Math.max(count > 0 ? 8 : 0, pct)}%` }}
                  />
                </div>
                {count > 0 && (
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400 leading-snug">
                    {meta.tip}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Collapsible Molecule Overview by Level */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-500" />
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Molekül-Katalog ({db.molecules.length} Hauptmoleküle)
          </h2>
        </div>

        {([1, 2, 3] as LevelId[]).map((lvl) => {
          const list = db.molecules.filter((m) => m.level === lvl);
          const isOpen = openCatalogLevel === lvl;
          return (
            <div
              key={lvl}
              className="rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => {
                  hapticTap();
                  setOpenCatalogLevel(isOpen ? null : lvl);
                }}
                className="w-full min-h-[42px] px-3 py-2 bg-slate-50/80 dark:bg-slate-800/50 flex items-center justify-between text-xs font-extrabold text-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <span>
                  Stufe {lvl} ({list.length} Moleküle)
                </span>
                {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {isOpen && (
                <div className="divide-y divide-slate-100 dark:divide-slate-800 px-3">
                  {list.map((mol) => {
                    const name = formatMoleculeHeaderName(mol);
                    const primaryFg = mol.functionalGroups.find((g) => g.isPrimary) ?? mol.functionalGroups[0];
                    const catItem = primaryFg ? getCatalogItem(db, primaryFg.type) : undefined;
                    return (
                      <div key={mol.id} className="py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {name.primary}
                          </div>
                          {name.secondary && (
                            <div className="text-[10.5px] text-slate-400 dark:text-slate-500 truncate">
                              {name.secondary}
                            </div>
                          )}
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-[11px] font-mono font-semibold text-slate-600 dark:text-slate-300">
                            {mol.formula}
                          </div>
                          {catItem && (
                            <div className="text-[10px] font-semibold text-teal-600 dark:text-teal-400">
                              {catItem.short}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
};

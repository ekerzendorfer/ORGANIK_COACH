import React, { useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { MoleculeCanvas } from './MoleculeCanvas';
import { ERROR_CARD_CATEGORY_LABELS } from '../engine/organicEngine';
import type { ErrorCard, ErrorCardCategory, LevelId, Molecule } from '../types/organic';

interface OrganicSwipeCardProps {
  molecule: Molecule;
  errorCard: ErrorCard;
  level: LevelId;
  checked: boolean;
  onResolve: (
    userSaidCorrect: boolean,
    pickedCategory: Exclude<ErrorCardCategory, null> | null
  ) => void;
}

const SWIPE_THRESHOLD = 68;

export const OrganicSwipeCard: React.FC<OrganicSwipeCardProps> = ({
  molecule,
  errorCard,
  level,
  checked,
  onResolve,
}) => {
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [awaitingReason, setAwaitingReason] = useState(false);
  const startXRef = useRef<number | null>(null);

  const categories: Exclude<ErrorCardCategory, null>[] =
    level === 3
      ? ['kette', 'nummerierung', 'syntax', 'gruppe', 'bindigkeit', 'stereo']
      : ['kette', 'nummerierung', 'syntax', 'gruppe', 'bindigkeit'];

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (checked || awaitingReason) return;
    if ((e.target as HTMLElement).closest('button')) return;
    startXRef.current = e.clientX;
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || startXRef.current === null || checked || awaitingReason) return;
    const dx = e.clientX - startXRef.current;
    setDragX(Math.max(-130, Math.min(130, dx)));
  };

  const finishDrag = () => {
    if (!dragging) return;
    setDragging(false);
    const dx = dragX;
    setDragX(0);
    startXRef.current = null;

    if (dx >= SWIPE_THRESHOLD) {
      onResolve(true, null);
    } else if (dx <= -SWIPE_THRESHOLD) {
      setAwaitingReason(true);
    }
  };

  const swipeTint =
    dragX > 24
      ? 'ring-2 ring-teal-500/70'
      : dragX < -24
        ? 'ring-2 ring-rose-500/70'
        : '';

  return (
    <div className="space-y-2.5 no-select">
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        style={{
          transform:
            dragX !== 0
              ? `translateX(${dragX}px) rotate(${(dragX * 0.04).toFixed(2)}deg)`
              : undefined,
          transition: dragging ? 'none' : 'transform 180ms ease-out',
        }}
        className={`relative rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 shadow-xs ${swipeTint}`}
      >
        {dragX > 28 && (
          <div className="pointer-events-none absolute top-3 left-3 z-20 px-2 py-0.5 rounded-md bg-teal-600 text-white text-xs font-extrabold tracking-wide">
            RICHTIG
          </div>
        )}
        {dragX < -28 && (
          <div className="pointer-events-none absolute top-3 right-3 z-20 px-2 py-0.5 rounded-md bg-rose-600 text-white text-xs font-extrabold tracking-wide">
            FALSCH
          </div>
        )}

        <MoleculeCanvas molecule={molecule} heightClass="h-[158px] sm:h-[176px]" showXrayToggle />

        <div className="mt-2.5 px-1 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Behauptung prüfen (← Falsch · Richtig →)
          </p>
          <p className="mt-0.5 text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
            „{errorCard.claim}“
          </p>
        </div>
      </div>

      {!checked && awaitingReason && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/80 dark:bg-amber-950/30 p-2.5">
          <p className="text-xs font-bold text-amber-900 dark:text-amber-200 mb-2">
            Anti-Rate-Check: Welcher Fehler steckt darin?
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setAwaitingReason(false);
                  onResolve(false, cat);
                }}
                className="min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-indigo-500 active:scale-[0.98] transition cursor-pointer"
              >
                {ERROR_CARD_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>
      )}

      {!checked && !awaitingReason && (
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setAwaitingReason(true)}
            className="min-h-[46px] flex items-center justify-center gap-2 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-bold text-sm active:scale-[0.98] transition cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
            <span>Falsch</span>
          </button>
          <button
            type="button"
            onClick={() => onResolve(true, null)}
            className="min-h-[46px] flex items-center justify-center gap-2 rounded-xl border border-teal-200 dark:border-teal-900/70 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 font-bold text-sm active:scale-[0.98] transition cursor-pointer"
          >
            <Check className="w-4 h-4 stroke-[2.5]" />
            <span>Richtig</span>
          </button>
        </div>
      )}
    </div>
  );
};

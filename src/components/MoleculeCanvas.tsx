import React, { useMemo, useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { ChiralCenterSpec, Molecule, MoleculeAtom, MoleculeBond } from '../types/organic';

export interface MoleculeCanvasProps {
  molecule: Molecule;
  heightClass?: string;
  interactive?: boolean;
  dragTraceMode?: boolean;
  showXrayToggle?: boolean;
  xray?: boolean;
  onToggleXray?: () => void;
  selectedChainAtomIds?: string[];
  numberedChainIds?: string[];
  chainEndMarkers?: { aId: string; bId: string } | null;
  sideBranchAtomIds?: string[];
  highlightGroupAtomIds?: string[];
  chiralStarAtomIds?: string[];
  errorAtomIds?: string[];
  cipOverlay?: {
    center: ChiralCenterSpec;
    showArrow?: boolean;
  } | null;
  cornerTag?: string;
  onAtomTap?: (atomId: string) => void;
  onTraceStart?: (atomId: string) => void;
  onTraceEnter?: (atomId: string) => void;
  onTraceEnd?: () => void;
}

const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
};

function toSubscript(n: number): string {
  return String(n)
    .split('')
    .map((ch) => SUBSCRIPT_MAP[ch] ?? ch)
    .join('');
}

function findRings(molecule: Molecule): string[][] {
  if (!molecule.isCyclic && molecule.bonds.length < molecule.atoms.length) return [];
  const adj = new Map<string, string[]>();
  for (const a of molecule.atoms) adj.set(a.id, []);
  for (const b of molecule.bonds) {
    adj.get(b.from)?.push(b.to);
    adj.get(b.to)?.push(b.from);
  }

  const rings: string[][] = [];
  const seen = new Set<string>();

  for (const startAtom of molecule.atoms) {
    const start = startAtom.id;
    const stack: { node: string; path: string[] }[] = [{ node: start, path: [start] }];
    while (stack.length > 0) {
      const { node, path } = stack.pop()!;
      if (path.length > 7) continue;
      const neighbors = adj.get(node) ?? [];
      for (const nxt of neighbors) {
        if (nxt === start && path.length >= 5 && path.length <= 6) {
          const key = [...path].sort().join(',');
          if (!seen.has(key)) {
            seen.add(key);
            rings.push(path);
          }
        } else if (!path.includes(nxt) && path.length < 6) {
          stack.push({ node: nxt, path: [...path, nxt] });
        }
      }
    }
  }
  return rings;
}

function formatAtomLabel(
  atom: MoleculeAtom,
  neighbors: MoleculeAtom[],
  xray: boolean
): string | null {
  if (!xray && atom.el === 'C' && !atom.showLabel) {
    return null;
  }

  if (atom.el === 'C') {
    if (atom.h <= 0) return 'C';
    if (atom.h === 1) return 'CH';
    return `CH${toSubscript(atom.h)}`;
  }

  if (atom.h <= 0) {
    return atom.el;
  }

  const hPart = atom.h === 1 ? 'H' : `H${toSubscript(atom.h)}`;
  if (neighbors.length === 1 && neighbors[0].x > atom.x + 0.15) {
    return `${hPart}${atom.el}`;
  }
  return `${atom.el}${hPart}`;
}

function getElementFillClass(el: string): string {
  switch (el) {
    case 'O':
      return 'fill-rose-600 dark:fill-rose-400';
    case 'N':
      return 'fill-blue-600 dark:fill-blue-400';
    case 'Cl':
    case 'Br':
      return 'fill-emerald-700 dark:fill-emerald-400';
    case 'S':
      return 'fill-amber-600 dark:fill-amber-400';
    default:
      return 'fill-slate-900 dark:fill-slate-100';
  }
}

function isBondOnChain(bond: MoleculeBond, chainIds: string[]): boolean {
  for (let i = 0; i < chainIds.length - 1; i++) {
    const a = chainIds[i];
    const b = chainIds[i + 1];
    if ((bond.from === a && bond.to === b) || (bond.from === b && bond.to === a)) {
      return true;
    }
  }
  return false;
}

export const MoleculeCanvas: React.FC<MoleculeCanvasProps> = ({
  molecule,
  heightClass = 'h-[176px] sm:h-[196px]',
  interactive = false,
  dragTraceMode = false,
  showXrayToggle = true,
  xray: controlledXray,
  onToggleXray,
  selectedChainAtomIds = [],
  numberedChainIds = [],
  chainEndMarkers = null,
  sideBranchAtomIds = [],
  highlightGroupAtomIds = [],
  chiralStarAtomIds = [],
  errorAtomIds = [],
  cipOverlay = null,
  cornerTag,
  onAtomTap,
  onTraceStart,
  onTraceEnter,
  onTraceEnd,
}) => {
  const [internalXray, setInternalXray] = useState(false);
  const xray = controlledXray !== undefined ? controlledXray : internalXray;
  const draggingRef = useRef(false);
  const lastEnteredRef = useRef<string | null>(null);

  const handleToggleXray = () => {
    if (onToggleXray) onToggleXray();
    else setInternalXray((v) => !v);
  };

  const atomMap = useMemo(() => {
    const map = new Map<string, MoleculeAtom>();
    for (const a of molecule.atoms) map.set(a.id, a);
    return map;
  }, [molecule.atoms]);

  const neighborMap = useMemo(() => {
    const map = new Map<string, MoleculeAtom[]>();
    for (const a of molecule.atoms) map.set(a.id, []);
    for (const b of molecule.bonds) {
      const a1 = atomMap.get(b.from);
      const a2 = atomMap.get(b.to);
      if (a1 && a2) {
        map.get(a1.id)?.push(a2);
        map.get(a2.id)?.push(a1);
      }
    }
    return map;
  }, [molecule.atoms, molecule.bonds, atomMap]);

  const rings = useMemo(() => findRings(molecule), [molecule]);

  const viewBox = useMemo(() => {
    if (molecule.atoms.length === 0) return '-1 -1 2 2';
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const a of molecule.atoms) {
      if (a.x < minX) minX = a.x;
      if (a.x > maxX) maxX = a.x;
      if (a.y < minY) minY = a.y;
      if (a.y > maxY) maxY = a.y;
    }
    const padX = 0.85;
    const padY = 0.78;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const spanX = Math.max(maxX - minX + padX * 2, 3.0);
    const spanY = Math.max(maxY - minY + padY * 2, 2.0);
    return `${(cx - spanX / 2).toFixed(3)} ${(cy - spanY / 2).toFixed(3)} ${spanX.toFixed(3)} ${spanY.toFixed(3)}`;
  }, [molecule.atoms]);

  const groupSet = useMemo(() => new Set(highlightGroupAtomIds), [highlightGroupAtomIds]);
  const sideSet = useMemo(() => new Set(sideBranchAtomIds), [sideBranchAtomIds]);
  const errorSet = useMemo(() => new Set(errorAtomIds), [errorAtomIds]);
  const chainSet = useMemo(() => new Set(selectedChainAtomIds), [selectedChainAtomIds]);

  const labelMap = useMemo(() => {
    const m = new Map<string, string | null>();
    for (const a of molecule.atoms) {
      m.set(a.id, formatAtomLabel(a, neighborMap.get(a.id) ?? [], xray));
    }
    return m;
  }, [molecule.atoms, neighborMap, xray]);

  const getOutwardOffset = (atom: MoleculeAtom, dist = 0.34): { dx: number; dy: number } => {
    const nbrs = neighborMap.get(atom.id) ?? [];
    if (nbrs.length === 0) return { dx: 0, dy: -dist };
    let vx = 0;
    let vy = 0;
    for (const n of nbrs) {
      const dx = n.x - atom.x;
      const dy = n.y - atom.y;
      const len = Math.hypot(dx, dy) || 1;
      vx += dx / len;
      vy += dy / len;
    }
    const len = Math.hypot(vx, vy);
    if (len < 0.15) return { dx: 0.24, dy: -0.26 };
    return { dx: (-vx / len) * dist, dy: (-vy / len) * dist };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragTraceMode || !draggingRef.current) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const atomId = el?.getAttribute('data-atom-id');
    if (atomId && atomId !== lastEnteredRef.current) {
      lastEnteredRef.current = atomId;
      onTraceEnter?.(atomId);
    }
  };

  const handleSvgPointerUp = () => {
    if (draggingRef.current) {
      draggingRef.current = false;
      lastEnteredRef.current = null;
      onTraceEnd?.();
    }
  };

  const cipArcData = useMemo(() => {
    if (!cipOverlay?.showArrow) return null;
    const centerAtom = atomMap.get(cipOverlay.center.atomId);
    if (!centerAtom) return null;
    const sub1 = cipOverlay.center.substituents.find((s) => s.priority === 1);
    const sub2 = cipOverlay.center.substituents.find((s) => s.priority === 2);
    const sub3 = cipOverlay.center.substituents.find((s) => s.priority === 3);
    if (!sub1 || !sub2 || !sub3) return null;
    const a1 = atomMap.get(sub1.atomId);
    const a2 = atomMap.get(sub2.atomId);
    const a3 = atomMap.get(sub3.atomId);
    if (!a1 || !a2 || !a3) return null;

    const ang1 = Math.atan2(a1.y - centerAtom.y, a1.x - centerAtom.x);
    const ang2 = Math.atan2(a2.y - centerAtom.y, a2.x - centerAtom.x);
    const ang3 = Math.atan2(a3.y - centerAtom.y, a3.x - centerAtom.x);

    const norm = (a: number) => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const d12cw = norm(ang2 - ang1);
    const d13cw = norm(ang3 - ang1);
    const isClockwise = d12cw < d13cw;
    const sweepFlag = isClockwise ? 1 : 0;
    const totalSweep = isClockwise ? d13cw : 2 * Math.PI - d13cw;
    const largeArcFlag = totalSweep > Math.PI ? 1 : 0;

    const r = 0.56;
    const sx = centerAtom.x + r * Math.cos(ang1);
    const sy = centerAtom.y + r * Math.sin(ang1);
    const ex = centerAtom.x + r * Math.cos(ang3);
    const ey = centerAtom.y + r * Math.sin(ang3);

    return {
      path: `M ${sx.toFixed(3)} ${sy.toFixed(3)} A ${r} ${r} 0 ${largeArcFlag} ${sweepFlag} ${ex.toFixed(3)} ${ey.toFixed(3)}`,
    };
  }, [cipOverlay, atomMap]);

  const getBondStrokeColor = (bond: MoleculeBond): string => {
    const inError = errorSet.has(bond.from) && errorSet.has(bond.to);
    if (inError) return '#dc2626';
    const inGroup = groupSet.has(bond.from) && groupSet.has(bond.to);
    if (inGroup) return '#0d9488';
    if (selectedChainAtomIds.length >= 2 && isBondOnChain(bond, selectedChainAtomIds)) {
      return '#4f46e5';
    }
    if (
      sideSet.size > 0 &&
      (sideSet.has(bond.from) || sideSet.has(bond.to)) &&
      atomMap.get(bond.from)?.el === 'C' &&
      atomMap.get(bond.to)?.el === 'C'
    ) {
      return '#d97706';
    }
    return 'currentColor';
  };

  const renderBond = (bond: MoleculeBond, idx: number) => {
    const p1 = atomMap.get(bond.from);
    const p2 = atomMap.get(bond.to);
    if (!p1 || !p2) return null;

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    const stroke = getBondStrokeColor(bond);
    const isHighlighted = stroke !== 'currentColor';
    const baseW = isHighlighted ? 0.088 : 0.066;

    if (bond.type === 'single') {
      return (
        <line
          key={`b_${idx}`}
          x1={p1.x}
          y1={p1.y}
          x2={p2.x}
          y2={p2.y}
          stroke={stroke}
          strokeWidth={baseW}
          strokeLinecap="round"
        />
      );
    }

    if (bond.type === 'double') {
      const parentRing = rings.find((r) => r.includes(bond.from) && r.includes(bond.to));
      if (parentRing) {
        let cx = 0;
        let cy = 0;
        for (const id of parentRing) {
          const a = atomMap.get(id);
          if (a) {
            cx += a.x;
            cy += a.y;
          }
        }
        cx /= parentRing.length;
        cy /= parentRing.length;
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        const dot = (cx - midX) * nx + (cy - midY) * ny;
        const sign = dot >= 0 ? 1 : -1;
        const off = 0.145 * sign;
        const trim = 0.16;

        return (
          <g key={`b_${idx}`}>
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={stroke}
              strokeWidth={baseW}
              strokeLinecap="round"
            />
            <line
              x1={p1.x + ux * trim + nx * off}
              y1={p1.y + uy * trim + ny * off}
              x2={p2.x - ux * trim + nx * off}
              y2={p2.y - uy * trim + ny * off}
              stroke={stroke}
              strokeWidth={baseW * 0.9}
              strokeLinecap="round"
            />
          </g>
        );
      }

      const off = 0.072;
      return (
        <g key={`b_${idx}`}>
          <line
            x1={p1.x + nx * off}
            y1={p1.y + ny * off}
            x2={p2.x + nx * off}
            y2={p2.y + ny * off}
            stroke={stroke}
            strokeWidth={baseW * 0.92}
            strokeLinecap="round"
          />
          <line
            x1={p1.x - nx * off}
            y1={p1.y - ny * off}
            x2={p2.x - nx * off}
            y2={p2.y - ny * off}
            stroke={stroke}
            strokeWidth={baseW * 0.92}
            strokeLinecap="round"
          />
        </g>
      );
    }

    if (bond.type === 'triple') {
      const off = 0.112;
      const trim = 0.08;
      return (
        <g key={`b_${idx}`}>
          <line
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={stroke}
            strokeWidth={baseW * 0.92}
            strokeLinecap="round"
          />
          <line
            x1={p1.x + ux * trim + nx * off}
            y1={p1.y + uy * trim + ny * off}
            x2={p2.x - ux * trim + nx * off}
            y2={p2.y - uy * trim + ny * off}
            stroke={stroke}
            strokeWidth={baseW * 0.85}
            strokeLinecap="round"
          />
          <line
            x1={p1.x + ux * trim - nx * off}
            y1={p1.y + uy * trim - ny * off}
            x2={p2.x - ux * trim - nx * off}
            y2={p2.y - uy * trim - ny * off}
            stroke={stroke}
            strokeWidth={baseW * 0.85}
            strokeLinecap="round"
          />
        </g>
      );
    }

    if (bond.type === 'wedge') {
      const toHasLabel = Boolean(labelMap.get(bond.to));
      const endRatio = toHasLabel ? 0.78 : 0.96;
      const ex = p1.x + dx * endRatio;
      const ey = p1.y + dy * endRatio;
      const halfBase = 0.115;
      const pts = `${p1.x.toFixed(3)},${p1.y.toFixed(3)} ${(ex + nx * halfBase).toFixed(3)},${(ey + ny * halfBase).toFixed(3)} ${(ex - nx * halfBase).toFixed(3)},${(ey - ny * halfBase).toFixed(3)}`;
      return (
        <polygon
          key={`b_${idx}`}
          points={pts}
          fill={stroke}
          stroke={stroke}
          strokeWidth={0.015}
          strokeLinejoin="round"
        />
      );
    }

    const bars = [0.2, 0.34, 0.48, 0.62, 0.76];
    return (
      <g key={`b_${idx}`}>
        {bars.map((t, bi) => {
          const cx = p1.x + dx * t;
          const cy = p1.y + dy * t;
          const halfW = 0.032 + (bi / (bars.length - 1)) * 0.088;
          return (
            <line
              key={bi}
              x1={cx - nx * halfW}
              y1={cy - ny * halfW}
              x2={cx + nx * halfW}
              y2={cy + ny * halfW}
              stroke={stroke}
              strokeWidth={0.046}
              strokeLinecap="round"
            />
          );
        })}
      </g>
    );
  };

  return (
    <div
      className={`relative w-full ${heightClass} rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden no-select`}
    >
      {cornerTag && (
        <span className="absolute top-2 left-2.5 z-10 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {cornerTag}
        </span>
      )}

      {showXrayToggle && (
        <button
          type="button"
          onClick={handleToggleXray}
          aria-pressed={xray}
          aria-label="Skelett-Röntgenbrille C & H umschalten"
          className={`absolute top-2 right-2 z-10 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
            xray
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
              : 'bg-slate-50/90 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
          }`}
        >
          {xray ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          <span>C &amp; H</span>
        </button>
      )}

      <svg
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        className={`w-full h-full text-slate-800 dark:text-slate-200 ${
          dragTraceMode ? 'touch-none' : ''
        }`}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerUp}
        onPointerLeave={handleSvgPointerUp}
      >
        <defs>
          <marker
            id="cip-arrow-head"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="4.5"
            markerHeight="4.5"
            orient="auto-start-reverse"
          >
            <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#4f46e5" />
          </marker>
        </defs>

        {molecule.atoms.map((atom) => {
          const isErr = errorSet.has(atom.id);
          const isGroup = groupSet.has(atom.id);
          const isChain = chainSet.has(atom.id);
          const isSide = sideSet.has(atom.id) && atom.el === 'C';
          if (!isErr && !isGroup && !isChain && !isSide) return null;

          const fill = isErr
            ? 'rgba(220, 38, 38, 0.22)'
            : isGroup
              ? 'rgba(13, 148, 136, 0.22)'
              : isChain
                ? 'rgba(79, 70, 229, 0.22)'
                : 'rgba(217, 119, 6, 0.20)';

          return <circle key={`aura_${atom.id}`} cx={atom.x} cy={atom.y} r={0.28} fill={fill} />;
        })}

        {molecule.bonds.map((b, i) => renderBond(b, i))}

        {cipArcData && (
          <path
            d={cipArcData.path}
            fill="none"
            stroke="#4f46e5"
            strokeWidth={0.055}
            strokeDasharray="0.11 0.06"
            strokeLinecap="round"
            markerEnd="url(#cip-arrow-head)"
          />
        )}

        {molecule.atoms.map((atom) => {
          const text = labelMap.get(atom.id);
          if (!text) {
            if (chainSet.has(atom.id) || errorSet.has(atom.id) || groupSet.has(atom.id)) {
              const dotColor = errorSet.has(atom.id)
                ? '#dc2626'
                : groupSet.has(atom.id)
                  ? '#0d9488'
                  : '#4f46e5';
              return <circle key={`dot_${atom.id}`} cx={atom.x} cy={atom.y} r={0.115} fill={dotColor} />;
            }
            return null;
          }

          const haloW = Math.max(0.36, text.length * 0.21 + 0.12);
          const haloH = 0.34;
          const textColorClass = errorSet.has(atom.id)
            ? 'fill-red-600 dark:fill-red-400'
            : groupSet.has(atom.id)
              ? 'fill-teal-700 dark:fill-teal-300'
              : getElementFillClass(atom.el);

          return (
            <g key={`lbl_${atom.id}`} pointerEvents="none">
              <rect
                x={atom.x - haloW / 2}
                y={atom.y - haloH / 2}
                width={haloW}
                height={haloH}
                rx={0.14}
                className="fill-white dark:fill-slate-900"
              />
              <text
                x={atom.x}
                y={atom.y + 0.01}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={xray && atom.el === 'C' ? 0.27 : 0.31}
                fontWeight={700}
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                className={textColorClass}
              >
                {text}
              </text>
            </g>
          );
        })}

        {numberedChainIds.map((atomId, idx) => {
          const atom = atomMap.get(atomId);
          if (!atom) return null;
          const { dx, dy } = getOutwardOffset(atom, 0.36);
          const bx = atom.x + dx;
          const by = atom.y + dy;
          return (
            <g key={`num_${atomId}`} pointerEvents="none">
              <circle cx={bx} cy={by} r={0.175} fill="#4f46e5" stroke="#ffffff" strokeWidth={0.03} />
              <text
                x={bx}
                y={by + 0.01}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={0.21}
                fontWeight={800}
                fill="#ffffff"
              >
                {idx + 1}
              </text>
            </g>
          );
        })}

        {chainEndMarkers &&
          (['a', 'b'] as const).map((which) => {
            const atomId = which === 'a' ? chainEndMarkers.aId : chainEndMarkers.bId;
            const atom = atomMap.get(atomId);
            if (!atom) return null;
            const { dx, dy } = getOutwardOffset(atom, 0.38);
            const bx = atom.x + dx;
            const by = atom.y + dy;
            const label = which === 'a' ? 'A' : 'B';
            const fill = which === 'a' ? '#4f46e5' : '#0d9488';
            return (
              <g
                key={`end_${which}`}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  onAtomTap?.(atomId);
                }}
              >
                <circle
                  cx={bx}
                  cy={by}
                  r={0.29}
                  fill={fill}
                  opacity={0.25}
                  className="animate-ping"
                  style={{ transformOrigin: `${bx}px ${by}px`, animationDuration: '1.8s' }}
                />
                <circle cx={bx} cy={by} r={0.22} fill={fill} stroke="#ffffff" strokeWidth={0.035} />
                <text
                  x={bx}
                  y={by + 0.01}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={0.24}
                  fontWeight={800}
                  fill="#ffffff"
                >
                  {label}
                </text>
              </g>
            );
          })}

        {chiralStarAtomIds.map((atomId) => {
          const atom = atomMap.get(atomId);
          if (!atom) return null;
          const { dx, dy } = getOutwardOffset(atom, 0.32);
          return (
            <g key={`star_${atomId}`} pointerEvents="none">
              <circle
                cx={atom.x}
                cy={atom.y}
                r={0.22}
                fill="rgba(217, 119, 6, 0.18)"
                stroke="#d97706"
                strokeWidth={0.04}
              />
              <circle
                cx={atom.x + dx}
                cy={atom.y + dy}
                r={0.16}
                fill="#d97706"
                stroke="#ffffff"
                strokeWidth={0.025}
              />
              <text
                x={atom.x + dx}
                y={atom.y + dy + 0.03}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={0.28}
                fontWeight={800}
                fill="#ffffff"
              >
                *
              </text>
            </g>
          );
        })}

        {cipOverlay &&
          cipOverlay.center.substituents.map((sub) => {
            const centerAtom = atomMap.get(cipOverlay.center.atomId);
            const subAtom = atomMap.get(sub.atomId);
            if (!centerAtom || !subAtom) return null;
            const dx = subAtom.x - centerAtom.x;
            const dy = subAtom.y - centerAtom.y;
            const len = Math.hypot(dx, dy) || 1;
            const bx = subAtom.x + (dx / len) * 0.36;
            const by = subAtom.y + (dy / len) * 0.36;
            const badgeColor =
              sub.priority === 1
                ? '#0d9488'
                : sub.priority === 2
                  ? '#4f46e5'
                  : sub.priority === 3
                    ? '#d97706'
                    : '#64748b';
            return (
              <g key={`cip_${sub.id}`} pointerEvents="none">
                <circle cx={bx} cy={by} r={0.185} fill={badgeColor} stroke="#ffffff" strokeWidth={0.03} />
                <text
                  x={bx}
                  y={by + 0.01}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={0.22}
                  fontWeight={800}
                  fill="#ffffff"
                >
                  {sub.priority}
                </text>
              </g>
            );
          })}

        {(interactive || dragTraceMode) &&
          molecule.atoms.map((atom) => (
            <circle
              key={`hit_${atom.id}`}
              cx={atom.x}
              cy={atom.y}
              r={0.42}
              fill="transparent"
              data-atom-id={atom.id}
              className="cursor-pointer"
              onPointerDown={(e) => {
                if (dragTraceMode) {
                  e.preventDefault();
                  draggingRef.current = true;
                  lastEnteredRef.current = atom.id;
                  onTraceStart?.(atom.id);
                }
              }}
              onClick={() => {
                if (!dragTraceMode) {
                  onAtomTap?.(atom.id);
                }
              }}
            />
          ))}
      </svg>
    </div>
  );
};

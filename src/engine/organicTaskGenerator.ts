import { SeededRNG } from './prng';
import { getMoleculeById } from './organicEngine';
import type {
  ErrorCard,
  FunctionalGroupCatalogItem,
  IsomerPair,
  LevelId,
  Molecule,
  MoleculeFunctionalGroup,
  MoleculesDatabase,
  OrganicFocusFilter,
  OrganicPracticeMode,
  OrganicTask,
  OrganicTaskKind,
  WeaknessRecord,
} from '../types/organic';

export interface OrganicTaskGenOptions {
  db: MoleculesDatabase;
  level: LevelId;
  practiceMode: OrganicPracticeMode;
  focus?: OrganicFocusFilter;
  weaknesses?: Record<string, WeaknessRecord>;
  onlyMoleculeIds?: string[];
  recentMoleculeIds?: string[];
  stepIndex?: number;
  rng?: SeededRNG;
}

function randomPick<T>(arr: readonly T[], rng?: SeededRNG): T {
  if (rng) return rng.pick(arr);
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomFloat(rng?: SeededRNG): number {
  return rng ? rng.next() : Math.random();
}

function shuffleArr<T>(arr: readonly T[], rng?: SeededRNG): T[] {
  if (rng) return rng.shuffle(arr);
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function matchesFocusFilter(mol: Molecule, focus: OrganicFocusFilter): boolean {
  if (focus === 'all') return true;
  if (focus === 'rings') {
    return (
      mol.isCyclic ||
      mol.tags.some((t) => ['ring', 'aromat', 'cycloalkan', 'phenol'].includes(t))
    );
  }
  if (focus === 'biochem') {
    return mol.tags.some((t) =>
      ['biochemie', 'prioritaet', 'polyfunktionell', 'aminosaeure', 'peptid', 'zucker'].includes(t)
    );
  }
  if (focus === 'isomerism') {
    return mol.tags.some((t) => ['isomerie', 'ez', 'chiral'].includes(t));
  }
  if (focus === 'chiral') {
    return (
      mol.chiralCenters.length > 0 ||
      mol.tags.some((t) => ['chiral', 'achiral_falle', 'p4_vorne', 'cip_ausnahme'].includes(t))
    );
  }
  return true;
}

function selectMoleculePool(
  db: MoleculesDatabase,
  level: LevelId,
  focus: OrganicFocusFilter,
  predicate: (m: Molecule) => boolean,
  onlyMoleculeIds?: string[],
  rng?: SeededRNG
): Molecule[] {
  const base = db.molecules.filter(predicate);
  if (onlyMoleculeIds && onlyMoleculeIds.length > 0) {
    const filtered = base.filter((m) => onlyMoleculeIds.includes(m.id));
    if (filtered.length > 0) return filtered;
  }

  let levelPool: Molecule[];
  if (level === 1) {
    levelPool = base.filter((m) => m.level === 1);
  } else if (level === 2) {
    const l2 = base.filter((m) => m.level === 2);
    const l1 = base.filter((m) => m.level === 1);
    const useReview = l1.length > 0 && l2.length > 0 && randomFloat(rng) < 0.2;
    levelPool = useReview ? l1 : l2.length > 0 ? l2 : l1;
  } else {
    levelPool = base.filter((m) => m.level === 3);
  }

  if (focus !== 'all') {
    const focusedLevel = levelPool.filter((m) => matchesFocusFilter(m, focus));
    if (focusedLevel.length > 0) return focusedLevel;
    const focusedAny = base.filter((m) => matchesFocusFilter(m, focus));
    if (focusedAny.length > 0) return focusedAny;
  }

  return levelPool.length > 0 ? levelPool : base;
}

function weightedMoleculePick(
  pool: Molecule[],
  weaknesses: Record<string, WeaknessRecord> | undefined,
  recentIds: string[] | undefined,
  rng?: SeededRNG
): Molecule {
  const weights = pool.map((mol) => {
    let w = 1.0;
    const rec = weaknesses?.[mol.id];
    if (rec) {
      const penalty = rec.mistakes * 1.4 + rec.hintsUsed * 0.9 - rec.streak * 0.5;
      if (penalty > 0) w += Math.min(4.5, penalty);
    }
    if (recentIds && recentIds.includes(mol.id)) {
      w *= 0.12;
    }
    return Math.max(0.06, w);
  });

  const total = weights.reduce((a, b) => a + b, 0);
  let r = randomFloat(rng) * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

function buildGroupDistractors(
  db: MoleculesDatabase,
  targetGroup: MoleculeFunctionalGroup,
  level: LevelId,
  rng?: SeededRNG
): FunctionalGroupCatalogItem[] {
  const catalog = db.meta.functionalGroupCatalog;
  const targetCat = catalog.find((c) => c.id === targetGroup.type);
  if (!targetCat) return catalog.slice(0, 4);

  const stageCatalog = catalog.filter(
    (c) => c.level <= Math.max(level, targetCat.level) && c.id !== targetCat.id
  );

  const trapPriorityMap: Record<string, string[]> = {
    carboxyl: ['keton', 'hydroxyl', 'aldehyd', 'ester'],
    ester: ['keton', 'ether', 'carboxyl', 'aldehyd'],
    amid: ['keton', 'amin', 'carboxyl', 'ester'],
    phenol: ['hydroxyl', 'aromat', 'ether', 'keton'],
    aldehyd: ['keton', 'carboxyl', 'hydroxyl'],
    keton: ['aldehyd', 'carboxyl', 'ether'],
    ether: ['ester', 'hydroxyl', 'keton'],
    alken: ['alkin', 'aromat', 'halogen'],
    alkin: ['alken', 'halogen', 'hydroxyl'],
    thiol: ['hydroxyl', 'amin', 'ether'],
  };

  const preferredIds = trapPriorityMap[targetGroup.type] ?? [];
  const chosen: FunctionalGroupCatalogItem[] = [targetCat];

  for (const prefId of preferredIds) {
    if (chosen.length >= 4) break;
    const item = stageCatalog.find((c) => c.id === prefId);
    if (item && !chosen.some((x) => x.id === item.id)) {
      chosen.push(item);
    }
  }

  const remaining = shuffleArr(
    stageCatalog.filter((c) => !chosen.some((x) => x.id === c.id)),
    rng
  );
  for (const item of remaining) {
    if (chosen.length >= 4) break;
    chosen.push(item);
  }

  return shuffleArr(chosen, rng);
}

function pickTargetGroup(mol: Molecule, rng?: SeededRNG): MoleculeFunctionalGroup {
  const withTrap = mol.functionalGroups.filter((g) => g.trap);
  if (withTrap.length > 0 && randomFloat(rng) < 0.65) {
    return randomPick(withTrap, rng);
  }
  return randomPick(mol.functionalGroups, rng);
}

function buildGroupsTask(
  opts: OrganicTaskGenOptions,
  variant: 'groups_tap' | 'groups_identify'
): OrganicTask {
  const pool = selectMoleculePool(
    opts.db,
    opts.level,
    opts.focus ?? 'all',
    (m) => m.functionalGroups.length > 0,
    opts.onlyMoleculeIds,
    opts.rng
  );
  const mol = weightedMoleculePick(pool, opts.weaknesses, opts.recentMoleculeIds, opts.rng);
  const targetGroup = pickTargetGroup(mol, opts.rng);

  return {
    id: `task_${Date.now()}_${Math.floor(randomFloat(opts.rng) * 1e6)}`,
    kind: variant,
    level: opts.level,
    molecule: mol,
    targetGroup,
    groupOptions:
      variant === 'groups_identify'
        ? buildGroupDistractors(opts.db, targetGroup, opts.level, opts.rng)
        : undefined,
  };
}

function buildChainTask(opts: OrganicTaskGenOptions): OrganicTask {
  const pool = selectMoleculePool(
    opts.db,
    opts.level,
    opts.focus ?? 'all',
    (m) => Boolean(m.chainTrace?.enabled && m.chainTrace.validChains.length > 0),
    opts.onlyMoleculeIds,
    opts.rng
  );
  const mol = weightedMoleculePick(pool, opts.weaknesses, opts.recentMoleculeIds, opts.rng);

  return {
    id: `task_${Date.now()}_${Math.floor(randomFloat(opts.rng) * 1e6)}`,
    kind: 'chain_trace',
    level: opts.level,
    molecule: mol,
  };
}

function buildIupacTask(opts: OrganicTaskGenOptions): OrganicTask {
  const pool = selectMoleculePool(
    opts.db,
    opts.level,
    opts.focus ?? 'all',
    (m) => Boolean(m.iupacBuilder?.enabled && m.iupacBuilder.correctChips.length > 0),
    opts.onlyMoleculeIds,
    opts.rng
  );
  const mol = weightedMoleculePick(pool, opts.weaknesses, opts.recentMoleculeIds, opts.rng);
  const rawChips = [
    ...(mol.iupacBuilder?.correctChips ?? []),
    ...(mol.iupacBuilder?.distractorChips ?? []),
  ];
  const indexed = rawChips.map((text, idx) => ({ uid: `c_${idx}_${text}`, text }));

  return {
    id: `task_${Date.now()}_${Math.floor(randomFloat(opts.rng) * 1e6)}`,
    kind: 'iupac_build',
    level: opts.level,
    molecule: mol,
    shuffledChips: shuffleArr(indexed, opts.rng),
  };
}

function buildErrorSwipeTask(opts: OrganicTaskGenOptions): OrganicTask {
  const cards = opts.db.errorCards;
  let pool: ErrorCard[];
  if (opts.level === 1) {
    pool = cards.filter((c) => c.level === 1);
  } else if (opts.level === 2) {
    const l2 = cards.filter((c) => c.level === 2);
    const l1 = cards.filter((c) => c.level === 1);
    pool = l1.length > 0 && randomFloat(opts.rng) < 0.2 ? l1 : l2;
  } else {
    pool = cards.filter((c) => c.level === 3);
  }

  if (opts.onlyMoleculeIds && opts.onlyMoleculeIds.length > 0) {
    const targeted = cards.filter((c) => opts.onlyMoleculeIds!.includes(c.molId));
    if (targeted.length > 0) pool = targeted;
  }

  if (opts.recentMoleculeIds && opts.recentMoleculeIds.length > 0) {
    const fresh = pool.filter((c) => !opts.recentMoleculeIds!.includes(c.molId));
    if (fresh.length > 0) pool = fresh;
  }

  const card = randomPick(pool.length > 0 ? pool : cards, opts.rng);
  const mol = getMoleculeById(opts.db, card.molId) ?? opts.db.molecules[0];

  return {
    id: `task_${Date.now()}_${Math.floor(randomFloat(opts.rng) * 1e6)}`,
    kind: 'error_swipe',
    level: opts.level,
    molecule: mol,
    errorCard: card,
  };
}

function buildIsomerCompareTask(opts: OrganicTaskGenOptions): OrganicTask {
  const pairs = opts.db.isomerPairs;
  let pool: IsomerPair[];
  if (opts.level === 1) {
    pool = pairs.filter((p) => p.level === 1);
  } else if (opts.level === 2) {
    pool = pairs.filter((p) => p.level <= 2);
  } else {
    pool = pairs.filter((p) => p.level === 3);
  }

  if (opts.recentMoleculeIds && opts.recentMoleculeIds.length > 0) {
    const fresh = pool.filter((p) => !opts.recentMoleculeIds!.includes(p.molA));
    if (fresh.length > 0) pool = fresh;
  }

  const pair = randomPick(pool.length > 0 ? pool : pairs, opts.rng);
  const molA = getMoleculeById(opts.db, pair.molA) ?? opts.db.molecules[0];
  const molB = getMoleculeById(opts.db, pair.molB) ?? opts.db.molecules[1];

  return {
    id: `task_${Date.now()}_${Math.floor(randomFloat(opts.rng) * 1e6)}`,
    kind: 'isomer_compare',
    level: opts.level,
    molecule: molA,
    partnerMolecule: molB,
    isomerPair: pair,
  };
}

function buildChiralScanTask(opts: OrganicTaskGenOptions): OrganicTask {
  const wantChiral = randomFloat(opts.rng) < 0.62;
  let pool = selectMoleculePool(
    opts.db,
    3,
    opts.focus === 'chiral' ? 'all' : opts.focus ?? 'all',
    (m) => (wantChiral ? m.chiralCenters.length > 0 : m.chiralCenters.length === 0),
    opts.onlyMoleculeIds,
    opts.rng
  );
  if (pool.length === 0) {
    pool = opts.db.molecules.filter((m) => m.level === 3);
  }
  const mol = weightedMoleculePick(pool, opts.weaknesses, opts.recentMoleculeIds, opts.rng);

  return {
    id: `task_${Date.now()}_${Math.floor(randomFloat(opts.rng) * 1e6)}`,
    kind: 'chiral_scan',
    level: opts.level,
    molecule: mol,
  };
}

function buildCipTask(opts: OrganicTaskGenOptions): OrganicTask {
  const pool = selectMoleculePool(
    opts.db,
    3,
    'all',
    (m) => m.chiralCenters.length > 0,
    opts.onlyMoleculeIds,
    opts.rng
  );
  const mol = weightedMoleculePick(pool, opts.weaknesses, opts.recentMoleculeIds, opts.rng);
  const center = randomPick(mol.chiralCenters, opts.rng);

  return {
    id: `task_${Date.now()}_${Math.floor(randomFloat(opts.rng) * 1e6)}`,
    kind: 'cip_rs',
    level: opts.level,
    molecule: mol,
    chiralCenter: center,
    shuffledSubstituents: shuffleArr(center.substituents, opts.rng),
  };
}

export function generateOrganicTask(opts: OrganicTaskGenOptions): OrganicTask {
  const step = opts.stepIndex ?? Math.floor(randomFloat(opts.rng) * 100);
  const focus = opts.focus ?? 'all';

  if (opts.practiceMode === 'groups') {
    const variant: 'groups_tap' | 'groups_identify' =
      step % 2 === 0 ? 'groups_tap' : 'groups_identify';
    return buildGroupsTask(opts, variant);
  }

  if (opts.practiceMode === 'chain') {
    return buildChainTask(opts);
  }

  if (opts.practiceMode === 'iupac') {
    return buildIupacTask(opts);
  }

  if (opts.practiceMode === 'expert') {
    if (focus === 'isomerism') {
      return buildIsomerCompareTask(opts);
    }
    if (focus === 'chiral') {
      return step % 2 === 0 ? buildChiralScanTask(opts) : buildCipTask(opts);
    }
    if (opts.level === 3) {
      const rotation: OrganicTaskKind[] = [
        'cip_rs',
        'chiral_scan',
        'isomer_compare',
        'error_swipe',
      ];
      const kind = rotation[step % rotation.length];
      if (kind === 'cip_rs') return buildCipTask(opts);
      if (kind === 'chiral_scan') return buildChiralScanTask(opts);
      if (kind === 'isomer_compare') return buildIsomerCompareTask(opts);
      return buildErrorSwipeTask(opts);
    }
    return step % 2 === 0 ? buildErrorSwipeTask(opts) : buildIsomerCompareTask(opts);
  }

  if (focus === 'isomerism') {
    return step % 3 === 0 ? buildErrorSwipeTask(opts) : buildIsomerCompareTask(opts);
  }
  if (focus === 'chiral') {
    const rot: OrganicTaskKind[] = ['chiral_scan', 'cip_rs', 'iupac_build', 'isomer_compare'];
    const k = rot[step % rot.length];
    if (k === 'chiral_scan') return buildChiralScanTask(opts);
    if (k === 'cip_rs') return buildCipTask(opts);
    if (k === 'iupac_build') return buildIupacTask(opts);
    return buildIsomerCompareTask(opts);
  }

  if (opts.level === 3) {
    const rot: OrganicTaskKind[] = [
      'groups_identify',
      'iupac_build',
      'cip_rs',
      'chain_trace',
      'isomer_compare',
      'chiral_scan',
      'groups_tap',
      'error_swipe',
    ];
    return dispatchByKind(rot[step % rot.length], opts);
  }

  const rot: OrganicTaskKind[] = [
    'groups_tap',
    'chain_trace',
    'iupac_build',
    'error_swipe',
    'groups_identify',
    'isomer_compare',
  ];
  return dispatchByKind(rot[step % rot.length], opts);
}

function dispatchByKind(kind: OrganicTaskKind, opts: OrganicTaskGenOptions): OrganicTask {
  switch (kind) {
    case 'groups_tap':
      return buildGroupsTask(opts, 'groups_tap');
    case 'groups_identify':
      return buildGroupsTask(opts, 'groups_identify');
    case 'chain_trace':
      return buildChainTask(opts);
    case 'iupac_build':
      return buildIupacTask(opts);
    case 'error_swipe':
      return buildErrorSwipeTask(opts);
    case 'isomer_compare':
      return buildIsomerCompareTask(opts);
    case 'chiral_scan':
      return buildChiralScanTask(opts);
    case 'cip_rs':
      return buildCipTask(opts);
  }
}

export function generateDuelDeck(
  db: MoleculesDatabase,
  level: LevelId,
  seed: string
): OrganicTask[] {
  const rng = new SeededRNG(seed);
  const recent: string[] = [];
  const tasks: OrganicTask[] = [];

  for (let i = 0; i < 15; i++) {
    const task = generateOrganicTask({
      db,
      level,
      practiceMode: 'mixed',
      stepIndex: i,
      recentMoleculeIds: recent.slice(-5),
      rng,
    });
    tasks.push({ ...task, id: `${seed}_t${i}` });
    recent.push(task.molecule.id);
  }

  return tasks;
}

import type {
  ChiralCenterSpec,
  ErrorCardCategory,
  FunctionalGroupCatalogItem,
  IsomerRelation,
  Molecule,
  MoleculeAtom,
  MoleculeFunctionalGroup,
  MoleculesDatabase,
  OrganicErrorCategory,
} from '../types/organic';

const ALKANE_STEMS: Record<number, string> = {
  1: 'Meth-',
  2: 'Eth-',
  3: 'Prop-',
  4: 'But-',
  5: 'Pent-',
  6: 'Hex-',
  7: 'Hept-',
  8: 'Oct-',
  9: 'Non-',
  10: 'Dec-',
};

export function getAlkaneStem(carbonCount: number): string {
  if (carbonCount <= 0) return '—';
  return ALKANE_STEMS[carbonCount] ?? `${carbonCount}-C-`;
}

export function getMoleculeById(db: MoleculesDatabase, id: string): Molecule | undefined {
  return (
    db.molecules.find((m) => m.id === id) ??
    db.partnerMolecules.find((m) => m.id === id)
  );
}

export function getCatalogItem(
  db: MoleculesDatabase,
  groupType: string
): FunctionalGroupCatalogItem | undefined {
  return db.meta.functionalGroupCatalog.find((g) => g.id === groupType);
}

export function formatMoleculeHeaderName(mol: Molecule): {
  primary: string;
  secondary: string | null;
} {
  if (mol.showCommonName && mol.commonName) {
    return {
      primary: mol.commonName,
      secondary: mol.iupacName,
    };
  }
  return {
    primary: mol.iupacName,
    secondary: mol.commonName && mol.commonName !== mol.iupacName ? mol.commonName : null,
  };
}

export function areAtomsBonded(mol: Molecule, aId: string, bId: string): boolean {
  return mol.bonds.some(
    (b) => (b.from === aId && b.to === bId) || (b.from === bId && b.to === aId)
  );
}

export function isContiguousPath(mol: Molecule, atomIds: string[]): boolean {
  if (atomIds.length <= 1) return true;
  for (let i = 0; i < atomIds.length - 1; i++) {
    if (!areAtomsBonded(mol, atomIds[i], atomIds[i + 1])) return false;
  }
  return true;
}

function sameArray(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function sameArrayEitherDir(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  if (sameArray(a, b)) return true;
  return a.every((v, i) => v === b[b.length - 1 - i]);
}

export interface ValidationFeedback {
  ok: boolean;
  title: string;
  detail: string;
  errorCategory?: OrganicErrorCategory;
}

export function validateChainTrace(
  mol: Molecule,
  selectedChain: string[]
): ValidationFeedback {
  const spec = mol.chainTrace;
  if (!spec || !spec.enabled) {
    return { ok: true, title: 'Korrekt', detail: '' };
  }

  if (selectedChain.length === 0) {
    return {
      ok: false,
      title: 'Keine Kette markiert',
      detail: 'Tippe oder ziehe über die Kohlenstoffatome der längsten Hauptkette.',
      errorCategory: 'chain',
    };
  }

  if (!isContiguousPath(mol, selectedChain)) {
    return {
      ok: false,
      title: 'Kette unterbrochen',
      detail: 'Die gewählten C-Atome müssen eine durchgehende, direkt verbundene Kette bilden.',
      errorCategory: 'chain',
    };
  }

  const matched = spec.validChains.some((valid) => sameArrayEitherDir(selectedChain, valid));
  if (matched) {
    const len = selectedChain.length;
    return {
      ok: true,
      title: `Hauptkette gefunden (${len} C – ${getAlkaneStem(len)})`,
      detail: 'Jetzt Schritt 2: Tippe das Ende A oder B an, das C-1 erhält.',
    };
  }

  const expectedLen = spec.validChains[0]?.length ?? 0;
  if (selectedChain.length < expectedLen) {
    return {
      ok: false,
      title: `Zu kurz (${selectedChain.length} statt ${expectedLen} C-Atome)`,
      detail: `Es gibt eine längere zusammenhängende Hauptkette mit ${expectedLen} C-Atomen (${getAlkaneStem(expectedLen)}). Folge auch den Knicken!`,
      errorCategory: 'chain',
    };
  }

  if (selectedChain.length > expectedLen) {
    return {
      ok: false,
      title: 'Hauptfunktion nicht in der Kette',
      detail: `Die gültige Hauptkette hat ${expectedLen} C-Atome (${getAlkaneStem(expectedLen)}) und muss die Hauptfunktionsgruppe bzw. Mehrfachbindung enthalten.`,
      errorCategory: 'chain',
    };
  }

  return {
    ok: false,
    title: 'Andere Hauptkette erforderlich',
    detail:
      'Bei gleicher Länge gewinnt die Kette mit der Hauptfunktionsgruppe, Mehrfachbindung oder den meisten Verzweigungen.',
    errorCategory: 'chain',
  };
}

export function validateChainNumbering(
  mol: Molecule,
  numberedChain: string[]
): ValidationFeedback {
  const spec = mol.chainTrace;
  if (!spec || !spec.enabled) {
    return { ok: true, title: 'Korrekt', detail: '' };
  }

  const matched = spec.validNumberedChains.some((valid) => sameArray(numberedChain, valid));
  if (matched) {
    return {
      ok: true,
      title: 'Nummerierung korrekt!',
      detail: spec.numberingRule,
    };
  }

  return {
    ok: false,
    title: 'Falsches Kettenende als C-1',
    detail: spec.numberingRule,
    errorCategory: 'numbering',
  };
}

export function validateGroupTap(
  db: MoleculesDatabase,
  mol: Molecule,
  targetGroup: MoleculeFunctionalGroup,
  tappedAtomId: string
): ValidationFeedback {
  const matchingGroups = mol.functionalGroups.filter((g) => g.type === targetGroup.type);
  const hitGroup = matchingGroups.find((g) => g.atomIds.includes(tappedAtomId));
  const targetCat = getCatalogItem(db, targetGroup.type);

  if (hitGroup) {
    return {
      ok: true,
      title: `${targetCat?.short ?? targetGroup.type} erkannt!`,
      detail:
        hitGroup.trap ??
        (targetCat?.suffix
          ? `Typische Endung: ${targetCat.suffix}${targetCat.prefix ? ` (als Neben-Präfix: ${targetCat.prefix})` : ''}.`
          : `Typisches Präfix: ${targetCat?.prefix ?? '—'}.`),
    };
  }

  const otherGroup = mol.functionalGroups.find((g) => g.atomIds.includes(tappedAtomId));
  if (otherGroup) {
    const otherCat = getCatalogItem(db, otherGroup.type);
    if (otherGroup.trap) {
      return {
        ok: false,
        title: `Das gehört zur ${otherCat?.short ?? otherGroup.type}!`,
        detail: otherGroup.trap,
        errorCategory: 'groups',
      };
    }
    return {
      ok: false,
      title: `Das ist die ${otherCat?.short ?? otherGroup.type}`,
      detail: `Gesucht war die ${targetCat?.name ?? targetGroup.type}. Achte auf die genaue Atomkombination.`,
      errorCategory: 'groups',
    };
  }

  return {
    ok: false,
    title: 'Dort liegt keine gesuchte Gruppe',
    detail: `Gesucht war die ${targetCat?.name ?? targetGroup.type}. Tippe direkt auf ein Atom dieser Gruppe.`,
    errorCategory: 'groups',
  };
}

export function validateGroupIdentify(
  db: MoleculesDatabase,
  targetGroup: MoleculeFunctionalGroup,
  pickedGroupId: string
): ValidationFeedback {
  const targetCat = getCatalogItem(db, targetGroup.type);
  const pickedCat = getCatalogItem(db, pickedGroupId);

  if (pickedGroupId === targetGroup.type) {
    return {
      ok: true,
      title: `Richtig: ${targetCat?.short ?? targetGroup.type}`,
      detail:
        targetGroup.trap ??
        (targetCat?.suffix
          ? `Suffix: ${targetCat.suffix}${targetCat.prefix ? ` · Präfix: ${targetCat.prefix}` : ''}`
          : `Präfix: ${targetCat?.prefix ?? '—'}`),
    };
  }

  if (targetGroup.trap) {
    return {
      ok: false,
      title: `Nicht ${pickedCat?.short ?? pickedGroupId} – zerlege die Gruppe nicht!`,
      detail: targetGroup.trap,
      errorCategory: 'groups',
    };
  }

  if (
    targetGroup.type === 'carboxyl' &&
    (pickedGroupId === 'keton' || pickedGroupId === 'hydroxyl' || pickedGroupId === 'aldehyd')
  ) {
    return {
      ok: false,
      title: 'Carboxylgruppe nicht zerlegen!',
      detail:
        'C=O und −OH am selben C-Atom bilden zusammen eine Carboxylgruppe (−COOH), kein Keton + Alkohol.',
      errorCategory: 'groups',
    };
  }
  if (targetGroup.type === 'ester' && (pickedGroupId === 'keton' || pickedGroupId === 'ether')) {
    return {
      ok: false,
      title: 'Estergruppe als Ganzes sehen!',
      detail: '−COO− ist eine Estergruppe und keine Kombination aus Keton und Ether.',
      errorCategory: 'groups',
    };
  }
  if (targetGroup.type === 'amid' && (pickedGroupId === 'keton' || pickedGroupId === 'amin')) {
    return {
      ok: false,
      title: 'Amid- / Peptidbindung nicht zerlegen!',
      detail: '−CO−NH− ist eine eigene funktionelle Gruppe (Amid/Peptid), kein Keton + Amin.',
      errorCategory: 'groups',
    };
  }
  if (targetGroup.type === 'phenol' && pickedGroupId === 'hydroxyl') {
    return {
      ok: false,
      title: 'Phenol ≠ gewöhnlicher Alkohol',
      detail:
        'Sitzt −OH direkt an einem Benzolring, handelt es sich um eine phenolische OH-Gruppe (schwach sauer).',
      errorCategory: 'groups',
    };
  }

  return {
    ok: false,
    title: `Korrekt ist: ${targetCat?.short ?? targetGroup.type}`,
    detail: `Du hast „${pickedCat?.short ?? pickedGroupId}“ gewählt. Prüfe Bindungsordnung und beteiligte Heteroatome der markierten Gruppe.`,
    errorCategory: 'groups',
  };
}

export function validateIupacBuild(
  mol: Molecule,
  selectedTexts: string[]
): ValidationFeedback {
  const spec = mol.iupacBuilder;
  if (!spec || !spec.enabled) {
    return { ok: true, title: 'Korrekt', detail: '' };
  }

  const joined = selectedTexts.join('');
  const expectedJoined = spec.correctChips.join('');

  if (joined === expectedJoined) {
    return {
      ok: true,
      title: `Korrekt: ${mol.iupacName}`,
      detail: spec.ruleHint,
    };
  }

  return {
    ok: false,
    title: `Korrekt lautet der Name: ${mol.iupacName}`,
    detail: spec.ruleHint,
    errorCategory: 'iupac',
  };
}

export function validateChiralScan(
  mol: Molecule,
  tappedAtomId: string | 'ACHIRAL'
): ValidationFeedback {
  const chiralIds = mol.chiralCenters.map((c) => c.atomId);

  if (tappedAtomId === 'ACHIRAL') {
    if (chiralIds.length === 0) {
      return {
        ok: true,
        title: 'Richtig erkannt: Achiral!',
        detail:
          mol.achiralReason ??
          'Kein Kohlenstoffatom in diesem Molekül trägt vier verschiedene Substituenten.',
      };
    }
    const center = mol.chiralCenters[0];
    return {
      ok: false,
      title: 'Dieses Molekül ist chiral!',
      detail: `Es besitzt ein Chiralitätszentrum (markiert mit *): ${center.substituents
        .map((s) => s.label)
        .join(', ')} sind vier verschiedene Substituenten.`,
      errorCategory: 'stereo',
    };
  }

  if (chiralIds.includes(tappedAtomId)) {
    const center = mol.chiralCenters.find((c) => c.atomId === tappedAtomId)!;
    return {
      ok: true,
      title: 'Chiralitätszentrum C* gefunden!',
      detail: `Vier verschiedene Substituenten am C*: ${center.substituents
        .map((s) => s.label)
        .join(', ')}.`,
    };
  }

  const atom: MoleculeAtom | undefined = mol.atoms.find((a) => a.id === tappedAtomId);
  if (!atom) {
    return {
      ok: false,
      title: 'Kein Chiralitätszentrum',
      detail: 'Wähle ein sp³-C-Atom mit vier verschiedenen Substituenten – oder „achiral“.',
      errorCategory: 'stereo',
    };
  }

  if (atom.achiralNote) {
    return {
      ok: false,
      title: 'Dieses Atom ist achiral',
      detail: atom.achiralNote,
      errorCategory: 'stereo',
    };
  }

  if (atom.el !== 'C') {
    return {
      ok: false,
      title: `${atom.el}-Atom ist hier kein C*-Zentrum`,
      detail:
        'Suche nach einem sp³-hybridisierten Kohlenstoffatom mit vier verschiedenen Bindungspartnern.',
      errorCategory: 'stereo',
    };
  }

  const hasMultipleBond = mol.bonds.some(
    (b) =>
      (b.from === atom.id || b.to === atom.id) &&
      (b.type === 'double' || b.type === 'triple')
  );
  if (hasMultipleBond) {
    return {
      ok: false,
      title: 'Mehrfachbindung (sp² / sp) – achiral!',
      detail:
        'Dieses C-Atom trägt eine Doppel- oder Dreifachbindung und hat daher weniger als 4 verschiedene Substituenten.',
      errorCategory: 'stereo',
    };
  }

  if (atom.h >= 2) {
    return {
      ok: false,
      title: `${atom.h} gleiche H-Atome – achiral!`,
      detail: `Dieses C-Atom trägt ${atom.h} identische Wasserstoffatome (−CH${atom.h === 2 ? '₂' : '₃'}) und kann kein Chiralitätszentrum sein.`,
      errorCategory: 'stereo',
    };
  }

  return {
    ok: false,
    title: 'Keine 4 verschiedenen Substituenten',
    detail:
      mol.achiralReason ??
      'Dieses C-Atom trägt zwei identische Reste (Symmetrie) und ist daher kein Chiralitätszentrum.',
    errorCategory: 'stereo',
  };
}

export function validateCipConfig(
  center: ChiralCenterSpec,
  chosen: 'R' | 'S'
): ValidationFeedback {
  if (chosen === center.config) {
    return {
      ok: true,
      title: `Korrekt: (${center.config})-Konfiguration!`,
      detail: center.cipHint,
    };
  }

  if (center.lowestPointsForward) {
    return {
      ok: false,
      title: `Achtung: Priorität-4-vorne-Umkehrregel! Korrekt ist (${center.config})`,
      detail: center.cipHint,
      errorCategory: 'stereo',
    };
  }

  return {
    ok: false,
    title: `Korrekt ist (${center.config})`,
    detail: center.cipHint,
    errorCategory: 'stereo',
  };
}

export const ISOMER_RELATION_LABELS: Record<IsomerRelation, { label: string; short: string }> = {
  identical: { label: 'Identisch', short: 'Identisch' },
  constitutional: { label: 'Konstitutionsisomere', short: 'Konstitution' },
  ez: { label: 'E/Z-Isomere', short: 'E/Z-Isomere' },
  enantiomer: { label: 'Enantiomere', short: 'Enantiomere' },
};

export const ERROR_CARD_CATEGORY_LABELS: Record<
  Exclude<ErrorCardCategory, null>,
  string
> = {
  kette: 'Längste Kette',
  nummerierung: 'Nummerierung',
  syntax: 'Syntax / Alphabet',
  gruppe: 'Funktionsgruppe',
  bindigkeit: 'Bindigkeit',
  stereo: 'Stereochemie / CIP',
};

export function mapErrorCardCategoryToOrganic(
  cat: ErrorCardCategory
): OrganicErrorCategory {
  switch (cat) {
    case 'kette':
      return 'chain';
    case 'nummerierung':
      return 'numbering';
    case 'gruppe':
      return 'groups';
    case 'stereo':
      return 'stereo';
    case 'syntax':
    case 'bindigkeit':
    default:
      return 'iupac';
  }
}

export function getBestHintForMolecule(mol: Molecule): string {
  if (mol.hint) return mol.hint;
  if (mol.chiralCenters.length > 0 && mol.chiralCenters[0].cipHint) {
    return mol.chiralCenters[0].cipHint;
  }
  if (mol.iupacBuilder?.ruleHint) return mol.iupacBuilder.ruleHint;
  if (mol.chainTrace?.numberingRule) return mol.chainTrace.numberingRule;
  return 'Nutze die Skelett-Röntgenbrille („C & H“), um alle C- und H-Atome sichtbar zu machen.';
}

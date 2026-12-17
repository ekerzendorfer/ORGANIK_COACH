export type LevelId = 1 | 2 | 3;

export type BondType = 'single' | 'double' | 'triple' | 'wedge' | 'dash';

export interface FunctionalGroupCatalogItem {
  id: string;
  name: string;
  short: string;
  level: LevelId;
  suffix: string | null;
  prefix: string | null;
  priority: number;
}

export interface MoleculeAtom {
  id: string;
  el: string;
  x: number;
  y: number;
  h: number;
  showLabel: boolean;
  achiralNote?: string;
}

export interface MoleculeBond {
  from: string;
  to: string;
  type: BondType;
}

export interface MoleculeFunctionalGroup {
  type: string;
  atomIds: string[];
  isPrimary: boolean;
  trap?: string;
}

export interface ChainTraceSpec {
  enabled: boolean;
  validChains: string[][];
  validNumberedChains: string[][];
  numberingRule: string;
}

export interface IupacBuilderSpec {
  enabled: boolean;
  correctChips: string[];
  distractorChips: string[];
  ruleHint: string;
}

export interface CipSubstituent {
  id: string;
  atomId: string;
  label: string;
  priority: 1 | 2 | 3 | 4;
  reason: string;
}

export interface ChiralCenterSpec {
  atomId: string;
  config: 'R' | 'S';
  lowestPointsForward: boolean;
  substituents: CipSubstituent[];
  cipHint: string;
}

export interface Molecule {
  id: string;
  level: LevelId;
  iupacName: string;
  commonName: string | null;
  showCommonName: boolean;
  formula: string;
  tags: string[];
  isCyclic: boolean;
  atoms: MoleculeAtom[];
  bonds: MoleculeBond[];
  functionalGroups: MoleculeFunctionalGroup[];
  chainTrace: ChainTraceSpec | null;
  iupacBuilder: IupacBuilderSpec | null;
  chiralCenters: ChiralCenterSpec[];
  achiralReason: string | null;
  hint: string;
}

export type IsomerRelation = 'identical' | 'constitutional' | 'ez' | 'enantiomer';

export interface IsomerPair {
  id: string;
  level: LevelId;
  molA: string;
  molB: string;
  relation: IsomerRelation;
  explanation: string;
}

export type ErrorCardCategory =
  | 'kette'
  | 'nummerierung'
  | 'bindigkeit'
  | 'syntax'
  | 'gruppe'
  | 'stereo'
  | null;

export interface ErrorCard {
  id: string;
  level: LevelId;
  molId: string;
  claim: string;
  isCorrect: boolean;
  errorCategory: ErrorCardCategory;
  explanation: string;
}

export interface MoleculesDatabase {
  meta: {
    version: string;
    app: string;
    levels: Record<string, string>;
    functionalGroupCatalog: FunctionalGroupCatalogItem[];
  };
  molecules: Molecule[];
  partnerMolecules: Molecule[];
  isomerPairs: IsomerPair[];
  errorCards: ErrorCard[];
}

export type OrganicPracticeMode = 'groups' | 'chain' | 'iupac' | 'expert' | 'mixed';

export type GameMode = 'free' | 'sprint' | 'survival';

export type OrganicFocusFilter = 'all' | 'rings' | 'biochem' | 'isomerism' | 'chiral';

export type NavTab = 'practice' | 'duel' | 'weakness' | 'ranks';

export type OrganicErrorCategory =
  | 'chain'
  | 'numbering'
  | 'groups'
  | 'iupac'
  | 'isomerism'
  | 'stereo';

export type OrganicTaskKind =
  | 'groups_tap'
  | 'groups_identify'
  | 'chain_trace'
  | 'iupac_build'
  | 'error_swipe'
  | 'isomer_compare'
  | 'chiral_scan'
  | 'cip_rs';

export interface IndexedChip {
  uid: string;
  text: string;
}

export interface OrganicTask {
  id: string;
  kind: OrganicTaskKind;
  level: LevelId;
  molecule: Molecule;
  targetGroup?: MoleculeFunctionalGroup;
  groupOptions?: FunctionalGroupCatalogItem[];
  shuffledChips?: IndexedChip[];
  errorCard?: ErrorCard;
  isomerPair?: IsomerPair;
  partnerMolecule?: Molecule;
  chiralCenter?: ChiralCenterSpec;
  shuffledSubstituents?: CipSubstituent[];
}

export interface WeaknessRecord {
  moleculeId: string;
  mistakes: number;
  hintsUsed: number;
  streak: number;
  lastSeen: number;
}

export interface HighscoreEntry {
  id: string;
  date: number;
  level: LevelId;
  practiceMode: OrganicPracticeMode;
  gameMode: GameMode | 'duel';
  score: number;
  accuracy: number;
  solved: number;
  seed?: string;
}

export interface DuelLeaderboardEntry {
  id: string;
  name: string;
  seed: string;
  level: LevelId;
  score: number;
  accuracy: number;
  timeSec: number;
  date: number;
}

export interface PersistedOrganicState {
  darkMode: boolean;
  xp: number;
  totalSolved: number;
  totalCorrect: number;
  bestCombo: number;
  weaknesses: Record<string, WeaknessRecord>;
  categoryErrors: Record<OrganicErrorCategory, number>;
  highscores: HighscoreEntry[];
  duelLeaderboard: DuelLeaderboardEntry[];
}

export interface TeacherPreset {
  level: LevelId;
  practiceMode: OrganicPracticeMode;
  focus: OrganicFocusFilter;
}

import {
  CARD_POOL,
  COLOR_META,
  FACTION_COLORS,
  countColorPips,
  getCardById,
  resolveCardFromPool,
  type CardDefinition,
  type FactionColor,
} from './cards';

export type DeckBoard = 'mainboard' | 'sideboard';

export interface DeckEntry {
  readonly cardId: string;
  readonly qty: number;
}

export interface DeckRecord {
  readonly id: string;
  readonly name: string;
  readonly format: string;
  readonly archetype: string;
  readonly notes: string;
  readonly mainboard: readonly DeckEntry[];
  readonly sideboard: readonly DeckEntry[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CockatriceWorkspaceState {
  readonly version: 1;
  readonly activeDeckId: string;
  readonly decks: readonly DeckRecord[];
}

export interface ManaCurveBucket {
  readonly label: string;
  readonly cmc: number;
  readonly creatures: number;
  readonly spells: number;
  readonly total: number;
}

export interface DeckStatsSummary {
  readonly mainboardCount: number;
  readonly sideboardCount: number;
  readonly landCount: number;
  readonly nonLandCount: number;
  readonly creatureCount: number;
  readonly instantSorceryCount: number;
  readonly otherSpellCount: number;
  readonly averageCmc: number;
  readonly curve: readonly ManaCurveBucket[];
}

export interface ColorPipSegment {
  readonly color: FactionColor;
  readonly name: string;
  readonly hex: string;
  readonly pips: number;
  readonly pipShare: number;
  readonly landSources: number;
  readonly sourceShare: number;
}

export interface ColorPipBreakdown {
  readonly totalPips: number;
  readonly totalSources: number;
  readonly pipsByColor: Readonly<Record<FactionColor, number>>;
  readonly sourcesByColor: Readonly<Record<FactionColor, number>>;
  readonly segments: readonly ColorPipSegment[];
}

export interface HypergeometricTurnRow {
  readonly turn: number;
  readonly cardsSeen: number;
  readonly atLeast1: number;
  readonly atLeast2: number;
  readonly atLeast3: number;
  readonly atLeast4: number;
  readonly expected: number;
}

export type HypergeometricCategory =
  | 'lands'
  | 'early_plays'
  | 'creatures'
  | 'interaction'
  | `card:${string}`;

export function getMaxAllowedCopies(card: CardDefinition): number {
  return card.isBasicLand ? 40 : 4;
}

export function countBoardCards(entries: readonly DeckEntry[]): number {
  return entries.reduce((sum, entry) => sum + Math.max(0, entry.qty), 0);
}

export function getCardQuantityInBoard(
  entries: readonly DeckEntry[],
  cardId: string,
): number {
  return entries.find((e) => e.cardId === cardId)?.qty ?? 0;
}

export function getCombinedCardQuantity(deck: DeckRecord, cardId: string): number {
  return (
    getCardQuantityInBoard(deck.mainboard, cardId) +
    getCardQuantityInBoard(deck.sideboard, cardId)
  );
}

export function normalizeDeckEntries(entries: readonly DeckEntry[]): readonly DeckEntry[] {
  const map = new Map<string, number>();
  for (const entry of entries) {
    const card = getCardById(entry.cardId);
    if (!card) continue;
    const qty = Math.floor(entry.qty);
    if (!Number.isFinite(qty) || qty <= 0) continue;
    const next = Math.min(getMaxAllowedCopies(card), (map.get(card.id) ?? 0) + qty);
    map.set(card.id, next);
  }
  return Array.from(map.entries())
    .map(([cardId, qty]) => ({ cardId, qty }))
    .sort((a, b) => {
      const ca = getCardById(a.cardId);
      const cb = getCardById(b.cardId);
      if (!ca || !cb) return a.cardId.localeCompare(b.cardId);
      const landDiff = Number(ca.type === 'Land') - Number(cb.type === 'Land');
      if (landDiff !== 0) return landDiff;
      if (ca.cmc !== cb.cmc) return ca.cmc - cb.cmc;
      return ca.name.localeCompare(cb.name);
    });
}

export function setCardQuantity(
  deck: DeckRecord,
  board: DeckBoard,
  cardId: string,
  nextQty: number,
  nowIso = new Date().toISOString(),
): DeckRecord {
  const card = getCardById(cardId);
  if (!card) return deck;
  const clamped = Math.max(0, Math.min(getMaxAllowedCopies(card), Math.floor(nextQty)));
  const current = deck[board];
  const filtered = current.filter((entry) => entry.cardId !== cardId);
  const updated =
    clamped > 0
      ? normalizeDeckEntries([...filtered, { cardId, qty: clamped }])
      : normalizeDeckEntries(filtered);

  return {
    ...deck,
    [board]: updated,
    updatedAt: nowIso,
  };
}

export function addCardToDeck(
  deck: DeckRecord,
  board: DeckBoard,
  cardId: string,
  delta = 1,
  nowIso = new Date().toISOString(),
): DeckRecord {
  const existing = getCardQuantityInBoard(deck[board], cardId);
  return setCardQuantity(deck, board, cardId, existing + delta, nowIso);
}

export function removeCardFromDeck(
  deck: DeckRecord,
  board: DeckBoard,
  cardId: string,
  delta = 1,
  nowIso = new Date().toISOString(),
): DeckRecord {
  const existing = getCardQuantityInBoard(deck[board], cardId);
  return setCardQuantity(deck, board, cardId, existing - delta, nowIso);
}

export function moveCardBetweenBoards(
  deck: DeckRecord,
  from: DeckBoard,
  cardId: string,
  qty = 1,
  nowIso = new Date().toISOString(),
): DeckRecord {
  const to: DeckBoard = from === 'mainboard' ? 'sideboard' : 'mainboard';
  const available = getCardQuantityInBoard(deck[from], cardId);
  if (available <= 0) return deck;
  const moveQty = Math.min(available, Math.max(1, Math.floor(qty)));
  const afterRemove = removeCardFromDeck(deck, from, cardId, moveQty, nowIso);
  return addCardToDeck(afterRemove, to, cardId, moveQty, nowIso);
}

export function createDeckId(prefix = 'deck'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function createBlankDeck(options: {
  readonly name?: string;
  readonly archetype?: string;
  readonly format?: string;
  readonly notes?: string;
} = {}): DeckRecord {
  const now = new Date().toISOString();
  return {
    id: createDeckId('deck'),
    name: options.name?.trim() || 'Untitled Brew',
    format: options.format?.trim() || 'Standard 60',
    archetype: options.archetype?.trim() || 'Custom Midrange',
    notes: options.notes?.trim() || '',
    mainboard: [],
    sideboard: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function duplicateDeck(deck: DeckRecord): DeckRecord {
  const now = new Date().toISOString();
  return {
    ...deck,
    id: createDeckId('deck'),
    name: `${deck.name} (Copy)`,
    mainboard: deck.mainboard.map((e) => ({ ...e })),
    sideboard: deck.sideboard.map((e) => ({ ...e })),
    createdAt: now,
    updatedAt: now,
  };
}

export function computeDeckStats(deck: DeckRecord): DeckStatsSummary {
  const buckets = [0, 1, 2, 3, 4, 5, 6].map((cmc) => ({
    label: cmc === 6 ? '6+' : String(cmc),
    cmc,
    creatures: 0,
    spells: 0,
    total: 0,
  }));

  let landCount = 0;
  let nonLandCount = 0;
  let creatureCount = 0;
  let instantSorceryCount = 0;
  let otherSpellCount = 0;
  let totalCmc = 0;

  for (const entry of deck.mainboard) {
    const card = getCardById(entry.cardId);
    if (!card || entry.qty <= 0) continue;

    if (card.type === 'Land') {
      landCount += entry.qty;
      continue;
    }

    nonLandCount += entry.qty;
    totalCmc += card.cmc * entry.qty;

    const bucketIndex = Math.min(6, Math.max(0, Math.floor(card.cmc)));
    const bucket = buckets[bucketIndex]!;
    if (card.type === 'Creature') {
      creatureCount += entry.qty;
      bucket.creatures += entry.qty;
    } else {
      bucket.spells += entry.qty;
      if (card.type === 'Instant' || card.type === 'Sorcery') {
        instantSorceryCount += entry.qty;
      } else {
        otherSpellCount += entry.qty;
      }
    }
    bucket.total += entry.qty;
  }

  return {
    mainboardCount: countBoardCards(deck.mainboard),
    sideboardCount: countBoardCards(deck.sideboard),
    landCount,
    nonLandCount,
    creatureCount,
    instantSorceryCount,
    otherSpellCount,
    averageCmc: nonLandCount > 0 ? Number((totalCmc / nonLandCount).toFixed(2)) : 0,
    curve: buckets,
  };
}

export function computeColorPipBreakdown(deck: DeckRecord): ColorPipBreakdown {
  const pipsByColor: Record<FactionColor, number> = { W: 0, U: 0, B: 0, R: 0, G: 0 };
  const sourcesByColor: Record<FactionColor, number> = { W: 0, U: 0, B: 0, R: 0, G: 0 };

  for (const entry of deck.mainboard) {
    const card = getCardById(entry.cardId);
    if (!card || entry.qty <= 0) continue;

    if (card.type === 'Land') {
      for (const color of card.produces ?? []) {
        sourcesByColor[color] += entry.qty;
      }
    } else {
      const pips = countColorPips(card.manaCost);
      for (const color of FACTION_COLORS) {
        pipsByColor[color] += pips[color] * entry.qty;
      }
    }
  }

  const totalPips = FACTION_COLORS.reduce((acc, c) => acc + pipsByColor[c], 0);
  const totalSources = FACTION_COLORS.reduce((acc, c) => acc + sourcesByColor[c], 0);

  const segments: ColorPipSegment[] = FACTION_COLORS.map((color) => ({
    color,
    name: COLOR_META[color].name,
    hex: COLOR_META[color].hex,
    pips: pipsByColor[color],
    pipShare: totalPips > 0 ? pipsByColor[color] / totalPips : 0,
    landSources: sourcesByColor[color],
    sourceShare: totalSources > 0 ? sourcesByColor[color] / totalSources : 0,
  }));

  return {
    totalPips,
    totalSources,
    pipsByColor,
    sourcesByColor,
    segments,
  };
}

/**
 * Exact binomial coefficient C(n, k) using BigInt arithmetic so 60-card and
 * 100-card decks compute with zero floating-point overflow.
 */
export function chooseBigInt(n: number, k: number): bigint {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) {
    return 0n;
  }
  const r = Math.min(k, n - k);
  if (r === 0) return 1n;
  let result = 1n;
  for (let i = 1; i <= r; i += 1) {
    result = (result * BigInt(n - r + i)) / BigInt(i);
  }
  return result;
}

/**
 * Exact Hypergeometric Probability Mass Function P(X = k):
 * drawing exactly `k` successes in `sampleSize` draws without replacement
 * from a population of size `populationSize` containing `successStates` successes.
 */
export function hypergeometricPMF(
  populationSize: number,
  successStates: number,
  sampleSize: number,
  successes: number,
): number {
  const N = Math.floor(populationSize);
  const K = Math.floor(successStates);
  const n = Math.floor(sampleSize);
  const k = Math.floor(successes);

  if (N <= 0 || K < 0 || n < 0 || k < 0) return 0;
  if (n > N || K > N) return 0;
  if (k > K || k > n || n - k > N - K) return 0;
  if (n === 0) return k === 0 ? 1 : 0;

  const numerator = chooseBigInt(K, k) * chooseBigInt(N - K, n - k);
  const denominator = chooseBigInt(N, n);
  if (denominator === 0n) return 0;

  // Scale to 1e12 before Number conversion to keep 12 digits of exact precision
  const SCALE = 1_000_000_000_000n;
  const scaled = (numerator * SCALE) / denominator;
  return Number(scaled) / 1_000_000_000_000;
}

/**
 * Exact cumulative probability P(X >= minSuccesses) of seeing at least
 * `minSuccesses` copies in `sampleSize` cards drawn from a `populationSize`-card deck.
 */
export function hypergeometricAtLeast(
  populationSize: number,
  successStates: number,
  sampleSize: number,
  minSuccesses: number,
): number {
  const N = Math.floor(populationSize);
  const K = Math.max(0, Math.min(N, Math.floor(successStates)));
  const n = Math.max(0, Math.min(N, Math.floor(sampleSize)));
  const minK = Math.floor(minSuccesses);

  if (N <= 0) return 0;
  if (minK <= 0) return 1;
  if (minK > K || minK > n) return 0;

  const maxK = Math.min(K, n);
  let sum = 0;
  for (let k = minK; k <= maxK; k += 1) {
    sum += hypergeometricPMF(N, K, n, k);
  }
  return Math.max(0, Math.min(1, sum));
}

export function countSuccessesForCategory(
  deck: DeckRecord,
  category: HypergeometricCategory,
): { readonly label: string; readonly count: number } {
  if (category.startsWith('card:')) {
    const cardId = category.slice('card:'.length);
    const card = getCardById(cardId);
    const count = getCardQuantityInBoard(deck.mainboard, cardId);
    return { label: card?.name ?? cardId, count };
  }

  let count = 0;
  for (const entry of deck.mainboard) {
    const card = getCardById(entry.cardId);
    if (!card || entry.qty <= 0) continue;

    if (category === 'lands' && card.type === 'Land') {
      count += entry.qty;
    } else if (category === 'early_plays' && card.type !== 'Land' && card.cmc <= 2) {
      count += entry.qty;
    } else if (category === 'creatures' && card.type === 'Creature') {
      count += entry.qty;
    } else if (
      category === 'interaction' &&
      card.keywords.some((kw) =>
        ['Removal', 'Counter', 'Burn', 'Bounce', 'Discard', 'Sweeper', 'Exile'].includes(kw),
      )
    ) {
      count += entry.qty;
    }
  }

  const labelMap: Record<Exclude<HypergeometricCategory, `card:${string}`>, string> = {
    lands: 'Lands',
    early_plays: 'Early Plays (CMC ≤ 2)',
    creatures: 'Creatures',
    interaction: 'Interaction & Removal',
  };

  return {
    label: labelMap[category as Exclude<HypergeometricCategory, `card:${string}`>],
    count,
  };
}

/**
 * Computes exact Hypergeometric draw probabilities across Turns 1..maxTurn
 * (opening 7 on Turn 1 on the play, 8 on the draw; +1 draw per subsequent turn).
 */
export function computeHypergeometricTable(options: {
  readonly deckSize: number;
  readonly successCount: number;
  readonly onTheDraw?: boolean;
  readonly maxTurn?: number;
}): readonly HypergeometricTurnRow[] {
  const N = Math.max(0, Math.floor(options.deckSize));
  const K = Math.max(0, Math.min(N, Math.floor(options.successCount)));
  const maxTurn = Math.max(1, Math.min(12, Math.floor(options.maxTurn ?? 6)));
  const drawBonus = options.onTheDraw ? 1 : 0;

  const rows: HypergeometricTurnRow[] = [];
  for (let turn = 1; turn <= maxTurn; turn += 1) {
    const cardsSeen = Math.min(N, 7 + (turn - 1) + drawBonus);
    const expected = N > 0 ? (cardsSeen * K) / N : 0;
    rows.push({
      turn,
      cardsSeen,
      atLeast1: hypergeometricAtLeast(N, K, cardsSeen, 1),
      atLeast2: hypergeometricAtLeast(N, K, cardsSeen, 2),
      atLeast3: hypergeometricAtLeast(N, K, cardsSeen, 3),
      atLeast4: hypergeometricAtLeast(N, K, cardsSeen, 4),
      expected: Number(expected.toFixed(2)),
    });
  }
  return rows;
}

export function getDeckColorIdentity(deck: DeckRecord): readonly FactionColor[] {
  const set = new Set<FactionColor>();
  for (const entry of [...deck.mainboard, ...deck.sideboard]) {
    const card = getCardById(entry.cardId);
    if (!card) continue;
    for (const color of card.colors) {
      if (color !== 'C') set.add(color);
    }
  }
  return FACTION_COLORS.filter((c) => set.has(c));
}

export function resolveCardIdList(
  rawEntries: readonly { readonly cardName: string; readonly qty: number }[],
): {
  readonly entries: readonly DeckEntry[];
  readonly droppedCardNames: readonly string[];
} {
  const entries: DeckEntry[] = [];
  const droppedCardNames: string[] = [];

  for (const item of rawEntries) {
    const card = resolveCardFromPool(item.cardName);
    if (!card) {
      if (item.cardName.trim()) {
        droppedCardNames.push(item.cardName.trim());
      }
      continue;
    }
    const qty = Math.max(1, Math.min(getMaxAllowedCopies(card), Math.round(item.qty)));
    entries.push({ cardId: card.id, qty });
  }

  return {
    entries: normalizeDeckEntries(entries),
    droppedCardNames,
  };
}

export { CARD_POOL };

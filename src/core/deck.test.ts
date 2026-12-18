import { describe, expect, it } from 'vitest';
import { CARD_POOL, filterCardPool } from './cards';
import {
  addCardToDeck,
  chooseBigInt,
  computeColorPipBreakdown,
  computeDeckStats,
  computeHypergeometricTable,
  countBoardCards,
  hypergeometricAtLeast,
  hypergeometricPMF,
  moveCardBetweenBoards,
  removeCardFromDeck,
} from './deck';
import { PRESET_DECKS } from './presets';

describe('Cockatrice card pool, mana curve & exact hypergeometric math', () => {
  it('provides 65 curated cards across all 5 factions and lands with instant filtering', () => {
    expect(CARD_POOL.length).toBe(65);
    const tideInstants = filterCardPool(CARD_POOL, {
      colors: ['U'],
      types: ['Instant'],
    });
    expect(tideInstants.length).toBeGreaterThanOrEqual(4);
    expect(tideInstants.every((c) => c.colors.includes('U') && c.type === 'Instant')).toBe(true);

    const flyingCreatures = filterCardPool(CARD_POOL, {
      types: ['Creature'],
      keyword: 'Flying',
    });
    expect(flyingCreatures.length).toBeGreaterThanOrEqual(6);

    const highCmc = filterCardPool(CARD_POOL, { cmcBucket: '6+' });
    expect(highCmc.every((c) => c.cmc >= 6)).toBe(true);
  });

  it('ships 3 balanced 60-card playable preset decks with 15-card sideboards', () => {
    expect(PRESET_DECKS).toHaveLength(3);
    for (const deck of PRESET_DECKS) {
      expect(countBoardCards(deck.mainboard)).toBe(60);
      expect(countBoardCards(deck.sideboard)).toBe(15);
      const stats = computeDeckStats(deck);
      expect(stats.landCount).toBeGreaterThanOrEqual(22);
      expect(stats.landCount).toBeLessThanOrEqual(25);
      expect(stats.averageCmc).toBeGreaterThan(1.5);
      expect(stats.averageCmc).toBeLessThan(4.0);
    }
  });

  it('computes exact binomial coefficients without floating-point overflow', () => {
    expect(chooseBigInt(60, 0)).toBe(1n);
    expect(chooseBigInt(60, 1)).toBe(60n);
    expect(chooseBigInt(60, 7)).toBe(386_206_920n);
    expect(chooseBigInt(24, 3)).toBe(2024n);
    expect(chooseBigInt(100, 10)).toBe(17_310_309_456_440n);
    expect(chooseBigInt(10, 12)).toBe(0n);
  });

  it('matches exact analytical Hypergeometric probabilities for 60-card decks', () => {
    // Exact textbook values for K=24 lands in N=60 card deck, n=7 opening hand:
    // P(X = 0) = C(36, 7) / C(60, 7) = 8,347,680 / 386,206,920 ≈ 0.021614527
    const pZeroLands = hypergeometricPMF(60, 24, 7, 0);
    expect(pZeroLands).toBeCloseTo(8_347_680 / 386_206_920, 9);

    // P(X >= 1 land in 7) = 1 - P(X = 0) ≈ 0.978385473
    expect(hypergeometricAtLeast(60, 24, 7, 1)).toBeCloseTo(1 - pZeroLands, 9);

    // P(X = 3 lands in 7) = C(24,3)*C(36,4) / C(60,7) = (2024 * 58905) / 386206920 ≈ 0.308699
    expect(hypergeometricPMF(60, 24, 7, 3)).toBeCloseTo(
      (2024 * 58_905) / 386_206_920,
      9,
    );

    // 4-of combo piece in 60-card deck, opening 7: P(X >= 1) = 1 - C(56,7)/C(60,7)
    // C(56,7) = 231,917,400 -> 1 - 231917400/386206920 ≈ 0.3994996
    expect(hypergeometricAtLeast(60, 4, 7, 1)).toBeCloseTo(
      1 - 231_917_400 / 386_206_920,
      9,
    );

    // Sum of PMF over all k in 0..7 must equal 1.0
    let total = 0;
    for (let k = 0; k <= 7; k += 1) {
      total += hypergeometricPMF(60, 24, 7, k);
    }
    expect(total).toBeCloseTo(1, 9);
  });

  it('computes monotonically increasing Turn 1-6 hypergeometric table on play and draw', () => {
    const playTable = computeHypergeometricTable({
      deckSize: 60,
      successCount: 24,
      onTheDraw: false,
      maxTurn: 6,
    });
    const drawTable = computeHypergeometricTable({
      deckSize: 60,
      successCount: 24,
      onTheDraw: true,
      maxTurn: 6,
    });

    expect(playTable).toHaveLength(6);
    expect(playTable[0]!.cardsSeen).toBe(7);
    expect(playTable[5]!.cardsSeen).toBe(12);
    expect(drawTable[0]!.cardsSeen).toBe(8);
    expect(drawTable[5]!.cardsSeen).toBe(13);

    for (let i = 1; i < playTable.length; i += 1) {
      expect(playTable[i]!.atLeast3).toBeGreaterThan(playTable[i - 1]!.atLeast3);
      expect(drawTable[i]!.atLeast3).toBeGreaterThan(playTable[i]!.atLeast3);
    }
  });

  it('computes mana curve histogram and color pip breakdown accurately', () => {
    const azorius = PRESET_DECKS[0]!;
    const stats = computeDeckStats(azorius);
    const curveSum = stats.curve.reduce((sum, b) => sum + b.total, 0);
    expect(curveSum).toBe(stats.nonLandCount);
    expect(stats.landCount + stats.nonLandCount).toBe(60);

    const pips = computeColorPipBreakdown(azorius);
    expect(pips.pipsByColor.W).toBeGreaterThan(0);
    expect(pips.pipsByColor.U).toBeGreaterThan(0);
    expect(pips.pipsByColor.R).toBe(0);
    expect(pips.sourcesByColor.W).toBe(14); // 4 Citadel Spire + 10 Sunlit Plains
    expect(pips.sourcesByColor.U).toBe(14); // 4 Citadel Spire + 10 Azure Isle
  });

  it('enforces 4-copy cap on non-basic cards and moves cards cleanly between boards', () => {
    const base = PRESET_DECKS[0]!;
    let edited = addCardToDeck(base, 'mainboard', 'sun-aegis-sentinel', 10);
    expect(
      edited.mainboard.find((e) => e.cardId === 'sun-aegis-sentinel')?.qty,
    ).toBe(4);

    edited = moveCardBetweenBoards(edited, 'mainboard', 'sun-aegis-sentinel', 1);
    expect(
      edited.mainboard.find((e) => e.cardId === 'sun-aegis-sentinel')?.qty,
    ).toBe(3);
    expect(
      edited.sideboard.find((e) => e.cardId === 'sun-aegis-sentinel')?.qty,
    ).toBe(1);

    edited = removeCardFromDeck(edited, 'sideboard', 'sun-aegis-sentinel', 1);
    expect(
      edited.sideboard.find((e) => e.cardId === 'sun-aegis-sentinel'),
    ).toBeUndefined();
  });
});

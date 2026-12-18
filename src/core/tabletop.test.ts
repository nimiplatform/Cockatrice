import { describe, expect, it } from 'vitest';
import { PRESET_DECKS } from './presets';
import {
  adjustCardCounter,
  adjustLife,
  createTabletopGame,
  drawCard,
  fisherYatesShuffle,
  millTopCard,
  moveCardToZone,
  mulliganHand,
  playCardToBattlefield,
  toggleTapCard,
  tuckCardToBottom,
  untapAllAndNextTurn,
} from './tabletop';

function createSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x1_0000_0000;
  };
}

describe('Cockatrice interactive tabletop playmat state machine', () => {
  it('performs an unbiased bijection Fisher-Yates shuffle without losing cards', () => {
    const input = Array.from({ length: 60 }, (_, idx) => idx);
    const shuffled = fisherYatesShuffle(input, createSeededRng(42));
    expect(shuffled).toHaveLength(60);
    expect(new Set(shuffled).size).toBe(60);
    expect(shuffled).not.toEqual(input);
  });

  it('initializes a 60-card deck with 7 cards in hand, 53 in library, 20 life, Turn 1', () => {
    const game = createTabletopGame(PRESET_DECKS[0]!, createSeededRng(7));
    expect(game.hand).toHaveLength(7);
    expect(game.library).toHaveLength(53);
    expect(game.battlefield).toHaveLength(0);
    expect(game.graveyard).toHaveLength(0);
    expect(game.exile).toHaveLength(0);
    expect(game.life).toBe(20);
    expect(game.turn).toBe(1);
    expect(game.log).toHaveLength(1);
  });

  it('handles draw, play to battlefield, tap/untap, counters, graveyard/exile, reanimate, life, and next turn', () => {
    let state = createTabletopGame(PRESET_DECKS[2]!, createSeededRng(99));

    // Draw 1
    state = drawCard(state, 1);
    expect(state.hand).toHaveLength(8);
    expect(state.library).toHaveLength(52);

    // Play first card from hand to battlefield
    const firstCardId = state.hand[0]!.instanceId;
    state = playCardToBattlefield(state, firstCardId, 'hand');
    expect(state.hand).toHaveLength(7);
    expect(state.battlefield).toHaveLength(1);
    expect(state.battlefield[0]!.tapped).toBe(false);

    // Tap (rotate 90°) and add +1/+1 counter
    state = toggleTapCard(state, firstCardId);
    expect(state.battlefield[0]!.tapped).toBe(true);
    state = adjustCardCounter(state, firstCardId, 2);
    expect(state.battlefield[0]!.counters).toBe(2);

    // Untap & Next Turn untaps all permanents, increments turn to 2, draws 1
    state = untapAllAndNextTurn(state);
    expect(state.turn).toBe(2);
    expect(state.battlefield[0]!.tapped).toBe(false);
    expect(state.hand).toHaveLength(8);
    expect(state.library).toHaveLength(51);

    // Send to graveyard then reanimate back onto battlefield
    state = moveCardToZone(state, firstCardId, 'battlefield', 'graveyard');
    expect(state.battlefield).toHaveLength(0);
    expect(state.graveyard).toHaveLength(1);
    expect(state.graveyard[0]!.counters).toBe(0);

    state = playCardToBattlefield(state, firstCardId, 'graveyard');
    expect(state.graveyard).toHaveLength(0);
    expect(state.battlefield).toHaveLength(1);

    // Exile permanent
    state = moveCardToZone(state, firstCardId, 'battlefield', 'exile');
    expect(state.battlefield).toHaveLength(0);
    expect(state.exile).toHaveLength(1);

    // Mill top card & adjust life total
    state = millTopCard(state, 2);
    expect(state.graveyard).toHaveLength(2);
    expect(state.library).toHaveLength(49);

    state = adjustLife(state, -3);
    expect(state.life).toBe(17);
  });

  it('supports London Mulligan and tucking a card to the bottom of the library', () => {
    let state = createTabletopGame(PRESET_DECKS[1]!, createSeededRng(12));
    state = playCardToBattlefield(state, state.hand[0]!.instanceId, 'hand');
    state = adjustLife(state, -4);

    state = mulliganHand(state, createSeededRng(34));
    expect(state.mulliganCount).toBe(1);
    expect(state.turn).toBe(1);
    expect(state.life).toBe(20);
    expect(state.battlefield).toHaveLength(0);
    expect(state.hand).toHaveLength(7);
    expect(state.library).toHaveLength(53);

    const tuckedId = state.hand[0]!.instanceId;
    state = tuckCardToBottom(state, tuckedId);
    expect(state.hand).toHaveLength(6);
    expect(state.library).toHaveLength(54);
    expect(state.library[state.library.length - 1]!.instanceId).toBe(tuckedId);
  });
});

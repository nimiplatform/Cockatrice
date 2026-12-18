import { describe, expect, it, vi } from 'vitest';
import type { NimiAppScope, NimiRequireRuntimeResult } from '@nimiplatform/app-shell';
import { NIMI_CONNECTION_REQUIRED_REASON_CODE } from '@nimiplatform/app-shell';
import { countBoardCards } from '@/core/deck';
import {
  DECK_STRATEGIST_MAX_TOKENS,
  DECK_STRATEGIST_SLOT_ID,
  generateDeckWithAi,
  parseAndGroundAiDeckPlan,
  SAMPLE_STRATEGIST_PROMPT,
} from './strategist';

const VALID_AI_DECK_JSON = JSON.stringify({
  deckName: 'Dimir Velvet Midrange',
  archetype: 'Tide / Shadow Midrange',
  strategyNotes: [
    'Keep 2-3 land hands with Chrono Sift or Dusk Whisperer.',
    'Side in Counterflux Ward against control mirrors.',
    'Side in Soul-Vault Lantern versus Shadow Reanimator.',
  ],
  mainboard: [
    { cardName: 'Sunken Catacomb', qty: 4 },
    { cardName: 'Azure Isle', qty: 10 },
    { cardName: 'Obsidian Fen', qty: 10 },
    { cardName: 'Dusk Whisperer', qty: 4 },
    { cardName: 'Wavecaster Adept', qty: 4 },
    { cardName: 'Tideveil Assassin', qty: 4 },
    { cardName: 'Crypt Broker', qty: 4 },
    { cardName: 'Abyssal Thoughtreaver', qty: 3 },
    { cardName: 'Tempest Drake', qty: 3 },
    { cardName: 'Soul Siphon', qty: 4 },
    { cardName: 'Aether Snare', qty: 4 },
    { cardName: 'Chrono Sift', qty: 4 },
    { cardName: 'Mind Fracture', qty: 2 },
  ],
  sideboard: [
    { cardName: 'Counterflux Ward', qty: 4 },
    { cardName: 'Soul-Vault Lantern', qty: 3 },
    { cardName: 'Tidal Recall', qty: 4 },
    { cardName: 'Veil of Torment', qty: 4 },
  ],
});

describe('AI Deck Strategist parser, grounding & runtime flow', () => {
  it('parses fenced JSON and grounds strictly against the local card pool', () => {
    const raw = `Here is your deck:\n\`\`\`json\n${VALID_AI_DECK_JSON}\n\`\`\``;
    const parsed = parseAndGroundAiDeckPlan(raw);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(parsed.grounded.deck.name).toBe('Dimir Velvet Midrange');
    expect(parsed.grounded.deck.archetype).toBe('Tide / Shadow Midrange');
    expect(countBoardCards(parsed.grounded.deck.mainboard)).toBe(60);
    expect(countBoardCards(parsed.grounded.deck.sideboard)).toBe(15);
    expect(parsed.grounded.plan.strategyNotes).toHaveLength(3);
    expect(parsed.grounded.droppedCardNames).toEqual([]);
  });

  it('filters hallucinated cards not in the pool and enforces playset caps', () => {
    const payload = JSON.stringify({
      deckName: 'Hallucination Guard Test',
      archetype: 'Shadow Control',
      strategyNotes: ['Trim extra copies.'],
      mainboard: [
        { cardName: 'Dusk Whisperer', qty: 9 },
        { cardName: 'Obsidian Fen', qty: 12 },
        { cardName: 'Black Lotus Fake Card', qty: 4 },
      ],
      sideboard: [{ cardName: 'Ancestral Fake Recall', qty: 2 }],
    });

    const parsed = parseAndGroundAiDeckPlan(payload);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    expect(
      parsed.grounded.deck.mainboard.find((e) => e.cardId === 'shadow-dusk-whisperer')
        ?.qty,
    ).toBe(4);
    expect(
      parsed.grounded.deck.mainboard.find((e) => e.cardId === 'land-obsidian-fen')
        ?.qty,
    ).toBe(12);
    expect(parsed.grounded.droppedCardNames).toEqual([
      'Black Lotus Fake Card',
      'Ancestral Fake Recall',
    ]);
  });

  it('rejects ungrounded or malformed AI responses cleanly', () => {
    expect(parseAndGroundAiDeckPlan('not json at all').ok).toBe(false);
    expect(
      parseAndGroundAiDeckPlan(
        JSON.stringify({
          deckName: 'Empty',
          mainboard: [{ cardName: 'Nonexistent Card', qty: 4 }],
        }),
      ).ok,
    ).toBe(false);
  });

  it('streams via text.generate (maxTokens: 2400) and invokes deck_strategist slot', async () => {
    const streamTurn = vi.fn().mockResolvedValue({
      cancel: vi.fn().mockResolvedValue(undefined),
      async *[Symbol.asyncIterator]() {
        yield { type: 'delta', text: '```json\n' };
        yield { type: 'delta', text: VALID_AI_DECK_JSON };
        yield { type: 'delta', text: '\n```' };
        yield { type: 'completed' };
      },
    });

    const controller = new AbortController();
    const fakeScope = {
      signal: controller.signal,
      client: {
        ai: {
          text: { streamTurn },
        },
      },
    } as unknown as NimiAppScope;

    const requireRuntimeFn = vi.fn().mockResolvedValue({
      ok: true,
      scope: fakeScope,
    } satisfies NimiRequireRuntimeResult);

    const deltas: string[] = [];
    const outcome = await generateDeckWithAi({
      prompt: SAMPLE_STRATEGIST_PROMPT,
      activeDeckName: 'Azorius Tempo Control',
      existingDeckNames: ['Azorius Tempo Control'],
      requireRuntimeFn,
      onDelta: (delta) => deltas.push(delta),
    });

    expect(requireRuntimeFn).toHaveBeenCalledWith(
      expect.objectContaining({
        feature: 'AI Deck Strategist',
        slotId: DECK_STRATEGIST_SLOT_ID,
      }),
    );
    expect(streamTurn).toHaveBeenCalledWith(
      expect.objectContaining({
        selection: { slotId: DECK_STRATEGIST_SLOT_ID },
        maxTokens: DECK_STRATEGIST_MAX_TOKENS,
      }),
    );
    expect(deltas.length).toBe(3);
    expect(outcome.status).toBe('completed');
    if (outcome.status === 'completed') {
      expect(countBoardCards(outcome.grounded.deck.mainboard)).toBe(60);
    }
  });

  it('returns connection-required cleanly when Runtime is not connected', async () => {
    const requireRuntimeFn = vi.fn().mockResolvedValue({
      ok: false,
      reason: 'disconnected',
      reasonCode: NIMI_CONNECTION_REQUIRED_REASON_CODE,
      prompted: true,
    } as unknown as NimiRequireRuntimeResult);

    const outcome = await generateDeckWithAi({
      prompt: SAMPLE_STRATEGIST_PROMPT,
      activeDeckName: 'Azorius Tempo Control',
      existingDeckNames: [],
      requireRuntimeFn,
    });

    expect(outcome.status).toBe('connection-required');
  });
});

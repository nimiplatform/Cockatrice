import type {
  NimiLocalAppTextMessage,
  NimiLocalAppTextTurnEvent,
  NimiLocalAppTextTurnInput,
} from '@nimiplatform/sdk/app';
import { CARD_POOL } from '@/core/cards';
import {
  createDeckId,
  resolveCardIdList,
  type DeckRecord,
} from '@/core/deck';
import {
  isNimiConnectionRequiredResult,
  registerActiveNimiOperation,
  requireNimiRuntime,
  type NimiRequireRuntimeBlockedResult,
  type RequireRuntimeFn,
} from './runtime';

export const DECK_STRATEGIST_SLOT_ID = 'deck_strategist';
export const DECK_STRATEGIST_MAX_TOKENS = 2400;

export const SAMPLE_STRATEGIST_PROMPT =
  'Build a tight 60-card Tide/Shadow Midrange deck from the card pool with balanced 2-3 mana curve, 24 lands, and 3 mulligan/sideboard tips';

export interface AiDeckCardSpec {
  readonly cardName: string;
  readonly qty: number;
}

export interface AiDeckPlan {
  readonly deckName: string;
  readonly archetype: string;
  readonly strategyNotes: readonly string[];
  readonly mainboard: readonly AiDeckCardSpec[];
  readonly sideboard: readonly AiDeckCardSpec[];
}

export interface GroundedAiDeckResult {
  readonly plan: AiDeckPlan;
  readonly deck: DeckRecord;
  readonly droppedCardNames: readonly string[];
}

export type StrategistStreamOutcome =
  | {
      readonly status: 'completed';
      readonly grounded: GroundedAiDeckResult;
      readonly rawText: string;
    }
  | { readonly status: 'cancelled'; readonly partialText: string }
  | {
      readonly status: 'connection-required';
      readonly blocked: NimiRequireRuntimeBlockedResult;
    }
  | { readonly status: 'failed'; readonly message: string; readonly partialText: string };

/**
 * Extracts a JSON object from fenced ```json ... ``` blocks or balanced JSON braces.
 */
export function extractJsonObjectFromText(rawText: string): string | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/giu;
  let match: RegExpExecArray | null;
  while ((match = fenceRegex.exec(trimmed)) !== null) {
    const candidate = match[1]?.trim();
    if (candidate && candidate.startsWith('{')) {
      return candidate;
    }
  }

  const start = trimmed.indexOf('{');
  if (start < 0) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
    } else if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return trimmed.slice(start, i + 1).trim();
      }
    }
  }

  const lastBrace = trimmed.lastIndexOf('}');
  if (lastBrace > start) {
    return trimmed.slice(start, lastBrace + 1).trim();
  }
  return null;
}

function parseLooseJson(jsonText: string): unknown {
  try {
    return JSON.parse(jsonText);
  } catch {
    const noTrailing = jsonText.replace(/,\s*([}\]])/gu, '$1');
    return JSON.parse(noTrailing);
  }
}

function parseCardList(raw: unknown): readonly AiDeckCardSpec[] {
  if (!Array.isArray(raw)) return [];
  const items: AiDeckCardSpec[] = [];

  for (const row of raw) {
    if (typeof row === 'string') {
      const match = /^(\d+)\s*x?\s+(.+)$/iu.exec(row.trim());
      if (match) {
        const qty = Number.parseInt(match[1] ?? '1', 10);
        const cardName = (match[2] ?? '').trim();
        if (cardName && Number.isFinite(qty) && qty > 0) {
          items.push({ cardName, qty });
        }
      }
      continue;
    }
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rec = row as Record<string, unknown>;
    const cardName =
      typeof rec.cardName === 'string' && rec.cardName.trim()
        ? rec.cardName.trim()
        : typeof rec.name === 'string' && rec.name.trim()
          ? rec.name.trim()
          : typeof rec.cardId === 'string' && rec.cardId.trim()
            ? rec.cardId.trim()
            : '';
    const qty = Number(rec.qty ?? rec.count ?? rec.number ?? 0);
    if (cardName && Number.isFinite(qty) && qty > 0) {
      items.push({ cardName, qty: Math.round(qty) });
    }
  }

  return items;
}

function parseStrategyNotes(raw: unknown): readonly string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean)
      .slice(0, 8);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return raw
      .split(/\r?\n/u)
      .map((line) => line.replace(/^[-*•\d.)\s]+/u, '').trim())
      .filter(Boolean)
      .slice(0, 8);
  }
  return [];
}

/**
 * Parses and strictly grounds an AI Deck Strategist JSON response against
 * the local 65-card Cockatrice card pool.
 */
export function parseAndGroundAiDeckPlan(
  rawText: string,
):
  | { readonly ok: true; readonly grounded: GroundedAiDeckResult }
  | { readonly ok: false; readonly error: string } {
  const jsonText = extractJsonObjectFromText(rawText);
  if (!jsonText) {
    return {
      ok: false,
      error:
        'Could not find a structured JSON deck plan in the AI response. Please retry.',
    };
  }

  let parsed: unknown;
  try {
    parsed = parseLooseJson(jsonText);
  } catch {
    return {
      ok: false,
      error:
        'The AI deck response contained malformed JSON. Please retry for a clean decklist.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Unexpected AI deck format: expected a JSON object.',
    };
  }

  const obj = parsed as Record<string, unknown>;
  const deckName =
    typeof obj.deckName === 'string' && obj.deckName.trim()
      ? obj.deckName.trim()
      : typeof obj.name === 'string' && obj.name.trim()
        ? obj.name.trim()
        : '';

  if (!deckName) {
    return {
      ok: false,
      error: 'The AI deck response was missing `deckName`.',
    };
  }

  const archetype =
    typeof obj.archetype === 'string' && obj.archetype.trim()
      ? obj.archetype.trim()
      : 'AI-Crafted Midrange';

  const strategyNotes = parseStrategyNotes(
    obj.strategyNotes ?? obj.tips ?? obj.notes,
  );
  const rawMain = parseCardList(obj.mainboard ?? obj.main ?? obj.cards);
  const rawSide = parseCardList(obj.sideboard ?? obj.side);

  if (rawMain.length === 0) {
    return {
      ok: false,
      error: 'The AI deck response did not contain any `mainboard` cards.',
    };
  }

  const groundedMain = resolveCardIdList(rawMain);
  const groundedSide = resolveCardIdList(rawSide);
  const droppedCardNames = Array.from(
    new Set([...groundedMain.droppedCardNames, ...groundedSide.droppedCardNames]),
  );

  if (groundedMain.entries.length === 0) {
    return {
      ok: false,
      error:
        'None of the cards suggested by the AI matched the local Cockatrice card pool. Please retry.',
    };
  }

  const now = new Date().toISOString();
  const deck: DeckRecord = {
    id: createDeckId('ai'),
    name: deckName,
    format: 'Standard 60',
    archetype,
    notes: strategyNotes.join('\n'),
    mainboard: groundedMain.entries,
    sideboard: groundedSide.entries,
    createdAt: now,
    updatedAt: now,
  };

  return {
    ok: true,
    grounded: {
      plan: {
        deckName,
        archetype,
        strategyNotes,
        mainboard: rawMain,
        sideboard: rawSide,
      },
      deck,
      droppedCardNames,
    },
  };
}

export function buildDeckStrategistMessages(options: {
  readonly prompt: string;
  readonly activeDeckName: string;
  readonly existingDeckNames: readonly string[];
}): readonly NimiLocalAppTextMessage[] {
  const catalogSummary = CARD_POOL.map((card) => {
    const stat =
      card.power !== undefined && card.toughness !== undefined
        ? ` ${card.power}/${card.toughness}`
        : '';
    return `- ${card.name} (${card.manaCost || 'Land'}, CMC ${card.cmc}, ${card.type}${stat}, [${card.colors.join('/')}])`;
  }).join('\n');

  const schemaExample: AiDeckPlan = {
    deckName: 'Tide-Shadow Velvet Midrange',
    archetype: 'Tide / Shadow Midrange',
    strategyNotes: [
      'Keep opening hands with 2-3 lands and at least one turn-1/2 interaction or cantrip (Chrono Sift, Dusk Whisperer, Soul Siphon).',
      'Board in Counterflux Ward and Mind Fracture against control mirrors; trim slow removal.',
      'Bring in Soul-Vault Lantern against graveyard combo archetypes.',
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
  };

  return [
    {
      role: 'system',
      text: [
        'You are Cockatrice AI Deck Strategist & Sideboard Coach, a veteran competitive TCG deckbuilder.',
        'Build a balanced, playable 60-card mainboard + up to 15-card sideboard strictly using card names from the provided local card pool.',
        'Rules:',
        '- ONLY use exact card names from the Card Pool below. Do NOT invent cards.',
        '- Maximum 4 copies of any non-basic card (basic lands Sunlit Plains, Azure Isle, Obsidian Fen, Cinder Crag, Emerald Glade may have any count).',
        '- Target 60 total mainboard cards (typically 22-25 lands) and 10-15 sideboard cards.',
        '- Include 3-5 concise, actionable mulligan and matchup sideboarding tips in `strategyNotes`.',
        '- Output ONLY a single fenced ```json code block matching this exact schema:',
        JSON.stringify(schemaExample),
        '',
        'Available Card Pool:',
        catalogSummary,
      ].join('\n'),
    },
    {
      role: 'user',
      text: [
        `Active deck in editor: ${options.activeDeckName}`,
        `Existing library decks: ${options.existingDeckNames.join(', ') || 'None'}`,
        '',
        `Deckbuilding & matchup brief:\n${options.prompt.trim()}`,
      ].join('\n'),
    },
  ];
}

export async function generateDeckWithAi(options: {
  readonly prompt: string;
  readonly activeDeckName: string;
  readonly existingDeckNames: readonly string[];
  readonly signal?: AbortSignal;
  readonly onDelta?: (delta: string, accumulated: string) => void;
  readonly requireRuntimeFn?: RequireRuntimeFn;
}): Promise<StrategistStreamOutcome> {
  const requireFn = options.requireRuntimeFn ?? requireNimiRuntime;
  const runtime = await requireFn({
    feature: 'AI Deck Strategist',
    slotId: DECK_STRATEGIST_SLOT_ID,
    ...(options.signal ? { signal: options.signal } : {}),
  });

  if (isNimiConnectionRequiredResult(runtime) || !runtime.ok) {
    return { status: 'connection-required', blocked: runtime };
  }

  const { scope } = runtime;
  if (scope.signal.aborted || options.signal?.aborted) {
    return { status: 'cancelled', partialText: '' };
  }

  let cancelled = false;
  let cancelStreamFn: (() => Promise<void>) | null = null;
  const triggerCancel = () => {
    if (cancelled) return;
    cancelled = true;
    void cancelStreamFn?.().catch(() => undefined);
  };

  const unregister = registerActiveNimiOperation(triggerCancel);
  options.signal?.addEventListener('abort', triggerCancel, { once: true });
  scope.signal.addEventListener('abort', triggerCancel, { once: true });

  let accumulated = '';
  try {
    const turnInput: NimiLocalAppTextTurnInput = {
      selection: { slotId: DECK_STRATEGIST_SLOT_ID },
      messages: [
        ...buildDeckStrategistMessages({
          prompt: options.prompt,
          activeDeckName: options.activeDeckName,
          existingDeckNames: options.existingDeckNames,
        }),
      ],
      maxTokens: DECK_STRATEGIST_MAX_TOKENS,
      temperature: 0.3,
    };

    const stream = await scope.client.ai.text.streamTurn(turnInput);
    cancelStreamFn = () => stream.cancel();

    if (cancelled || scope.signal.aborted || options.signal?.aborted) {
      await stream.cancel().catch(() => undefined);
      return { status: 'cancelled', partialText: accumulated };
    }

    for await (const event of stream as AsyncIterable<NimiLocalAppTextTurnEvent>) {
      if (cancelled || scope.signal.aborted || options.signal?.aborted) {
        await stream.cancel().catch(() => undefined);
        return { status: 'cancelled', partialText: accumulated };
      }

      if (event.type === 'delta' && event.text) {
        accumulated += event.text;
        options.onDelta?.(event.text, accumulated);
      } else if (event.type === 'failed') {
        const hint = event.actionHint ? ` (${event.actionHint})` : '';
        return {
          status: 'failed',
          message: `${event.reasonCode || 'AI deck generation failed'}${hint}`,
          partialText: accumulated,
        };
      } else if (event.type === 'completed') {
        break;
      }
    }

    if (cancelled) {
      return { status: 'cancelled', partialText: accumulated };
    }

    const parsed = parseAndGroundAiDeckPlan(accumulated);
    if (!parsed.ok) {
      return {
        status: 'failed',
        message: parsed.error,
        partialText: accumulated,
      };
    }

    return {
      status: 'completed',
      grounded: parsed.grounded,
      rawText: accumulated,
    };
  } catch (error) {
    if (cancelled || scope.signal.aborted || options.signal?.aborted) {
      return { status: 'cancelled', partialText: accumulated };
    }
    return {
      status: 'failed',
      message: error instanceof Error ? error.message : String(error),
      partialText: accumulated,
    };
  } finally {
    unregister();
    options.signal?.removeEventListener('abort', triggerCancel);
    scope.signal?.removeEventListener('abort', triggerCancel);
  }
}

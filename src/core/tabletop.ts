import { getCardById } from './cards';
import type { DeckRecord } from './deck';

export type PlaymatZone = 'library' | 'hand' | 'battlefield' | 'graveyard' | 'exile';

export interface TabletopCardInstance {
  readonly instanceId: string;
  readonly cardId: string;
  readonly tapped: boolean;
  readonly counters: number;
}

export interface TabletopLogEntry {
  readonly id: string;
  readonly turn: number;
  readonly message: string;
}

export interface TabletopState {
  readonly deckId: string;
  readonly deckName: string;
  readonly turn: number;
  readonly life: number;
  readonly mulliganCount: number;
  readonly library: readonly TabletopCardInstance[];
  readonly hand: readonly TabletopCardInstance[];
  readonly battlefield: readonly TabletopCardInstance[];
  readonly graveyard: readonly TabletopCardInstance[];
  readonly exile: readonly TabletopCardInstance[];
  readonly log: readonly TabletopLogEntry[];
}

export type RngFn = () => number;

/**
 * Unbiased in-copy Fisher-Yates shuffle.
 */
export function fisherYatesShuffle<T>(
  items: readonly T[],
  rng: RngFn = Math.random,
): readonly T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

function appendLog(
  log: readonly TabletopLogEntry[],
  turn: number,
  message: string,
): readonly TabletopLogEntry[] {
  const entry: TabletopLogEntry = {
    id: `log-${turn}-${log.length + 1}`,
    turn,
    message,
  };
  return [entry, ...log].slice(0, 80);
}

function cardLabel(cardId: string): string {
  return getCardById(cardId)?.name ?? cardId;
}

export function expandDeckToLibrary(deck: DeckRecord): readonly TabletopCardInstance[] {
  const instances: TabletopCardInstance[] = [];
  let serial = 1;
  for (const entry of deck.mainboard) {
    const card = getCardById(entry.cardId);
    if (!card || entry.qty <= 0) continue;
    for (let i = 0; i < entry.qty; i += 1) {
      instances.push({
        instanceId: `${card.id}#${serial}`,
        cardId: card.id,
        tapped: false,
        counters: 0,
      });
      serial += 1;
    }
  }
  return instances;
}

export function createTabletopGame(
  deck: DeckRecord,
  rng: RngFn = Math.random,
): TabletopState {
  const rawLibrary = expandDeckToLibrary(deck);
  const shuffled = fisherYatesShuffle(rawLibrary, rng);
  const openingCount = Math.min(7, shuffled.length);
  const hand = shuffled.slice(0, openingCount);
  const library = shuffled.slice(openingCount);

  return {
    deckId: deck.id,
    deckName: deck.name,
    turn: 1,
    life: 20,
    mulliganCount: 0,
    library,
    hand,
    battlefield: [],
    graveyard: [],
    exile: [],
    log: appendLog(
      [],
      1,
      `Shuffled ${shuffled.length}-card library and drew opening hand of ${hand.length} cards.`,
    ),
  };
}

export function drawCard(state: TabletopState, count = 1): TabletopState {
  const drawQty = Math.min(Math.max(1, Math.floor(count)), state.library.length);
  if (drawQty === 0) {
    return {
      ...state,
      log: appendLog(state.log, state.turn, 'Attempted to draw from an empty library.'),
    };
  }

  const drawn = state.library.slice(0, drawQty);
  const remaining = state.library.slice(drawQty);
  const names = drawn.map((c) => cardLabel(c.cardId)).join(', ');

  return {
    ...state,
    library: remaining,
    hand: [...state.hand, ...drawn],
    log: appendLog(
      state.log,
      state.turn,
      drawQty === 1 ? `Drew ${names}.` : `Drew ${drawQty} cards (${names}).`,
    ),
  };
}

export function millTopCard(state: TabletopState, count = 1): TabletopState {
  const millQty = Math.min(Math.max(1, Math.floor(count)), state.library.length);
  if (millQty === 0) return state;

  const milled = state.library
    .slice(0, millQty)
    .map((c) => ({ ...c, tapped: false, counters: 0 }));
  const remaining = state.library.slice(millQty);
  const names = milled.map((c) => cardLabel(c.cardId)).join(', ');

  return {
    ...state,
    library: remaining,
    graveyard: [...milled, ...state.graveyard],
    log: appendLog(state.log, state.turn, `Milled ${names} to graveyard.`),
  };
}

/**
 * London Mulligan: returns all cards to library, Fisher-Yates shuffles, draws 7,
 * and increments `mulliganCount` (player can then tuck cards to bottom of library).
 */
export function mulliganHand(
  state: TabletopState,
  rng: RngFn = Math.random,
): TabletopState {
  const allCards = [
    ...state.library,
    ...state.hand,
    ...state.battlefield,
    ...state.graveyard,
    ...state.exile,
  ].map((card) => ({ ...card, tapped: false, counters: 0 }));

  const shuffled = fisherYatesShuffle(allCards, rng);
  const openingCount = Math.min(7, shuffled.length);
  const hand = shuffled.slice(0, openingCount);
  const library = shuffled.slice(openingCount);
  const nextMulligan = state.mulliganCount + 1;

  return {
    ...state,
    turn: 1,
    life: 20,
    mulliganCount: nextMulligan,
    library,
    hand,
    battlefield: [],
    graveyard: [],
    exile: [],
    log: appendLog(
      state.log,
      1,
      `Mulligan #${nextMulligan}: reshuffled ${shuffled.length} cards and drew 7 (tuck ${nextMulligan} to bottom if following London Mulligan).`,
    ),
  };
}

export function shuffleLibrary(
  state: TabletopState,
  rng: RngFn = Math.random,
): TabletopState {
  return {
    ...state,
    library: fisherYatesShuffle(state.library, rng),
    log: appendLog(
      state.log,
      state.turn,
      `Shuffled library (${state.library.length} cards).`,
    ),
  };
}

export function playCardToBattlefield(
  state: TabletopState,
  instanceId: string,
  fromZone: 'hand' | 'graveyard' | 'exile' = 'hand',
): TabletopState {
  const source = state[fromZone];
  const card = source.find((item) => item.instanceId === instanceId);
  if (!card) return state;

  const nextSource = source.filter((item) => item.instanceId !== instanceId);
  const placed: TabletopCardInstance = { ...card, tapped: false, counters: 0 };
  const verb = fromZone === 'graveyard' ? 'Reanimated' : 'Played';

  return {
    ...state,
    [fromZone]: nextSource,
    battlefield: [...state.battlefield, placed],
    log: appendLog(
      state.log,
      state.turn,
      `${verb} ${cardLabel(card.cardId)} onto the battlefield.`,
    ),
  };
}

export function toggleTapCard(
  state: TabletopState,
  instanceId: string,
): TabletopState {
  const target = state.battlefield.find((c) => c.instanceId === instanceId);
  if (!target) return state;
  const nextTapped = !target.tapped;

  return {
    ...state,
    battlefield: state.battlefield.map((c) =>
      c.instanceId === instanceId ? { ...c, tapped: nextTapped } : c,
    ),
    log: appendLog(
      state.log,
      state.turn,
      `${nextTapped ? 'Tapped' : 'Untapped'} ${cardLabel(target.cardId)}.`,
    ),
  };
}

export function adjustCardCounter(
  state: TabletopState,
  instanceId: string,
  delta: number,
): TabletopState {
  const target = state.battlefield.find((c) => c.instanceId === instanceId);
  if (!target) return state;
  const nextCounters = Math.max(0, target.counters + delta);

  return {
    ...state,
    battlefield: state.battlefield.map((c) =>
      c.instanceId === instanceId ? { ...c, counters: nextCounters } : c,
    ),
  };
}

export function moveCardToZone(
  state: TabletopState,
  instanceId: string,
  fromZone: Exclude<PlaymatZone, 'library'>,
  toZone: 'hand' | 'battlefield' | 'graveyard' | 'exile' | 'library_top' | 'library_bottom',
): TabletopState {
  const source = state[fromZone];
  const target = source.find((c) => c.instanceId === instanceId);
  if (!target) return state;

  const cleaned: TabletopCardInstance = { ...target, tapped: false, counters: 0 };
  const nextSource = source.filter((c) => c.instanceId !== instanceId);

  const nextState: TabletopState = {
    ...state,
    [fromZone]: nextSource,
  };

  if (toZone === 'library_top') {
    return {
      ...nextState,
      library: [cleaned, ...nextState.library],
      log: appendLog(
        state.log,
        state.turn,
        `Placed ${cardLabel(target.cardId)} on top of library.`,
      ),
    };
  }
  if (toZone === 'library_bottom') {
    return {
      ...nextState,
      library: [...nextState.library, cleaned],
      log: appendLog(
        state.log,
        state.turn,
        `Tucked ${cardLabel(target.cardId)} to bottom of library.`,
      ),
    };
  }
  if (toZone === 'graveyard') {
    return {
      ...nextState,
      graveyard: [cleaned, ...nextState.graveyard],
      log: appendLog(
        state.log,
        state.turn,
        `Sent ${cardLabel(target.cardId)} to graveyard.`,
      ),
    };
  }
  if (toZone === 'exile') {
    return {
      ...nextState,
      exile: [cleaned, ...nextState.exile],
      log: appendLog(state.log, state.turn, `Exiled ${cardLabel(target.cardId)}.`),
    };
  }
  if (toZone === 'hand') {
    return {
      ...nextState,
      hand: [...nextState.hand, cleaned],
      log: appendLog(
        state.log,
        state.turn,
        `Returned ${cardLabel(target.cardId)} to hand.`,
      ),
    };
  }

  return {
    ...nextState,
    battlefield: [...nextState.battlefield, cleaned],
    log: appendLog(
      state.log,
      state.turn,
      `Moved ${cardLabel(target.cardId)} to battlefield.`,
    ),
  };
}

export function tuckCardToBottom(
  state: TabletopState,
  instanceId: string,
): TabletopState {
  return moveCardToZone(state, instanceId, 'hand', 'library_bottom');
}

export function adjustLife(state: TabletopState, delta: number): TabletopState {
  const nextLife = state.life + delta;
  const sign = delta > 0 ? `+${delta}` : String(delta);
  return {
    ...state,
    life: nextLife,
    log: appendLog(state.log, state.turn, `Life total ${sign} → ${nextLife}.`),
  };
}

export function untapAllAndNextTurn(state: TabletopState): TabletopState {
  const nextTurn = state.turn + 1;
  const untapped = state.battlefield.map((c) => (c.tapped ? { ...c, tapped: false } : c));
  const drawn = state.library[0];
  const nextLibrary = drawn ? state.library.slice(1) : state.library;
  const nextHand = drawn ? [...state.hand, drawn] : state.hand;

  return {
    ...state,
    turn: nextTurn,
    battlefield: untapped,
    library: nextLibrary,
    hand: nextHand,
    log: appendLog(
      state.log,
      nextTurn,
      drawn
        ? `Turn ${nextTurn}: Untapped all permanents and drew ${cardLabel(drawn.cardId)}.`
        : `Turn ${nextTurn}: Untapped all permanents (library empty).`,
    ),
  };
}

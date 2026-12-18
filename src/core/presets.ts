import {
  normalizeDeckEntries,
  type CockatriceWorkspaceState,
  type DeckRecord,
} from './deck';

const SEED_TIMESTAMP = '2026-12-18T12:00:00.000Z';

export const PRESET_DECKS: readonly DeckRecord[] = Object.freeze([
  {
    id: 'preset-azorius-tempo-control',
    name: 'Azorius Tempo Control',
    format: 'Standard 60',
    archetype: 'Sun / Tide Tempo Control',
    notes:
      'Hold up flash creatures and countermagic on turns 2-3, protect High Arbiter Valen to snowball card advantage, and close in the air with Seraph of Radiance.',
    mainboard: normalizeDeckEntries([
      // 24 Lands
      { cardId: 'land-citadel-spire', qty: 4 },
      { cardId: 'land-sunlit-plains', qty: 10 },
      { cardId: 'land-azure-isle', qty: 10 },
      // 23 Creatures
      { cardId: 'sun-aegis-sentinel', qty: 4 },
      { cardId: 'tide-harbor-scout', qty: 3 },
      { cardId: 'tide-wavecaster-adept', qty: 4 },
      { cardId: 'sun-skyward-griffin', qty: 4 },
      { cardId: 'tide-tempest-drake', qty: 3 },
      { cardId: 'sun-high-arbiter', qty: 3 },
      { cardId: 'sun-seraph-of-radiance', qty: 2 },
      // 13 Spells
      { cardId: 'tide-aether-snare', qty: 4 },
      { cardId: 'tide-counterflux-ward', qty: 3 },
      { cardId: 'sun-radiant-banish', qty: 3 },
      { cardId: 'tide-chrono-sift', qty: 3 },
    ]),
    sideboard: normalizeDeckEntries([
      { cardId: 'sun-solar-reckoning', qty: 3 },
      { cardId: 'sun-blessed-verdict', qty: 3 },
      { cardId: 'sun-sanctuary-charm', qty: 3 },
      { cardId: 'tide-tidal-recall', qty: 3 },
      { cardId: 'relic-soul-vault-lantern', qty: 3 },
    ]),
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'preset-ember-wild-aggro',
    name: 'Ember Wild Aggro',
    format: 'Standard 60',
    archetype: 'Ember / Wild Stompy Aggro',
    notes:
      'Explosive turn-1 pressure with Spark Runner and Thornwood Mystic ramping into Emberclaw Behemoth on turn 3, backed by Cinder Bolt reach.',
    mainboard: normalizeDeckEntries([
      // 22 Lands
      { cardId: 'land-scorched-canopy', qty: 4 },
      { cardId: 'land-cinder-crag', qty: 10 },
      { cardId: 'land-emerald-glade', qty: 8 },
      // 28 Creatures
      { cardId: 'ember-spark-runner', qty: 4 },
      { cardId: 'wild-thornwood-mystic', qty: 4 },
      { cardId: 'ember-cinder-striker', qty: 4 },
      { cardId: 'wild-briarback-stalker', qty: 4 },
      { cardId: 'wild-canopy-warden', qty: 4 },
      { cardId: 'wild-emberclaw-behemoth', qty: 4 },
      { cardId: 'ember-forge-phoenix', qty: 2 },
      { cardId: 'ember-volcanic-hellkite', qty: 2 },
      // 10 Spells
      { cardId: 'ember-cinder-bolt', qty: 4 },
      { cardId: 'ember-searing-arc', qty: 3 },
      { cardId: 'wild-feral-clash', qty: 3 },
    ]),
    sideboard: normalizeDeckEntries([
      { cardId: 'ember-molten-shatter', qty: 3 },
      { cardId: 'wild-primal-reclamation', qty: 3 },
      { cardId: 'ember-pyroclasm-wave', qty: 3 },
      { cardId: 'wild-barkskin-guard', qty: 3 },
      { cardId: 'ember-reckless-spark', qty: 3 },
    ]),
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: 'preset-shadow-reanimator',
    name: 'Shadow Reanimator',
    format: 'Standard 60',
    archetype: 'Shadow / Tide Graveyard Combo',
    notes:
      'Bin Ashen Dreadlord or Nightfall Archon with Grim Entombment and Crypt Broker, then cheat them onto the battlefield turn 4 with Unearth Rite.',
    mainboard: normalizeDeckEntries([
      // 24 Lands
      { cardId: 'land-sunken-catacomb', qty: 4 },
      { cardId: 'land-obsidian-fen', qty: 12 },
      { cardId: 'land-azure-isle', qty: 8 },
      // 23 Creatures
      { cardId: 'shadow-grave-stalker', qty: 4 },
      { cardId: 'shadow-dusk-whisperer', qty: 4 },
      { cardId: 'shadow-crypt-broker', qty: 4 },
      { cardId: 'multi-tideveil-assassin', qty: 3 },
      { cardId: 'multi-abyssal-thoughtreaver', qty: 2 },
      { cardId: 'shadow-nightfall-archon', qty: 3 },
      { cardId: 'shadow-ashen-dreadlord', qty: 3 },
      // 13 Spells
      { cardId: 'shadow-grim-entombment', qty: 4 },
      { cardId: 'shadow-unearth-rite', qty: 4 },
      { cardId: 'shadow-soul-siphon', qty: 3 },
      { cardId: 'tide-chrono-sift', qty: 2 },
    ]),
    sideboard: normalizeDeckEntries([
      { cardId: 'shadow-mind-fracture', qty: 4 },
      { cardId: 'tide-counterflux-ward', qty: 3 },
      { cardId: 'shadow-veil-of-torment', qty: 3 },
      { cardId: 'relic-soul-vault-lantern', qty: 3 },
      { cardId: 'tide-tidal-recall', qty: 2 },
    ]),
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
]);

export function createInitialWorkspaceState(): CockatriceWorkspaceState {
  const cloned = PRESET_DECKS.map((deck) => ({
    ...deck,
    mainboard: deck.mainboard.map((entry) => ({ ...entry })),
    sideboard: deck.sideboard.map((entry) => ({ ...entry })),
  }));

  return {
    version: 1,
    activeDeckId: cloned[0]!.id,
    decks: cloned,
  };
}

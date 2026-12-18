export type CardColor = 'W' | 'U' | 'B' | 'R' | 'G' | 'C';
export type FactionColor = 'W' | 'U' | 'B' | 'R' | 'G';

export type CardType =
  | 'Creature'
  | 'Instant'
  | 'Sorcery'
  | 'Artifact'
  | 'Enchantment'
  | 'Land';

export interface CardDefinition {
  readonly id: string;
  readonly name: string;
  readonly manaCost: string;
  readonly cmc: number;
  readonly colors: readonly CardColor[];
  readonly produces?: readonly FactionColor[];
  readonly type: CardType;
  readonly subtype: string;
  readonly power?: number;
  readonly toughness?: number;
  readonly keywords: readonly string[];
  readonly rulesText: string;
  readonly isBasicLand?: boolean;
}

export interface ColorMeta {
  readonly code: CardColor;
  readonly name: string;
  readonly faction: string;
  readonly hex: string;
  readonly softBg: string;
  readonly border: string;
  readonly textHex: string;
}

export const COLOR_META: Readonly<Record<CardColor, ColorMeta>> = Object.freeze({
  W: {
    code: 'W',
    name: 'Sun',
    faction: 'Sun',
    hex: '#eab64d',
    softBg: 'rgba(234, 182, 77, 0.16)',
    border: 'rgba(234, 182, 77, 0.55)',
    textHex: '#f7d88b',
  },
  U: {
    code: 'U',
    name: 'Tide',
    faction: 'Tide',
    hex: '#3b9be8',
    softBg: 'rgba(59, 155, 232, 0.16)',
    border: 'rgba(59, 155, 232, 0.55)',
    textHex: '#84c5f8',
  },
  B: {
    code: 'B',
    name: 'Shadow',
    faction: 'Shadow',
    hex: '#9d6be8',
    softBg: 'rgba(157, 107, 232, 0.17)',
    border: 'rgba(157, 107, 232, 0.55)',
    textHex: '#c4a4f7',
  },
  R: {
    code: 'R',
    name: 'Ember',
    faction: 'Ember',
    hex: '#e8514a',
    softBg: 'rgba(232, 81, 74, 0.17)',
    border: 'rgba(232, 81, 74, 0.55)',
    textHex: '#f89691',
  },
  G: {
    code: 'G',
    name: 'Wild',
    faction: 'Wild',
    hex: '#40b379',
    softBg: 'rgba(64, 179, 121, 0.16)',
    border: 'rgba(64, 179, 121, 0.55)',
    textHex: '#7edbb0',
  },
  C: {
    code: 'C',
    name: 'Relic',
    faction: 'Colorless',
    hex: '#94a3b8',
    softBg: 'rgba(148, 163, 184, 0.15)',
    border: 'rgba(148, 163, 184, 0.48)',
    textHex: '#cbd5e1',
  },
});

export const FACTION_COLORS: readonly FactionColor[] = ['W', 'U', 'B', 'R', 'G'];
export const ALL_COLORS: readonly CardColor[] = ['W', 'U', 'B', 'R', 'G', 'C'];
export const ALL_CARD_TYPES: readonly CardType[] = [
  'Creature',
  'Instant',
  'Sorcery',
  'Artifact',
  'Enchantment',
  'Land',
];

/**
 * Curated 65-card original fantasy TCG pool across Sun (W), Tide (U),
 * Shadow (B), Ember (R), Wild (G), multicolor guild cards, relics, and lands.
 */
export const CARD_POOL: readonly CardDefinition[] = Object.freeze([
  // ==================== SUN (W) — 10 cards ====================
  {
    id: 'sun-aegis-sentinel',
    name: 'Aegis Sentinel',
    manaCost: '{W}',
    cmc: 1,
    colors: ['W'],
    type: 'Creature',
    subtype: 'Knight',
    power: 1,
    toughness: 2,
    keywords: ['Vigilance'],
    rulesText: 'Vigilance. Whenever Aegis Sentinel blocks a creature, you gain 2 life.',
  },
  {
    id: 'sun-dawnblade-initiate',
    name: 'Dawnblade Initiate',
    manaCost: '{1}{W}',
    cmc: 2,
    colors: ['W'],
    type: 'Creature',
    subtype: 'Soldier',
    power: 2,
    toughness: 2,
    keywords: ['First Strike'],
    rulesText: 'First strike. Attacking creatures you control get +1/+0 until end of turn if you cast a spell this turn.',
  },
  {
    id: 'sun-skyward-griffin',
    name: 'Skyward Griffin',
    manaCost: '{2}{W}',
    cmc: 3,
    colors: ['W'],
    type: 'Creature',
    subtype: 'Griffin',
    power: 2,
    toughness: 3,
    keywords: ['Flying', 'Vigilance'],
    rulesText: 'Flying, vigilance. When Skyward Griffin enters the battlefield, scry 1.',
  },
  {
    id: 'sun-seraph-of-radiance',
    name: 'Seraph of Radiance',
    manaCost: '{3}{W}{W}',
    cmc: 5,
    colors: ['W'],
    type: 'Creature',
    subtype: 'Angel',
    power: 4,
    toughness: 4,
    keywords: ['Flying', 'Lifelink'],
    rulesText: 'Flying, lifelink. Other creatures you control have ward {1}.',
  },
  {
    id: 'sun-radiant-banish',
    name: 'Radiant Banish',
    manaCost: '{1}{W}',
    cmc: 2,
    colors: ['W'],
    type: 'Instant',
    subtype: 'Spell',
    keywords: ['Exile', 'Removal'],
    rulesText: 'Exile target attacking or tapped creature with mana value 4 or less.',
  },
  {
    id: 'sun-sanctuary-charm',
    name: 'Sanctuary Charm',
    manaCost: '{W}',
    cmc: 1,
    colors: ['W'],
    type: 'Instant',
    subtype: 'Charm',
    keywords: ['Protection'],
    rulesText: 'Choose one — Target creature gains hexproof until end of turn; or prevent the next 3 damage that would be dealt to you.',
  },
  {
    id: 'sun-solar-reckoning',
    name: 'Solar Reckoning',
    manaCost: '{2}{W}{W}',
    cmc: 4,
    colors: ['W'],
    type: 'Sorcery',
    subtype: 'Wrath',
    keywords: ['Sweeper', 'Removal'],
    rulesText: 'Destroy all creatures. You gain 1 life for each creature destroyed this way.',
  },
  {
    id: 'sun-oath-of-the-citadel',
    name: 'Oath of the Citadel',
    manaCost: '{2}{W}',
    cmc: 3,
    colors: ['W'],
    type: 'Enchantment',
    subtype: 'Vow',
    keywords: ['Exile', 'Removal'],
    rulesText: 'When Oath of the Citadel enters, exile target nonland permanent an opponent controls until Oath leaves the battlefield.',
  },
  {
    id: 'sun-blessed-verdict',
    name: 'Blessed Verdict',
    manaCost: '{1}{W}',
    cmc: 2,
    colors: ['W'],
    type: 'Instant',
    subtype: 'Spell',
    keywords: ['Removal', 'Lifelink'],
    rulesText: 'Destroy target artifact or enchantment. You gain 3 life.',
  },
  {
    id: 'sun-high-arbiter',
    name: 'High Arbiter Valen',
    manaCost: '{2}{W}{U}',
    cmc: 4,
    colors: ['W', 'U'],
    type: 'Creature',
    subtype: 'Advisor',
    power: 3,
    toughness: 4,
    keywords: ['Flying', 'Ward', 'Draw'],
    rulesText: "Flying, ward {2}. Whenever you cast an instant during an opponent's turn, draw a card.",
  },

  // ==================== TIDE (U) — 10 cards ====================
  {
    id: 'tide-harbor-scout',
    name: 'Harbor Mist Scout',
    manaCost: '{U}',
    cmc: 1,
    colors: ['U'],
    type: 'Creature',
    subtype: 'Merfolk',
    power: 1,
    toughness: 1,
    keywords: ['Flying', 'Scry'],
    rulesText: 'Flying. When Harbor Mist Scout enters, look at the top two cards of your library and put one back on top.',
  },
  {
    id: 'tide-wavecaster-adept',
    name: 'Wavecaster Adept',
    manaCost: '{1}{U}',
    cmc: 2,
    colors: ['U'],
    type: 'Creature',
    subtype: 'Wizard',
    power: 2,
    toughness: 1,
    keywords: ['Flash'],
    rulesText: 'Flash. When Wavecaster Adept enters the battlefield, tap target creature an opponent controls.',
  },
  {
    id: 'tide-tempest-drake',
    name: 'Tempest Drake',
    manaCost: '{2}{U}',
    cmc: 3,
    colors: ['U'],
    type: 'Creature',
    subtype: 'Drake',
    power: 3,
    toughness: 2,
    keywords: ['Flying', 'Flash'],
    rulesText: 'Flying, flash. Whenever you cast an instant or sorcery, Tempest Drake gets +1/+0 until end of turn.',
  },
  {
    id: 'tide-abyssal-sphinx',
    name: 'Abyssal Sphinx',
    manaCost: '{4}{U}{U}',
    cmc: 6,
    colors: ['U'],
    type: 'Creature',
    subtype: 'Sphinx',
    power: 5,
    toughness: 5,
    keywords: ['Flying', 'Ward', 'Draw'],
    rulesText: 'Flying, ward {2}. When Abyssal Sphinx enters, draw two cards, then discard a card.',
  },
  {
    id: 'tide-aether-snare',
    name: 'Aether Snare',
    manaCost: '{1}{U}',
    cmc: 2,
    colors: ['U'],
    type: 'Instant',
    subtype: 'Counterspell',
    keywords: ['Counter'],
    rulesText: 'Counter target spell unless its controller pays {2}.',
  },
  {
    id: 'tide-counterflux-ward',
    name: 'Counterflux Ward',
    manaCost: '{1}{U}{U}',
    cmc: 3,
    colors: ['U'],
    type: 'Instant',
    subtype: 'Counterspell',
    keywords: ['Counter', 'Scry'],
    rulesText: 'Counter target spell. Scry 1.',
  },
  {
    id: 'tide-tidal-recall',
    name: 'Tidal Recall',
    manaCost: '{U}',
    cmc: 1,
    colors: ['U'],
    type: 'Instant',
    subtype: 'Spell',
    keywords: ['Bounce', 'Scry'],
    rulesText: "Return target creature to its owner's hand. If you control a Wizard, scry 1.",
  },
  {
    id: 'tide-arcane-insight',
    name: 'Arcane Insight',
    manaCost: '{2}{U}',
    cmc: 3,
    colors: ['U'],
    type: 'Instant',
    subtype: 'Spell',
    keywords: ['Draw'],
    rulesText: 'Draw two cards. You have no maximum hand size until your next turn.',
  },
  {
    id: 'tide-chrono-sift',
    name: 'Chrono Sift',
    manaCost: '{U}',
    cmc: 1,
    colors: ['U'],
    type: 'Sorcery',
    subtype: 'Cantrip',
    keywords: ['Draw', 'Scry'],
    rulesText: 'Scry 2, then draw a card.',
  },
  {
    id: 'tide-leyline-archive',
    name: 'Leyline Archive',
    manaCost: '{2}{U}',
    cmc: 3,
    colors: ['U'],
    type: 'Enchantment',
    subtype: 'Archive',
    keywords: ['Draw', 'Scry'],
    rulesText: 'At the beginning of your upkeep, if you have five or more cards in hand, scry 1 and draw a card.',
  },

  // ==================== SHADOW (B) — 10 cards ====================
  {
    id: 'shadow-grave-stalker',
    name: 'Grave Stalker',
    manaCost: '{B}',
    cmc: 1,
    colors: ['B'],
    type: 'Creature',
    subtype: 'Shade',
    power: 2,
    toughness: 1,
    keywords: ['Deathtouch', 'Mill'],
    rulesText: 'Deathtouch. When Grave Stalker dies, mill two cards.',
  },
  {
    id: 'shadow-dusk-whisperer',
    name: 'Dusk Whisperer',
    manaCost: '{1}{B}',
    cmc: 2,
    colors: ['B'],
    type: 'Creature',
    subtype: 'Warlock',
    power: 2,
    toughness: 2,
    keywords: ['Lifelink', 'Draw'],
    rulesText: 'Lifelink. When Dusk Whisperer enters the battlefield, draw a card and you lose 1 life.',
  },
  {
    id: 'shadow-crypt-broker',
    name: 'Crypt Broker',
    manaCost: '{2}{B}',
    cmc: 3,
    colors: ['B'],
    type: 'Creature',
    subtype: 'Vampire',
    power: 3,
    toughness: 2,
    keywords: ['Menace', 'Mill'],
    rulesText: 'Menace. When Crypt Broker enters, surveil 2. You may discard a creature card to draw a card.',
  },
  {
    id: 'shadow-ashen-dreadlord',
    name: 'Ashen Dreadlord',
    manaCost: '{5}{B}{B}',
    cmc: 7,
    colors: ['B'],
    type: 'Creature',
    subtype: 'Demon',
    power: 6,
    toughness: 6,
    keywords: ['Flying', 'Lifelink', 'Discard'],
    rulesText: 'Flying, lifelink. When Ashen Dreadlord enters, each opponent sacrifices a creature and discards a card.',
  },
  {
    id: 'shadow-nightfall-archon',
    name: 'Nightfall Archon',
    manaCost: '{4}{B}{B}',
    cmc: 6,
    colors: ['B'],
    type: 'Creature',
    subtype: 'Horror',
    power: 5,
    toughness: 5,
    keywords: ['Menace', 'Deathtouch', 'Reanimate'],
    rulesText: 'Menace, deathtouch. When Nightfall Archon enters, return up to one other creature card from your graveyard to your hand.',
  },
  {
    id: 'shadow-soul-siphon',
    name: 'Soul Siphon',
    manaCost: '{1}{B}',
    cmc: 2,
    colors: ['B'],
    type: 'Instant',
    subtype: 'Spell',
    keywords: ['Removal'],
    rulesText: 'Destroy target nonartifact creature. You lose 1 life.',
  },
  {
    id: 'shadow-mind-fracture',
    name: 'Mind Fracture',
    manaCost: '{B}',
    cmc: 1,
    colors: ['B'],
    type: 'Sorcery',
    subtype: 'Spell',
    keywords: ['Discard'],
    rulesText: 'Target opponent reveals their hand. Choose a nonland card from it; that player discards that card.',
  },
  {
    id: 'shadow-unearth-rite',
    name: 'Unearth Rite',
    manaCost: '{3}{B}',
    cmc: 4,
    colors: ['B'],
    type: 'Sorcery',
    subtype: 'Ritual',
    keywords: ['Reanimate'],
    rulesText: 'Return target creature card from your graveyard to the battlefield. You lose 2 life.',
  },
  {
    id: 'shadow-grim-entombment',
    name: 'Grim Entombment',
    manaCost: '{1}{B}',
    cmc: 2,
    colors: ['B'],
    type: 'Sorcery',
    subtype: 'Tutor',
    keywords: ['Mill', 'Reanimate'],
    rulesText: 'Search your library for a creature card, put it into your graveyard, then shuffle.',
  },
  {
    id: 'shadow-veil-of-torment',
    name: 'Veil of Torment',
    manaCost: '{2}{B}',
    cmc: 3,
    colors: ['B'],
    type: 'Enchantment',
    subtype: 'Curse',
    keywords: ['Removal', 'Lifelink'],
    rulesText: 'Whenever a creature dies, each opponent loses 1 life and you gain 1 life.',
  },

  // ==================== EMBER (R) — 10 cards ====================
  {
    id: 'ember-spark-runner',
    name: 'Spark Runner',
    manaCost: '{R}',
    cmc: 1,
    colors: ['R'],
    type: 'Creature',
    subtype: 'Goblin',
    power: 1,
    toughness: 2,
    keywords: ['Haste'],
    rulesText: 'Haste. Whenever you cast a noncreature spell, Spark Runner gets +1/+1 until end of turn.',
  },
  {
    id: 'ember-cinder-striker',
    name: 'Cinder Striker',
    manaCost: '{1}{R}',
    cmc: 2,
    colors: ['R'],
    type: 'Creature',
    subtype: 'Warrior',
    power: 2,
    toughness: 2,
    keywords: ['First Strike', 'Haste'],
    rulesText: 'First strike, haste. Whenever Cinder Striker attacks with another creature, it deals 1 damage to defending player.',
  },
  {
    id: 'ember-forge-phoenix',
    name: 'Forge Phoenix',
    manaCost: '{2}{R}{R}',
    cmc: 4,
    colors: ['R'],
    type: 'Creature',
    subtype: 'Phoenix',
    power: 4,
    toughness: 3,
    keywords: ['Flying', 'Haste'],
    rulesText: 'Flying, haste. {2}{R}: Return Forge Phoenix from your graveyard to your hand at the beginning of combat.',
  },
  {
    id: 'ember-volcanic-hellkite',
    name: 'Volcanic Hellkite',
    manaCost: '{3}{R}{R}',
    cmc: 5,
    colors: ['R'],
    type: 'Creature',
    subtype: 'Dragon',
    power: 5,
    toughness: 4,
    keywords: ['Flying', 'Haste', 'Burn'],
    rulesText: 'Flying, haste. When Volcanic Hellkite enters the battlefield, it deals 2 damage to any target.',
  },
  {
    id: 'ember-cinder-bolt',
    name: 'Cinder Bolt',
    manaCost: '{R}',
    cmc: 1,
    colors: ['R'],
    type: 'Instant',
    subtype: 'Burn',
    keywords: ['Burn', 'Removal'],
    rulesText: 'Cinder Bolt deals 3 damage to any target.',
  },
  {
    id: 'ember-searing-arc',
    name: 'Searing Arc',
    manaCost: '{1}{R}',
    cmc: 2,
    colors: ['R'],
    type: 'Instant',
    subtype: 'Burn',
    keywords: ['Burn', 'Removal'],
    rulesText: 'Searing Arc deals 3 damage to target creature and 1 damage to its controller.',
  },
  {
    id: 'ember-pyroclasm-wave',
    name: 'Pyroclasm Wave',
    manaCost: '{1}{R}',
    cmc: 2,
    colors: ['R'],
    type: 'Sorcery',
    subtype: 'Sweeper',
    keywords: ['Sweeper', 'Burn'],
    rulesText: 'Pyroclasm Wave deals 2 damage to each creature.',
  },
  {
    id: 'ember-reckless-spark',
    name: 'Reckless Spark',
    manaCost: '{1}{R}',
    cmc: 2,
    colors: ['R'],
    type: 'Sorcery',
    subtype: 'Impulse',
    keywords: ['Draw'],
    rulesText: 'Exile the top two cards of your library. Until the end of your next turn, you may play those cards.',
  },
  {
    id: 'ember-molten-shatter',
    name: 'Molten Shatter',
    manaCost: '{1}{R}',
    cmc: 2,
    colors: ['R'],
    type: 'Instant',
    subtype: 'Spell',
    keywords: ['Removal', 'Burn'],
    rulesText: 'Destroy target artifact. Molten Shatter deals 2 damage to its controller.',
  },
  {
    id: 'ember-warbanner-fervor',
    name: 'Warbanner Fervor',
    manaCost: '{2}{R}',
    cmc: 3,
    colors: ['R'],
    type: 'Enchantment',
    subtype: 'Banner',
    keywords: ['Haste'],
    rulesText: 'Creatures you control have haste and get +1/+0 while attacking.',
  },

  // ==================== WILD (G) — 10 cards ====================
  {
    id: 'wild-thornwood-mystic',
    name: 'Thornwood Mystic',
    manaCost: '{G}',
    cmc: 1,
    colors: ['G'],
    type: 'Creature',
    subtype: 'Elf Druid',
    power: 1,
    toughness: 1,
    keywords: ['Ramp'],
    rulesText: '{T}: Add {G} or {R}.',
  },
  {
    id: 'wild-briarback-stalker',
    name: 'Briarback Stalker',
    manaCost: '{1}{G}',
    cmc: 2,
    colors: ['G'],
    type: 'Creature',
    subtype: 'Wolf',
    power: 3,
    toughness: 2,
    keywords: ['Trample'],
    rulesText: "Trample. Briarback Stalker can't be blocked by creatures with power 1 or less.",
  },
  {
    id: 'wild-canopy-warden',
    name: 'Canopy Warden',
    manaCost: '{2}{G}',
    cmc: 3,
    colors: ['G'],
    type: 'Creature',
    subtype: 'Ranger',
    power: 3,
    toughness: 3,
    keywords: ['Reach', 'Trample'],
    rulesText: 'Reach, trample. When Canopy Warden enters, put a +1/+1 counter on target creature you control.',
  },
  {
    id: 'wild-emberclaw-behemoth',
    name: 'Emberclaw Behemoth',
    manaCost: '{2}{R}{G}',
    cmc: 4,
    colors: ['R', 'G'],
    type: 'Creature',
    subtype: 'Beast',
    power: 5,
    toughness: 4,
    keywords: ['Trample', 'Haste', 'Draw'],
    rulesText: 'Trample, haste. Whenever Emberclaw Behemoth deals combat damage to a player, draw a card.',
  },
  {
    id: 'wild-elder-worldwurm',
    name: 'Elder Worldwurm',
    manaCost: '{4}{G}{G}',
    cmc: 6,
    colors: ['G'],
    type: 'Creature',
    subtype: 'Wurm',
    power: 7,
    toughness: 7,
    keywords: ['Trample', 'Ward'],
    rulesText: 'Trample, ward {2}. When Elder Worldwurm enters the battlefield, you gain 4 life.',
  },
  {
    id: 'wild-feral-clash',
    name: 'Feral Clash',
    manaCost: '{1}{G}',
    cmc: 2,
    colors: ['G'],
    type: 'Instant',
    subtype: 'Fight',
    keywords: ['Removal'],
    rulesText: 'Target creature you control gets +1/+1 until end of turn and deals damage equal to its power to target creature an opponent controls.',
  },
  {
    id: 'wild-verdant-growth',
    name: 'Verdant Growth',
    manaCost: '{1}{G}',
    cmc: 2,
    colors: ['G'],
    type: 'Sorcery',
    subtype: 'Ramp',
    keywords: ['Ramp'],
    rulesText: 'Search your library for a basic land card, put it onto the battlefield tapped, then shuffle.',
  },
  {
    id: 'wild-barkskin-guard',
    name: 'Barkskin Guard',
    manaCost: '{G}',
    cmc: 1,
    colors: ['G'],
    type: 'Instant',
    subtype: 'Trick',
    keywords: ['Protection'],
    rulesText: 'Target creature you control gets +2/+2 and gains hexproof until end of turn.',
  },
  {
    id: 'wild-primal-reclamation',
    name: 'Primal Reclamation',
    manaCost: '{1}{G}',
    cmc: 2,
    colors: ['G'],
    type: 'Instant',
    subtype: 'Spell',
    keywords: ['Removal', 'Draw'],
    rulesText: 'Destroy target artifact or enchantment. Draw a card if its mana value was 3 or greater.',
  },
  {
    id: 'wild-pack-harmony',
    name: 'Pack Harmony',
    manaCost: '{2}{G}',
    cmc: 3,
    colors: ['G'],
    type: 'Enchantment',
    subtype: 'Bond',
    keywords: ['Draw'],
    rulesText: 'Whenever a creature with power 4 or greater enters under your control, draw a card.',
  },

  // ==================== MULTICOLOR & RELICS — 5 cards ====================
  {
    id: 'multi-tideveil-assassin',
    name: 'Tideveil Assassin',
    manaCost: '{1}{U}{B}',
    cmc: 3,
    colors: ['U', 'B'],
    type: 'Creature',
    subtype: 'Rogue',
    power: 3,
    toughness: 2,
    keywords: ['Flash', 'Deathtouch', 'Scry'],
    rulesText: 'Flash, deathtouch. When Tideveil Assassin enters, target opponent mills two cards and you scry 1.',
  },
  {
    id: 'multi-abyssal-thoughtreaver',
    name: 'Abyssal Thoughtreaver',
    manaCost: '{2}{U}{B}',
    cmc: 4,
    colors: ['U', 'B'],
    type: 'Creature',
    subtype: 'Nightmare',
    power: 3,
    toughness: 4,
    keywords: ['Flying', 'Lifelink', 'Draw'],
    rulesText: 'Flying, lifelink. Whenever Abyssal Thoughtreaver deals combat damage to a player, draw a card.',
  },
  {
    id: 'relic-chronicle-compass',
    name: 'Chronicle Compass',
    manaCost: '{2}',
    cmc: 2,
    colors: ['C'],
    type: 'Artifact',
    subtype: 'Relic',
    keywords: ['Ramp', 'Draw'],
    rulesText: '{T}: Add one mana of any color. {3}, Sacrifice Chronicle Compass: Draw a card.',
  },
  {
    id: 'relic-soul-vault-lantern',
    name: 'Soul-Vault Lantern',
    manaCost: '{1}',
    cmc: 1,
    colors: ['C'],
    type: 'Artifact',
    subtype: 'Relic',
    keywords: ['Exile', 'Draw'],
    rulesText: "{T}, Sacrifice Soul-Vault Lantern: Exile all cards from target player's graveyard and draw a card.",
  },
  {
    id: 'relic-cockatrice-crest',
    name: 'Cockatrice Crest',
    manaCost: '{3}',
    cmc: 3,
    colors: ['C'],
    type: 'Artifact',
    subtype: 'Equipment',
    keywords: ['Protection', 'Ward'],
    rulesText: 'Equipped creature gets +2/+2 and has ward {2}. Equip {2}.',
  },

  // ==================== LANDS (5 Basic + 5 Dual) — 10 cards ====================
  {
    id: 'land-sunlit-plains',
    name: 'Sunlit Plains',
    manaCost: '',
    cmc: 0,
    colors: ['W'],
    produces: ['W'],
    type: 'Land',
    subtype: 'Basic Land — Sun',
    keywords: ['Mana'],
    rulesText: '{T}: Add {W}.',
    isBasicLand: true,
  },
  {
    id: 'land-azure-isle',
    name: 'Azure Isle',
    manaCost: '',
    cmc: 0,
    colors: ['U'],
    produces: ['U'],
    type: 'Land',
    subtype: 'Basic Land — Tide',
    keywords: ['Mana'],
    rulesText: '{T}: Add {U}.',
    isBasicLand: true,
  },
  {
    id: 'land-obsidian-fen',
    name: 'Obsidian Fen',
    manaCost: '',
    cmc: 0,
    colors: ['B'],
    produces: ['B'],
    type: 'Land',
    subtype: 'Basic Land — Shadow',
    keywords: ['Mana'],
    rulesText: '{T}: Add {B}.',
    isBasicLand: true,
  },
  {
    id: 'land-cinder-crag',
    name: 'Cinder Crag',
    manaCost: '',
    cmc: 0,
    colors: ['R'],
    produces: ['R'],
    type: 'Land',
    subtype: 'Basic Land — Ember',
    keywords: ['Mana'],
    rulesText: '{T}: Add {R}.',
    isBasicLand: true,
  },
  {
    id: 'land-emerald-glade',
    name: 'Emerald Glade',
    manaCost: '',
    cmc: 0,
    colors: ['G'],
    produces: ['G'],
    type: 'Land',
    subtype: 'Basic Land — Wild',
    keywords: ['Mana'],
    rulesText: '{T}: Add {G}.',
    isBasicLand: true,
  },
  {
    id: 'land-citadel-spire',
    name: 'Citadel Spire',
    manaCost: '',
    cmc: 0,
    colors: ['W', 'U'],
    produces: ['W', 'U'],
    type: 'Land',
    subtype: 'Dual Land',
    keywords: ['Mana'],
    rulesText: 'Enters tapped unless you control a basic land. {T}: Add {W} or {U}.',
  },
  {
    id: 'land-sunken-catacomb',
    name: 'Sunken Catacomb',
    manaCost: '',
    cmc: 0,
    colors: ['U', 'B'],
    produces: ['U', 'B'],
    type: 'Land',
    subtype: 'Dual Land',
    keywords: ['Mana'],
    rulesText: 'Enters tapped unless you control a basic land. {T}: Add {U} or {B}.',
  },
  {
    id: 'land-scorched-canopy',
    name: 'Scorched Canopy',
    manaCost: '',
    cmc: 0,
    colors: ['R', 'G'],
    produces: ['R', 'G'],
    type: 'Land',
    subtype: 'Dual Land',
    keywords: ['Mana'],
    rulesText: 'Enters tapped unless you control a basic land. {T}: Add {R} or {G}.',
  },
  {
    id: 'land-ashen-sanctum',
    name: 'Ashen Sanctum',
    manaCost: '',
    cmc: 0,
    colors: ['W', 'B'],
    produces: ['W', 'B'],
    type: 'Land',
    subtype: 'Dual Land',
    keywords: ['Mana'],
    rulesText: 'Enters tapped unless you control a basic land. {T}: Add {W} or {B}.',
  },
  {
    id: 'land-crimson-fissure',
    name: 'Crimson Fissure',
    manaCost: '',
    cmc: 0,
    colors: ['B', 'R'],
    produces: ['B', 'R'],
    type: 'Land',
    subtype: 'Dual Land',
    keywords: ['Mana'],
    rulesText: 'Enters tapped unless you control a basic land. {T}: Add {B} or {R}.',
  },
]);

const CARD_BY_ID = new Map<string, CardDefinition>(
  CARD_POOL.map((card) => [card.id, card]),
);

const CARD_BY_NORMALIZED_NAME = new Map<string, CardDefinition>();
for (const card of CARD_POOL) {
  CARD_BY_NORMALIZED_NAME.set(normalizeCardKey(card.name), card);
  CARD_BY_NORMALIZED_NAME.set(normalizeCardKey(card.id), card);
}

export function normalizeCardKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, '');
}

export function getCardById(cardId: string): CardDefinition | undefined {
  return CARD_BY_ID.get(cardId);
}

export function resolveCardFromPool(nameOrId: string): CardDefinition | undefined {
  const direct = CARD_BY_ID.get(nameOrId.trim());
  if (direct) return direct;
  return CARD_BY_NORMALIZED_NAME.get(normalizeCardKey(nameOrId));
}

export function parseManaCostTokens(manaCost: string): readonly string[] {
  const matches = manaCost.match(/\{([^}]+)\}/gu);
  if (!matches) return [];
  return matches.map((token) => token.slice(1, -1).toUpperCase());
}

export function countColorPips(manaCost: string): Record<FactionColor, number> {
  const counts: Record<FactionColor, number> = { W: 0, U: 0, B: 0, R: 0, G: 0 };
  for (const token of parseManaCostTokens(manaCost)) {
    if (token === 'W' || token === 'U' || token === 'B' || token === 'R' || token === 'G') {
      counts[token] += 1;
    }
  }
  return counts;
}

export const ALL_KEYWORDS: readonly string[] = Object.freeze(
  Array.from(new Set(CARD_POOL.flatMap((c) => c.keywords))).sort((a, b) =>
    a.localeCompare(b),
  ),
);

export interface CardFilterCriteria {
  readonly search?: string;
  readonly colors?: readonly CardColor[];
  readonly types?: readonly CardType[];
  readonly cmcBucket?: 'all' | '0' | '1' | '2' | '3' | '4' | '5' | '6+';
  readonly keyword?: string;
}

export function filterCardPool(
  cards: readonly CardDefinition[],
  criteria: CardFilterCriteria,
): readonly CardDefinition[] {
  const needle = criteria.search?.trim().toLowerCase() ?? '';
  const colorSet = criteria.colors && criteria.colors.length > 0 ? new Set(criteria.colors) : null;
  const typeSet = criteria.types && criteria.types.length > 0 ? new Set(criteria.types) : null;
  const keywordNeedle = criteria.keyword?.trim().toLowerCase() ?? '';
  const cmcBucket = criteria.cmcBucket ?? 'all';

  return cards.filter((card) => {
    if (colorSet && !card.colors.some((c) => colorSet.has(c))) {
      return false;
    }
    if (typeSet && !typeSet.has(card.type)) {
      return false;
    }
    if (cmcBucket !== 'all') {
      if (cmcBucket === '6+') {
        if (card.cmc < 6) return false;
      } else if (card.cmc !== Number(cmcBucket)) {
        return false;
      }
    }
    if (
      keywordNeedle &&
      !card.keywords.some((kw) => kw.toLowerCase() === keywordNeedle)
    ) {
      return false;
    }
    if (needle) {
      const hay = `${card.name} ${card.type} ${card.subtype} ${card.keywords.join(' ')} ${card.rulesText}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
}

# Cockatrice

Build 60-card tabletop trading card game decks, analyze mana curves and exact hypergeometric draw probabilities, and goldfish opening hands on an interactive playmat—local-first and ready immediately with no account required.

## What you can do today

- **Browse and build decks immediately**: Start with three balanced 60-card starter decks (*Azorius Tempo Control*, *Ember Wild Aggro*, and *Shadow Reanimator*, each with a 15-card sideboard) or create custom decks from the curated 65-card fantasy TCG card pool spanning Sun, Tide, Shadow, Ember, Wild, colorless relics, and dual lands.
- **Filter cards and manage Mainboard + Sideboard**: Filter the card database instantaneously by faction color, mana value, card type (`Creature`, `Instant`, `Sorcery`, `Artifact`, `Enchantment`, `Land`), keywords, or rules text, adjust quantities inline, and move cards cleanly between Mainboard and Sideboard.
- **Inspect Mana Curve, Color Pips, and Exact Hypergeometric Probabilities**: Open the **Analytics** tab to view a stacked Mana Curve SVG bar chart, a Color Pip Demand vs. Land Source breakdown chart, and an exact **Hypergeometric Probability Table** calculating your odds of drawing `>= 1`, `>= 2`, `>= 3`, or `>= 4` lands, early plays, interaction, creatures, or any specific combo piece on Turns 1 through 6 (on the Play or on the Draw).
- **Goldfish hands on the Interactive Tabletop Playmat**: Switch to the **Tabletop** arena to shuffle your active deck with Fisher-Yates randomization, draw a 7-card opening hand, perform London Mulligans (with card tuck-to-bottom), play cards onto the battlefield, click permanents to tap and untap (90-degree rotation), track `+1/+1` counters, move cards to Graveyard or Exile (and reanimate directly from Graveyard), adjust Life Total (`20`) and Turn Counter, and inspect the live Action Log.
- **Import and export authentic Cockatrice deck formats**: Export and re-import decks in native Cockatrice **`.cod` XML** format (`<cockatrice_deck version="1">`) and plain-text **`.dec`** lists (`SB:` sideboard lines), plus full workspace **JSON** backups.
- **Consult the on-demand AI Deck Strategist (`deck_strategist`)**: Open the **AI Strategist** drawer from the toolbar to generate a grounded 60-card decklist, sideboard, and mulligan/matchup tips from a natural-language brief using only verified cards from the local card pool, then save it straight into your deck library in one click.
- **Share decks with authorized local Nimi apps (`io.github.nimiplatform.cockatrice.decks.v1`)**: When granted in Nimi Home Integrations, connected local Nimi apps can list your local decks (`decks.list`) and export authentic `.cod` XML decklists (`decks.export_cod`).

## Setup and sign-in

- No sign-in or Nimi PC connection is required to browse the card pool, build or edit decks, run hypergeometric probability analysis, goldfish on the tabletop playmat, or import and export `.cod`, `.dec`, and JSON files.
- Connecting to Nimi PC is requested only on demand when you invoke the **AI Deck Strategist & Sideboard Coach** (`deck_strategist` text slot). Model selection is managed inside Nimi Center, and cross-app integration permissions are managed under Nimi Home Integrations.

## Data and storage

- All decks, sideboards, active tabletop playmat state, and theme preferences are stored locally in your browser's `localStorage` and remain private on your device.
- This app sends no telemetry, usage analytics, or decklists to external publisher servers.
- When you invoke the **AI Deck Strategist**, only your entered deckbuilding brief, the built-in local card pool catalog, and minimal active deck context are sent to your configured Nimi Runtime model.

## Limits and help

- This local-first web adaptation focuses on single-player deckbuilding, hypergeometric probability modeling, and solitaire goldfishing against a bundled 65-card original fantasy TCG card pool with native `.cod` XML and `.dec` decklist interchange. Upstream C++/Qt multiplayer server play (`Servatrice`), external card database downloads (`Oracle`), and copyrighted third-party card artwork are not bundled.
- AI-generated decklists are validated against the local card pool before saving; review mana counts, curve balance, and sideboard plans before tournament or tabletop play.
- Adapted under the GNU General Public License v2.0 (GPL-2.0) from [Cockatrice](https://github.com/Cockatrice/Cockatrice) by the Cockatrice contributors. Report Nimi adaptation issues at [nimiplatform/Cockatrice](https://github.com/nimiplatform/Cockatrice/issues).

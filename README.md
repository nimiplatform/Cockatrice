> **Independent Nimi adaptation** of [Cockatrice/Cockatrice](https://github.com/Cockatrice/Cockatrice)
>
> Nimi maintains this unofficial fork. No upstream endorsement is implied. [Report issues with this version to Nimi](https://github.com/nimiplatform/nimi/issues).
>
> Upstream maintainers are welcome to take over the integration. We honor requests to remove it even when the license allows continued use. [Adaptation policy](https://github.com/nimiplatform/nimi/blob/main/OPEN_SOURCE_ADAPTATIONS.md) · [ecosystem@nimi.ai](mailto:ecosystem@nimi.ai)

# Cockatrice (Nimi Adaptation)

Local-first tabletop TCG deckbuilder, mana curve & exact hypergeometric draw probability studio, interactive solitaire playmat arena, authentic `.cod` XML & `.dec` decklist interchange, and on-demand AI Deck Strategist adapted for Nimi (`managed-web` + `web`).

## Upstream Provenance & License

- **Upstream project**: [Cockatrice/Cockatrice](https://github.com/Cockatrice/Cockatrice)
- **Baseline commit**: `c5dc484`
- **License**: GNU General Public License v2.0 (`LICENSE`)

This Nimi adaptation prunes the C++/Qt desktop client, Protobuf wire layer, and `Servatrice` multiplayer server in favor of a self-contained TypeScript + Vite + React (`managed-web` + `web`) deckbuilding and solitaire playmat studio while preserving GPL-2.0 licensing, the Cockatrice emblem silhouette, and authentic Cockatrice `.cod` XML / `.dec` decklist formats.

## Development Commands

```bash
pnpm install
pnpm exec nimi-app sync
pnpm run dev:web        # Vite dev server on http://127.0.0.1:4516
pnpm run typecheck      # tsc --noEmit
pnpm test               # Vitest unit & UI integration suite
pnpm run build          # managed-web carrier -> dist/renderer
pnpm run build:web      # web carrier -> dist-web
pnpm exec nimi-app check --json
pnpm exec nimi-app pack --target desktop-universal --json
```

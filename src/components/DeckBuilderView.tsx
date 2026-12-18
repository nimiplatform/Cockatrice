import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Copy,
  FileCode2,
  FileText,
  Filter,
  Minus,
  Plus,
  PlusCircle,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ALL_CARD_TYPES,
  ALL_COLORS,
  ALL_KEYWORDS,
  CARD_POOL,
  COLOR_META,
  filterCardPool,
  getCardById,
  type CardColor,
  type CardDefinition,
  type CardType,
} from '@/core/cards';
import {
  computeDeckStats,
  getCardQuantityInBoard,
  getMaxAllowedCopies,
  type DeckBoard,
  type DeckRecord,
} from '@/core/deck';
import { ManaPips } from './ManaPips';

interface DeckBuilderViewProps {
  readonly decks: readonly DeckRecord[];
  readonly activeDeck: DeckRecord;
  readonly onSelectDeck: (deckId: string) => void;
  readonly onCreateDeck: () => void;
  readonly onDuplicateDeck: () => void;
  readonly onDeleteDeck: (deckId: string) => void;
  readonly onUpdateDeckMeta: (patch: {
    readonly name?: string;
    readonly archetype?: string;
    readonly notes?: string;
  }) => void;
  readonly onAddCard: (board: DeckBoard, cardId: string) => void;
  readonly onRemoveCard: (board: DeckBoard, cardId: string) => void;
  readonly onMoveCard: (from: DeckBoard, cardId: string) => void;
  readonly onExportCod: () => void;
  readonly onExportDec: () => void;
}

const CMC_OPTIONS = ['all', '0', '1', '2', '3', '4', '5', '6+'] as const;

export function DeckBuilderView({
  decks,
  activeDeck,
  onSelectDeck,
  onCreateDeck,
  onDuplicateDeck,
  onDeleteDeck,
  onUpdateDeckMeta,
  onAddCard,
  onRemoveCard,
  onMoveCard,
  onExportCod,
  onExportDec,
}: DeckBuilderViewProps) {
  const [search, setSearch] = useState('');
  const [selectedColors, setSelectedColors] = useState<readonly CardColor[]>([]);
  const [selectedTypes, setSelectedTypes] = useState<readonly CardType[]>([]);
  const [cmcBucket, setCmcBucket] = useState<(typeof CMC_OPTIONS)[number]>('all');
  const [selectedKeyword, setSelectedKeyword] = useState('');
  const [activeBoard, setActiveBoard] = useState<DeckBoard>('mainboard');
  const [inspectedCard, setInspectedCard] = useState<CardDefinition>(CARD_POOL[0]!);

  const filteredCards = useMemo(
    () =>
      filterCardPool(CARD_POOL, {
        search,
        colors: selectedColors,
        types: selectedTypes,
        cmcBucket,
        keyword: selectedKeyword,
      }),
    [search, selectedColors, selectedTypes, cmcBucket, selectedKeyword],
  );

  const stats = useMemo(() => computeDeckStats(activeDeck), [activeDeck]);
  const maxCurveCount = useMemo(
    () => Math.max(1, ...stats.curve.map((b) => b.total)),
    [stats.curve],
  );

  const toggleColor = (color: CardColor) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color],
    );
  };

  const toggleType = (type: CardType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    );
  };

  const resetFilters = () => {
    setSearch('');
    setSelectedColors([]);
    setSelectedTypes([]);
    setCmcBucket('all');
    setSelectedKeyword('');
  };

  const boardEntries =
    activeBoard === 'mainboard' ? activeDeck.mainboard : activeDeck.sideboard;

  const groupedBoardEntries = useMemo(() => {
    const groups: Record<CardType, { readonly card: CardDefinition; readonly qty: number }[]> = {
      Creature: [],
      Instant: [],
      Sorcery: [],
      Enchantment: [],
      Artifact: [],
      Land: [],
    };
    for (const entry of boardEntries) {
      const card = getCardById(entry.cardId);
      if (card) {
        groups[card.type].push({ card, qty: entry.qty });
      }
    }
    return ALL_CARD_TYPES.map((type) => ({
      type,
      items: groups[type],
      count: groups[type].reduce((acc, item) => acc + item.qty, 0),
    })).filter((g) => g.items.length > 0);
  }, [boardEntries]);

  return (
    <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[1fr_390px]">
      {/* LEFT: Card Database Explorer */}
      <section className="flex min-h-0 flex-col border-r border-[var(--ck-border)] bg-[var(--ck-bg-deep)]">
        {/* Filter Toolbar */}
        <div className="space-y-2.5 border-b border-[var(--ck-border)] bg-[var(--ck-surface)] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ck-text-soft)]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search 65-card pool by name, type, keyword, or rules text..."
                aria-label="Search card database"
                className="ck-input w-full py-1.5 pr-3 pl-8 text-xs"
              />
            </div>

            {/* Color Chips */}
            <div className="flex items-center gap-1" role="group" aria-label="Filter by faction color">
              {ALL_COLORS.map((color) => {
                const meta = COLOR_META[color];
                const active = selectedColors.includes(color);
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => toggleColor(color)}
                    title={`${meta.name} (${color})`}
                    style={
                      active
                        ? {
                            backgroundColor: meta.hex,
                            borderColor: meta.hex,
                            color: color === 'W' ? '#1c1917' : '#ffffff',
                          }
                        : undefined
                    }
                    className={`rounded-md border px-2 py-1 text-[11px] font-bold transition ${
                      active
                        ? 'shadow-sm'
                        : 'border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] text-[var(--ck-text-muted)] hover:border-[var(--ck-gold)]'
                    }`}
                  >
                    {meta.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--ck-text-soft)]">
              <Filter className="h-3 w-3" />
              Type:
            </span>
            {ALL_CARD_TYPES.map((type) => {
              const active = selectedTypes.includes(type);
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => toggleType(type)}
                  className={`rounded-md border px-2 py-0.5 font-medium transition ${
                    active
                      ? 'border-[var(--ck-brand)] bg-[var(--ck-brand)] text-white'
                      : 'border-[var(--ck-border)] bg-[var(--ck-surface-subtle)] text-[var(--ck-text-muted)] hover:border-[var(--ck-border-strong)]'
                  }`}
                >
                  {type}
                </button>
              );
            })}

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1 text-[var(--ck-text-soft)]">
                CMC
                <select
                  aria-label="Filter by mana cost"
                  value={cmcBucket}
                  onChange={(e) =>
                    setCmcBucket(e.target.value as (typeof CMC_OPTIONS)[number])
                  }
                  className="ck-input px-1.5 py-0.5 text-[11px]"
                >
                  {CMC_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === 'all' ? 'Any' : opt}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-1 text-[var(--ck-text-soft)]">
                Keyword
                <select
                  aria-label="Filter by keyword"
                  value={selectedKeyword}
                  onChange={(e) => setSelectedKeyword(e.target.value)}
                  className="ck-input px-1.5 py-0.5 text-[11px]"
                >
                  <option value="">All</option>
                  {ALL_KEYWORDS.map((kw) => (
                    <option key={kw} value={kw}>
                      {kw}
                    </option>
                  ))}
                </select>
              </label>

              {(search ||
                selectedColors.length > 0 ||
                selectedTypes.length > 0 ||
                cmcBucket !== 'all' ||
                selectedKeyword) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded px-2 py-0.5 text-[11px] font-semibold text-[var(--ck-gold)] hover:bg-[var(--ck-surface-hover)]"
                >
                  Reset
                </button>
              )}

              <span className="font-mono text-[11px] text-[var(--ck-text-soft)]">
                {filteredCards.length}/{CARD_POOL.length} cards
              </span>
            </div>
          </div>
        </div>

        {/* Card Grid */}
        <div className="flex-1 overflow-y-auto p-3.5">
          {filteredCards.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--ck-border-strong)] text-center">
              <p className="text-sm font-semibold text-[var(--ck-text)]">
                No cards match the active filters
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 rounded-md bg-[var(--ck-brand)] px-3 py-1 text-xs font-semibold text-white hover:bg-[var(--ck-brand-dark)]"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {filteredCards.map((card) => {
                const primaryColor = card.colors[0] ?? 'C';
                const accent = COLOR_META[primaryColor];
                const mainQty = getCardQuantityInBoard(activeDeck.mainboard, card.id);
                const sideQty = getCardQuantityInBoard(activeDeck.sideboard, card.id);
                const maxAllowed = getMaxAllowedCopies(card);
                const isSelected = inspectedCard.id === card.id;

                return (
                  <article
                    key={card.id}
                    onClick={() => setInspectedCard(card)}
                    style={{
                      borderTopColor: accent.hex,
                    }}
                    className={`group flex cursor-pointer flex-col justify-between rounded-xl border border-t-[3px] bg-[var(--ck-surface)] p-3 transition ${
                      isSelected
                        ? 'border-[var(--ck-gold)] shadow-md'
                        : 'border-[var(--ck-border)] hover:border-[var(--ck-border-strong)]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-xs font-bold leading-tight text-[var(--ck-text)]">
                          {card.name}
                        </h3>
                        <ManaPips manaCost={card.manaCost} size="xs" />
                      </div>

                      <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--ck-text-soft)]">
                        <span>
                          {card.type} — {card.subtype}
                        </span>
                        {card.power !== undefined && card.toughness !== undefined && (
                          <span className="rounded bg-[var(--ck-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--ck-text)]">
                            {card.power}/{card.toughness}
                          </span>
                        )}
                      </div>

                      <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-[var(--ck-text-muted)]">
                        {card.rulesText}
                      </p>

                      {card.keywords.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {card.keywords.map((kw) => (
                            <span
                              key={kw}
                              style={{
                                backgroundColor: accent.softBg,
                                color: accent.hex,
                              }}
                              className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-[var(--ck-border)] pt-2">
                      <span className="text-[10px] font-medium text-[var(--ck-text-soft)]">
                        In deck:{' '}
                        <strong className="font-mono text-[var(--ck-text)]">
                          {mainQty}M
                        </strong>
                        {sideQty > 0 && (
                          <>
                            {' / '}
                            <strong className="font-mono text-[var(--ck-gold)]">
                              {sideQty}S
                            </strong>
                          </>
                        )}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={mainQty >= maxAllowed}
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddCard('mainboard', card.id);
                          }}
                          className="inline-flex items-center gap-0.5 rounded-md bg-[var(--ck-brand)] px-2 py-1 text-[10px] font-semibold text-white transition hover:bg-[var(--ck-brand-dark)] disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                          Main
                        </button>
                        <button
                          type="button"
                          disabled={sideQty >= maxAllowed}
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddCard('sideboard', card.id);
                          }}
                          className="inline-flex items-center gap-0.5 rounded-md border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] px-2 py-1 text-[10px] font-semibold text-[var(--ck-text-muted)] transition hover:border-[var(--ck-gold)] hover:text-[var(--ck-text)] disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                          Side
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Card Spotlight Bar */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--ck-border)] bg-[var(--ck-surface)] px-4 py-2 text-xs">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[var(--ck-text)]">
                {inspectedCard.name}
              </span>
              <ManaPips manaCost={inspectedCard.manaCost} size="xs" />
              <span className="text-[11px] text-[var(--ck-text-soft)]">
                {inspectedCard.type} — {inspectedCard.subtype}
              </span>
            </div>
            <p className="truncate text-[11px] text-[var(--ck-text-muted)]">
              {inspectedCard.rulesText}
            </p>
          </div>
          <span className="shrink-0 font-mono text-[11px] text-[var(--ck-text-soft)]">
            CMC {inspectedCard.cmc}
          </span>
        </div>
      </section>

      {/* RIGHT: Active Deck Panel (Library Switcher + Mainboard/Sideboard + Mini Curve) */}
      <aside className="flex min-h-0 flex-col bg-[var(--ck-surface)]">
        {/* Deck Selector & CRUD */}
        <div className="space-y-2 border-b border-[var(--ck-border)] p-3">
          <div className="flex items-center gap-1.5">
            <select
              aria-label="Active deck"
              value={activeDeck.id}
              onChange={(e) => onSelectDeck(e.target.value)}
              className="ck-input min-w-0 flex-1 px-2.5 py-1.5 text-xs font-semibold"
            >
              {decks.map((deck) => (
                <option key={deck.id} value={deck.id}>
                  {deck.name} ({computeDeckStats(deck).mainboardCount})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={onCreateDeck}
              title="New empty deck"
              aria-label="New deck"
              className="rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] p-1.5 text-[var(--ck-text-muted)] hover:border-[var(--ck-gold)] hover:text-[var(--ck-text)]"
            >
              <PlusCircle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onDuplicateDeck}
              title="Duplicate active deck"
              aria-label="Duplicate deck"
              className="rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] p-1.5 text-[var(--ck-text-muted)] hover:border-[var(--ck-gold)] hover:text-[var(--ck-text)]"
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={decks.length <= 1}
              onClick={() => onDeleteDeck(activeDeck.id)}
              title="Delete active deck"
              aria-label="Delete deck"
              className="rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] p-1.5 text-[var(--ck-text-muted)] hover:border-red-500 hover:text-red-400 disabled:opacity-35"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <input
              type="text"
              value={activeDeck.name}
              onChange={(e) => onUpdateDeckMeta({ name: e.target.value })}
              aria-label="Deck name"
              placeholder="Deck name"
              className="ck-input px-2 py-1 text-xs font-semibold"
            />
            <input
              type="text"
              value={activeDeck.archetype}
              onChange={(e) => onUpdateDeckMeta({ archetype: e.target.value })}
              aria-label="Deck archetype"
              placeholder="Archetype"
              className="ck-input px-2 py-1 text-xs"
            />
          </div>

          {/* Board Tabs + Quick Export */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="inline-flex rounded-lg border border-[var(--ck-border)] bg-[var(--ck-bg-deep)] p-0.5">
              <button
                type="button"
                onClick={() => setActiveBoard('mainboard')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  activeBoard === 'mainboard'
                    ? 'bg-[var(--ck-brand)] text-white'
                    : 'text-[var(--ck-text-muted)] hover:text-[var(--ck-text)]'
                }`}
              >
                Main ({stats.mainboardCount})
              </button>
              <button
                type="button"
                onClick={() => setActiveBoard('sideboard')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  activeBoard === 'sideboard'
                    ? 'bg-[var(--ck-gold)] text-[#1c1917]'
                    : 'text-[var(--ck-text-muted)] hover:text-[var(--ck-text)]'
                }`}
              >
                Side ({stats.sideboardCount})
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onExportCod}
                title="Export authentic Cockatrice .cod XML"
                className="inline-flex items-center gap-1 rounded-md border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] px-2 py-1 text-[10px] font-semibold text-[var(--ck-text-muted)] hover:border-[var(--ck-gold)] hover:text-[var(--ck-text)]"
              >
                <FileCode2 className="h-3 w-3" />
                .cod
              </button>
              <button
                type="button"
                onClick={onExportDec}
                title="Export plain-text .dec decklist"
                className="inline-flex items-center gap-1 rounded-md border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] px-2 py-1 text-[10px] font-semibold text-[var(--ck-text-muted)] hover:border-[var(--ck-gold)] hover:text-[var(--ck-text)]"
              >
                <FileText className="h-3 w-3" />
                .dec
              </button>
            </div>
          </div>
        </div>

        {/* Decklist Entries */}
        <div className="flex-1 space-y-3 overflow-y-auto p-3">
          {groupedBoardEntries.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--ck-border-strong)] p-5 text-center text-xs text-[var(--ck-text-soft)]">
              {activeBoard === 'mainboard'
                ? 'Mainboard is empty. Click "+ Main" on any card in the database to build your deck.'
                : 'Sideboard is empty. Click "+ Side" on cards to add matchup tech.'}
            </div>
          ) : (
            groupedBoardEntries.map((group) => (
              <div key={group.type} className="space-y-1">
                <div className="flex items-center justify-between border-b border-[var(--ck-border)] pb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ck-text-soft)]">
                  <span>{group.type}s</span>
                  <span className="font-mono">{group.count}</span>
                </div>
                {group.items.map(({ card, qty }) => (
                  <div
                    key={card.id}
                    onClick={() => setInspectedCard(card)}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs transition hover:bg-[var(--ck-surface-hover)]"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[var(--ck-surface-subtle)] font-mono text-[11px] font-bold text-[var(--ck-gold)]">
                        {qty}
                      </span>
                      <span className="truncate font-medium text-[var(--ck-text)]">
                        {card.name}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <ManaPips manaCost={card.manaCost} size="xs" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveCard(activeBoard, card.id);
                        }}
                        aria-label={`Remove one ${card.name}`}
                        className="rounded p-0.5 text-[var(--ck-text-soft)] hover:bg-[var(--ck-surface-subtle)] hover:text-red-400"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddCard(activeBoard, card.id);
                        }}
                        aria-label={`Add one ${card.name}`}
                        className="rounded p-0.5 text-[var(--ck-text-soft)] hover:bg-[var(--ck-surface-subtle)] hover:text-emerald-400"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMoveCard(activeBoard, card.id);
                        }}
                        title={
                          activeBoard === 'mainboard'
                            ? 'Move 1 copy to Sideboard'
                            : 'Move 1 copy to Mainboard'
                        }
                        aria-label={`Move ${card.name} between boards`}
                        className="rounded p-0.5 text-[var(--ck-text-soft)] hover:bg-[var(--ck-surface-subtle)] hover:text-[var(--ck-gold)]"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        {/* Live Mini Mana Curve & Summary Footer */}
        <div className="border-t border-[var(--ck-border)] bg-[var(--ck-surface-subtle)] p-3">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[var(--ck-text)]">
              Mana Curve{' '}
              <span className="font-normal text-[var(--ck-text-soft)]">
                (Avg {stats.averageCmc.toFixed(2)})
              </span>
            </span>
            <span className="font-mono text-[10px] text-[var(--ck-text-muted)]">
              {stats.landCount}L · {stats.creatureCount}C ·{' '}
              {stats.instantSorceryCount + stats.otherSpellCount}S
            </span>
          </div>
          <div className="grid h-14 grid-cols-7 items-end gap-1">
            {stats.curve.map((bucket) => {
              const pct = Math.round((bucket.total / maxCurveCount) * 100);
              return (
                <div key={bucket.label} className="flex h-full flex-col items-center justify-end gap-0.5">
                  <span className="font-mono text-[9px] text-[var(--ck-text-soft)]">
                    {bucket.total > 0 ? bucket.total : ''}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      style={{ height: `${bucket.total > 0 ? Math.max(14, pct) : 4}%` }}
                      className={`w-full rounded-t transition-all ${
                        bucket.total > 0
                          ? 'bg-gradient-to-t from-[var(--ck-brand)] to-[var(--ck-gold)]'
                          : 'bg-[var(--ck-border)]'
                      }`}
                    />
                  </div>
                  <span className="font-mono text-[9px] font-semibold text-[var(--ck-text-muted)]">
                    {bucket.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}

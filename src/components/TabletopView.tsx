import { useState } from 'react';
import {
  ArrowDownToLine,
  ArrowRight,
  Ban,
  Flame,
  Heart,
  Layers,
  Minus,
  Play,
  Plus,
  RefreshCw,
  RotateCw,
  ScrollText,
  Shuffle,
  Skull,
  Undo2,
} from 'lucide-react';
import { COLOR_META, getCardById } from '@/core/cards';
import type { TabletopCardInstance, TabletopState } from '@/core/tabletop';
import { ManaPips } from './ManaPips';

interface TabletopViewProps {
  readonly state: TabletopState;
  readonly onNewGame: () => void;
  readonly onDraw: () => void;
  readonly onMill: () => void;
  readonly onMulligan: () => void;
  readonly onShuffle: () => void;
  readonly onNextTurn: () => void;
  readonly onAdjustLife: (delta: number) => void;
  readonly onPlayCard: (
    instanceId: string,
    fromZone: 'hand' | 'graveyard' | 'exile',
  ) => void;
  readonly onToggleTap: (instanceId: string) => void;
  readonly onAdjustCounter: (instanceId: string, delta: number) => void;
  readonly onMoveCard: (
    instanceId: string,
    fromZone: 'hand' | 'battlefield' | 'graveyard' | 'exile',
    toZone: 'hand' | 'battlefield' | 'graveyard' | 'exile' | 'library_top' | 'library_bottom',
  ) => void;
}

function BattlefieldCardTile({
  instance,
  onToggleTap,
  onAdjustCounter,
  onMoveCard,
}: {
  readonly instance: TabletopCardInstance;
  readonly onToggleTap: () => void;
  readonly onAdjustCounter: (delta: number) => void;
  readonly onMoveCard: (
    toZone: 'hand' | 'graveyard' | 'exile',
  ) => void;
}) {
  const card = getCardById(instance.cardId);
  if (!card) return null;
  const accent = COLOR_META[card.colors[0] ?? 'C'];

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div
        role="button"
        tabIndex={0}
        onClick={onToggleTap}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleTap();
          }
        }}
        data-tapped={instance.tapped ? 'true' : 'false'}
        title={`${card.name} — Click to ${instance.tapped ? 'Untap' : 'Tap (90°)'}`}
        style={{ borderColor: instance.tapped ? 'var(--ck-gold)' : accent.border }}
        className={`relative flex w-36 cursor-pointer flex-col justify-between rounded-xl border-2 bg-[var(--ck-surface)] p-2.5 text-left shadow-md transition-transform duration-200 select-none ${
          instance.tapped ? 'ck-card-tapped opacity-85' : 'hover:-translate-y-0.5'
        }`}
      >
        <div className="flex items-start justify-between gap-1">
          <span className="truncate text-[11px] font-bold text-[var(--ck-text)]">
            {card.name}
          </span>
          <RotateCw
            className={`h-3 w-3 shrink-0 ${
              instance.tapped ? 'text-[var(--ck-gold)]' : 'text-[var(--ck-text-soft)]'
            }`}
          />
        </div>

        <div className="mt-1 flex items-center justify-between gap-1">
          <span className="truncate text-[10px] text-[var(--ck-text-soft)]">
            {card.type}
          </span>
          <ManaPips manaCost={card.manaCost} size="xs" />
        </div>

        <p className="mt-1.5 line-clamp-2 text-[10px] leading-snug text-[var(--ck-text-muted)]">
          {card.rulesText}
        </p>

        <div className="mt-2 flex items-center justify-between">
          {instance.counters > 0 ? (
            <span className="rounded bg-[var(--ck-gold-soft)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--ck-gold)]">
              +{instance.counters}/+{instance.counters}
            </span>
          ) : (
            <span className="text-[10px] text-[var(--ck-text-soft)]">
              {instance.tapped ? 'Tapped' : 'Untapped'}
            </span>
          )}
          {card.power !== undefined && card.toughness !== undefined && (
            <span className="rounded bg-[var(--ck-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--ck-text)]">
              {card.power + instance.counters}/{card.toughness + instance.counters}
            </span>
          )}
        </div>
      </div>

      {/* Quick permanent actions */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onAdjustCounter(1)}
          title="Add +1/+1 counter"
          aria-label={`Add counter to ${card.name}`}
          className="rounded border border-[var(--ck-border)] bg-[var(--ck-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ck-text-muted)] hover:border-[var(--ck-gold)] hover:text-[var(--ck-text)]"
        >
          +1
        </button>
        {instance.counters > 0 && (
          <button
            type="button"
            onClick={() => onAdjustCounter(-1)}
            title="Remove counter"
            aria-label={`Remove counter from ${card.name}`}
            className="rounded border border-[var(--ck-border)] bg-[var(--ck-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--ck-text-muted)] hover:border-[var(--ck-gold)]"
          >
            -1
          </button>
        )}
        <button
          type="button"
          onClick={() => onMoveCard('hand')}
          title="Return to Hand"
          aria-label={`Return ${card.name} to hand`}
          className="rounded border border-[var(--ck-border)] bg-[var(--ck-surface)] p-1 text-[var(--ck-text-soft)] hover:text-sky-400"
        >
          <Undo2 className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => onMoveCard('graveyard')}
          title="Send to Graveyard"
          aria-label={`Send ${card.name} to graveyard`}
          className="rounded border border-[var(--ck-border)] bg-[var(--ck-surface)] p-1 text-[var(--ck-text-soft)] hover:text-purple-400"
        >
          <Skull className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => onMoveCard('exile')}
          title="Exile permanent"
          aria-label={`Exile ${card.name}`}
          className="rounded border border-[var(--ck-border)] bg-[var(--ck-surface)] p-1 text-[var(--ck-text-soft)] hover:text-amber-400"
        >
          <Ban className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

export function TabletopView({
  state,
  onNewGame,
  onDraw,
  onMill,
  onMulligan,
  onShuffle,
  onNextTurn,
  onAdjustLife,
  onPlayCard,
  onToggleTap,
  onAdjustCounter,
  onMoveCard,
}: TabletopViewProps) {
  const [zoneDrawer, setZoneDrawer] = useState<'graveyard' | 'exile' | 'log'>('log');

  const battlefieldNonLands = state.battlefield.filter(
    (inst) => getCardById(inst.cardId)?.type !== 'Land',
  );
  const battlefieldLands = state.battlefield.filter(
    (inst) => getCardById(inst.cardId)?.type === 'Land',
  );

  return (
    <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[1fr_300px]">
      {/* MAIN PLAYMAT ARENA */}
      <div className="ck-playmat-felt flex min-h-0 flex-col">
        {/* Top Playmat HUD */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ck-border)] bg-[var(--ck-surface)]/95 px-4 py-2.5 backdrop-blur-xs">
          <div className="flex flex-wrap items-center gap-2">
            {/* Turn Badge */}
            <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-bg-deep)] px-3 py-1.5">
              <span className="text-[11px] font-semibold text-[var(--ck-text-soft)]">
                TURN
              </span>
              <span
                data-testid="ck-tabletop-turn"
                className="font-mono text-sm font-extrabold text-[var(--ck-gold)]"
              >
                {state.turn}
              </span>
            </div>

            {/* Life Total Counter */}
            <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-bg-deep)] px-2 py-1">
              <Heart className="h-3.5 w-3.5 text-[#e8514a]" />
              <button
                type="button"
                onClick={() => onAdjustLife(-5)}
                aria-label="Lose 5 life"
                className="rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--ck-text-muted)] hover:bg-[var(--ck-surface-hover)]"
              >
                -5
              </button>
              <button
                type="button"
                onClick={() => onAdjustLife(-1)}
                aria-label="Lose 1 life"
                className="rounded p-1 text-[var(--ck-text-muted)] hover:bg-[var(--ck-surface-hover)]"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span
                data-testid="ck-tabletop-life"
                className="min-w-[2.2rem] text-center font-mono text-sm font-extrabold text-[var(--ck-text)]"
              >
                {state.life}
              </span>
              <button
                type="button"
                onClick={() => onAdjustLife(1)}
                aria-label="Gain 1 life"
                className="rounded p-1 text-[var(--ck-text-muted)] hover:bg-[var(--ck-surface-hover)]"
              >
                <Plus className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onAdjustLife(5)}
                aria-label="Gain 5 life"
                className="rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--ck-text-muted)] hover:bg-[var(--ck-surface-hover)]"
              >
                +5
              </button>
            </div>

            {/* Zone Counts */}
            <span className="inline-flex items-center gap-1 rounded-md bg-[var(--ck-surface-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--ck-text-muted)]">
              <Layers className="h-3.5 w-3.5 text-[var(--ck-gold)]" />
              Lib: <strong className="text-[var(--ck-text)]">{state.library.length}</strong>
            </span>
            {state.mulliganCount > 0 && (
              <span className="rounded-md bg-[var(--ck-gold-soft)] px-2 py-1 font-mono text-[11px] font-semibold text-[var(--ck-gold)]">
                Mulligan ×{state.mulliganCount}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onNextTurn}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--ck-brand)] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--ck-brand-dark)]"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              Untap &amp; Next Turn
            </button>
            <button
              type="button"
              onClick={onDraw}
              disabled={state.library.length === 0}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ck-text)] hover:border-[var(--ck-gold)] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Draw
            </button>
            <button
              type="button"
              onClick={onMill}
              disabled={state.library.length === 0}
              title="Mill top card of library to graveyard"
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--ck-text-muted)] hover:border-[var(--ck-gold)] hover:text-[var(--ck-text)] disabled:opacity-40"
            >
              <Flame className="h-3.5 w-3.5" />
              Mill
            </button>
            <button
              type="button"
              onClick={onMulligan}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--ck-text-muted)] hover:border-[var(--ck-gold)] hover:text-[var(--ck-text)]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Mulligan
            </button>
            <button
              type="button"
              onClick={onShuffle}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--ck-text-muted)] hover:border-[var(--ck-gold)] hover:text-[var(--ck-text)]"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Shuffle
            </button>
            <button
              type="button"
              onClick={onNewGame}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--ck-gold)] hover:border-[var(--ck-gold)]"
            >
              Reset Game
            </button>
          </div>
        </div>

        {/* BATTLEFIELD ZONES */}
        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {state.battlefield.length === 0 ? (
            <div className="flex h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--ck-border-strong)] bg-[var(--ck-surface)]/40 text-center">
              <p className="text-sm font-semibold text-[var(--ck-text)]">
                Battlefield Ready — {state.deckName}
              </p>
              <p className="mt-1 max-w-md text-xs text-[var(--ck-text-soft)]">
                Play lands and creatures from your opening 7-card hand below. Click any permanent on the battlefield to tap/untap (90° rotation).
              </p>
            </div>
          ) : (
            <>
              {/* Non-Land Permanents Row */}
              <div>
                <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[var(--ck-text-soft)]">
                  Creatures &amp; Permanents ({battlefieldNonLands.length})
                </div>
                {battlefieldNonLands.length === 0 ? (
                  <p className="text-xs text-[var(--ck-text-soft)]">
                    No creatures or non-land permanents on the battlefield yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-start gap-4">
                    {battlefieldNonLands.map((inst) => (
                      <BattlefieldCardTile
                        key={inst.instanceId}
                        instance={inst}
                        onToggleTap={() => onToggleTap(inst.instanceId)}
                        onAdjustCounter={(delta) =>
                          onAdjustCounter(inst.instanceId, delta)
                        }
                        onMoveCard={(toZone) =>
                          onMoveCard(inst.instanceId, 'battlefield', toZone)
                        }
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Lands Row */}
              <div>
                <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[var(--ck-text-soft)]">
                  Lands ({battlefieldLands.length})
                </div>
                {battlefieldLands.length === 0 ? (
                  <p className="text-xs text-[var(--ck-text-soft)]">
                    No lands played yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap items-start gap-4">
                    {battlefieldLands.map((inst) => (
                      <BattlefieldCardTile
                        key={inst.instanceId}
                        instance={inst}
                        onToggleTap={() => onToggleTap(inst.instanceId)}
                        onAdjustCounter={(delta) =>
                          onAdjustCounter(inst.instanceId, delta)
                        }
                        onMoveCard={(toZone) =>
                          onMoveCard(inst.instanceId, 'battlefield', toZone)
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* HAND DOCK */}
        <div className="border-t border-[var(--ck-border-strong)] bg-[var(--ck-surface)] p-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-bold text-[var(--ck-text)]">
              Hand ({state.hand.length})
            </span>
            <span className="text-[11px] text-[var(--ck-text-soft)]">
              Click &ldquo;Play&rdquo; to deploy to battlefield, or use GY / Exile / Tuck for London Mulligan
            </span>
          </div>

          {state.hand.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[var(--ck-border)] py-4 text-center text-xs text-[var(--ck-text-soft)]">
              Hand is empty. Click <strong>Draw</strong> or <strong>Untap &amp; Next Turn</strong>.
            </div>
          ) : (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {state.hand.map((inst) => {
                const card = getCardById(inst.cardId);
                if (!card) return null;
                const accent = COLOR_META[card.colors[0] ?? 'C'];
                return (
                  <div
                    key={inst.instanceId}
                    style={{ borderTopColor: accent.hex }}
                    className="flex w-44 shrink-0 flex-col justify-between rounded-xl border border-t-[3px] border-[var(--ck-border-strong)] bg-[var(--ck-bg-deep)] p-2.5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <span className="truncate text-[11px] font-bold text-[var(--ck-text)]">
                          {card.name}
                        </span>
                        <ManaPips manaCost={card.manaCost} size="xs" />
                      </div>
                      <div className="mt-0.5 flex items-center justify-between text-[10px] text-[var(--ck-text-soft)]">
                        <span>{card.type}</span>
                        {card.power !== undefined && card.toughness !== undefined && (
                          <span className="font-mono font-bold text-[var(--ck-text)]">
                            {card.power}/{card.toughness}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-[var(--ck-text-muted)]">
                        {card.rulesText}
                      </p>
                    </div>

                    <div className="mt-2 flex items-center gap-1 pt-1.5 border-t border-[var(--ck-border)]">
                      <button
                        type="button"
                        onClick={() => onPlayCard(inst.instanceId, 'hand')}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-md bg-[var(--ck-brand)] px-2 py-1 text-[10px] font-semibold text-white hover:bg-[var(--ck-brand-dark)]"
                      >
                        <Play className="h-2.5 w-2.5" />
                        Play
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onMoveCard(inst.instanceId, 'hand', 'graveyard')
                        }
                        title="Discard to Graveyard"
                        aria-label={`Discard ${card.name} to graveyard`}
                        className="rounded-md border border-[var(--ck-border)] bg-[var(--ck-surface)] p-1 text-[var(--ck-text-soft)] hover:text-purple-400"
                      >
                        <Skull className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveCard(inst.instanceId, 'hand', 'exile')}
                        title="Exile from Hand"
                        aria-label={`Exile ${card.name}`}
                        className="rounded-md border border-[var(--ck-border)] bg-[var(--ck-surface)] p-1 text-[var(--ck-text-soft)] hover:text-amber-400"
                      >
                        <Ban className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onMoveCard(inst.instanceId, 'hand', 'library_bottom')
                        }
                        title="Tuck to bottom of Library (London Mulligan)"
                        aria-label={`Tuck ${card.name} to bottom`}
                        className="rounded-md border border-[var(--ck-border)] bg-[var(--ck-surface)] p-1 text-[var(--ck-text-soft)] hover:text-[var(--ck-gold)]"
                      >
                        <ArrowDownToLine className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT SIDEBAR: Graveyard / Exile / Action Log */}
      <aside className="flex min-h-0 flex-col border-l border-[var(--ck-border)] bg-[var(--ck-surface)]">
        <div className="grid grid-cols-3 border-b border-[var(--ck-border)] text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setZoneDrawer('log')}
            className={`inline-flex items-center justify-center gap-1 py-2.5 transition ${
              zoneDrawer === 'log'
                ? 'border-b-2 border-[var(--ck-gold)] text-[var(--ck-text)]'
                : 'text-[var(--ck-text-soft)] hover:text-[var(--ck-text)]'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5" />
            Log ({state.log.length})
          </button>
          <button
            type="button"
            onClick={() => setZoneDrawer('graveyard')}
            className={`inline-flex items-center justify-center gap-1 py-2.5 transition ${
              zoneDrawer === 'graveyard'
                ? 'border-b-2 border-purple-400 text-[var(--ck-text)]'
                : 'text-[var(--ck-text-soft)] hover:text-[var(--ck-text)]'
            }`}
          >
            <Skull className="h-3.5 w-3.5" />
            GY ({state.graveyard.length})
          </button>
          <button
            type="button"
            onClick={() => setZoneDrawer('exile')}
            className={`inline-flex items-center justify-center gap-1 py-2.5 transition ${
              zoneDrawer === 'exile'
                ? 'border-b-2 border-amber-400 text-[var(--ck-text)]'
                : 'text-[var(--ck-text-soft)] hover:text-[var(--ck-text)]'
            }`}
          >
            <Ban className="h-3.5 w-3.5" />
            Exile ({state.exile.length})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {zoneDrawer === 'log' && (
            <ol className="space-y-2 text-xs">
              {state.log.map((entry) => (
                <li
                  key={entry.id}
                  className="rounded-lg border border-[var(--ck-border)] bg-[var(--ck-bg-deep)] px-2.5 py-2"
                >
                  <span className="mr-1.5 rounded bg-[var(--ck-surface-subtle)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--ck-gold)]">
                    T{entry.turn}
                  </span>
                  <span className="text-[var(--ck-text-muted)]">
                    {entry.message}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {zoneDrawer === 'graveyard' && (
            <div className="space-y-2">
              {state.graveyard.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--ck-text-soft)]">
                  Graveyard is empty.
                </p>
              ) : (
                state.graveyard.map((inst) => {
                  const card = getCardById(inst.cardId);
                  if (!card) return null;
                  return (
                    <div
                      key={inst.instanceId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--ck-border)] bg-[var(--ck-bg-deep)] p-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[var(--ck-text)]">
                          {card.name}
                        </div>
                        <div className="text-[10px] text-[var(--ck-text-soft)]">
                          {card.type}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onPlayCard(inst.instanceId, 'graveyard')}
                          title="Reanimate directly onto Battlefield"
                          className="rounded bg-[var(--ck-brand)] px-2 py-1 text-[10px] font-semibold text-white hover:bg-[var(--ck-brand-dark)]"
                        >
                          Play
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onMoveCard(inst.instanceId, 'graveyard', 'hand')
                          }
                          title="Return to Hand"
                          className="rounded border border-[var(--ck-border)] px-1.5 py-1 text-[10px] text-[var(--ck-text-muted)] hover:text-[var(--ck-text)]"
                        >
                          Hand
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {zoneDrawer === 'exile' && (
            <div className="space-y-2">
              {state.exile.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--ck-text-soft)]">
                  Exile zone is empty.
                </p>
              ) : (
                state.exile.map((inst) => {
                  const card = getCardById(inst.cardId);
                  if (!card) return null;
                  return (
                    <div
                      key={inst.instanceId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--ck-border)] bg-[var(--ck-bg-deep)] p-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[var(--ck-text)]">
                          {card.name}
                        </div>
                        <div className="text-[10px] text-[var(--ck-text-soft)]">
                          {card.type}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onMoveCard(inst.instanceId, 'exile', 'hand')}
                        className="rounded border border-[var(--ck-border)] px-2 py-1 text-[10px] text-[var(--ck-text-muted)] hover:text-[var(--ck-text)]"
                      >
                        To Hand
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

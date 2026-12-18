import { useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  Loader2,
  Sparkles,
  Square,
  Wand2,
  X,
} from 'lucide-react';
import { getCardById } from '@/core/cards';
import { computeDeckStats, type DeckRecord } from '@/core/deck';
import {
  DECK_STRATEGIST_SLOT_ID,
  generateDeckWithAi,
  SAMPLE_STRATEGIST_PROMPT,
  type GroundedAiDeckResult,
} from '@/nimi/strategist';
import type { RequireRuntimeFn } from '@/nimi/runtime';
import { ManaPips } from './ManaPips';

interface AiStrategistDrawerProps {
  readonly open: boolean;
  readonly activeDeckName: string;
  readonly existingDeckNames: readonly string[];
  readonly onClose: () => void;
  readonly onSaveGeneratedDeck: (deck: DeckRecord) => void;
  readonly requireRuntimeFn?: RequireRuntimeFn;
}

export function AiStrategistDrawer({
  open,
  activeDeckName,
  existingDeckNames,
  onClose,
  onSaveGeneratedDeck,
  requireRuntimeFn,
}: AiStrategistDrawerProps) {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamPreview, setStreamPreview] = useState('');
  const [result, setResult] = useState<GroundedAiDeckResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  if (!open) return null;

  const handleUseSample = () => {
    setPrompt(SAMPLE_STRATEGIST_PROMPT);
    setErrorMessage(null);
    setSavedNotice(null);
  };

  const handleGenerate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || isGenerating) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsGenerating(true);
    setErrorMessage(null);
    setSavedNotice(null);
    setStreamPreview('');
    setResult(null);

    try {
      const outcome = await generateDeckWithAi({
        prompt: trimmed,
        activeDeckName,
        existingDeckNames,
        signal: controller.signal,
        requireRuntimeFn,
        onDelta: (_delta, accumulated) => {
          setStreamPreview(accumulated);
        },
      });

      if (outcome.status === 'completed') {
        setResult(outcome.grounded);
      } else if (outcome.status === 'connection-required') {
        // `<nimi-shell>` opens its own contextual Nimi Center connection drawer.
        setErrorMessage(null);
      } else if (outcome.status === 'failed') {
        setErrorMessage(outcome.message);
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsGenerating(false);
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsGenerating(false);
  };

  const handleSave = () => {
    if (!result) return;
    onSaveGeneratedDeck(result.deck);
    setSavedNotice(`Saved "${result.deck.name}" to your deck library and opened it.`);
  };

  const generatedStats = result ? computeDeckStats(result.deck) : null;

  return (
    <div
      role="dialog"
      aria-label="AI Deck Strategist & Sideboard Coach"
      data-testid="ck-ai-drawer"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-[var(--ck-border-strong)] bg-[var(--ck-surface)] shadow-2xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--ck-border)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--ck-brand)] text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-[var(--ck-text)]">
              AI Deck Strategist &amp; Sideboard Coach
            </h2>
            <p className="text-[11px] text-[var(--ck-text-soft)]">
              Build grounded 60-card decks &amp; matchup tips from the card pool
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            handleCancel();
            onClose();
          }}
          aria-label="Close AI Deck Strategist"
          className="rounded-md p-1.5 text-[var(--ck-text-soft)] hover:bg-[var(--ck-surface-hover)] hover:text-[var(--ck-text)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Model pill lives strictly inside the on-demand AI drawer */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--ck-border)] bg-[var(--ck-surface-subtle)] px-4 py-2">
        <span className="text-[11px] font-medium text-[var(--ck-text-muted)]">
          Model slot
        </span>
        <nimi-model-pill slot-id={DECK_STRATEGIST_SLOT_ID}></nimi-model-pill>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="ck-ai-brief-textarea"
              className="text-xs font-semibold text-[var(--ck-text)]"
            >
              Archetype or Matchup Brief
            </label>
            <button
              type="button"
              onClick={handleUseSample}
              data-testid="ck-ai-sample-btn"
              className="inline-flex items-center gap-1 rounded-md border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--ck-gold)] hover:border-[var(--ck-gold)]"
            >
              <Wand2 className="h-3 w-3" />
              Try Sample Brief
            </button>
          </div>

          <textarea
            id="ck-ai-brief-textarea"
            data-testid="ck-ai-input"
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe desired colors, archetype, land count, mana curve target, or specific matchups to sideboard against..."
            className="ck-input w-full resize-y p-2.5 text-xs leading-relaxed"
          />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleGenerate()}
              disabled={!prompt.trim() || isGenerating}
              data-testid="ck-ai-generate-btn"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--ck-brand)] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[var(--ck-brand-dark)] disabled:opacity-45"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Brewing Decklist…
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate Deck &amp; Plan
                </>
              )}
            </button>

            {isGenerating && (
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--ck-border-strong)] px-3 py-2 text-xs font-semibold text-[var(--ck-text-muted)] hover:bg-[var(--ck-surface-hover)]"
              >
                <Square className="h-3 w-3" />
                Stop
              </button>
            )}
          </div>
          <p className="text-[11px] text-[var(--ck-text-soft)]">
            AI output is validated strictly against the 65-card local pool with playset caps enforced before saving.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            data-testid="ck-ai-error"
            className="flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {savedNotice && (
          <div className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}

        {isGenerating && streamPreview && (
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-[var(--ck-text-soft)]">
              Live Stream
            </div>
            <pre className="max-h-36 overflow-auto rounded-lg border border-[var(--ck-border)] bg-[var(--ck-bg-deep)] p-2.5 font-mono text-[10px] leading-relaxed text-[var(--ck-text-muted)]">
              {streamPreview}
            </pre>
          </div>
        )}

        {result && generatedStats && (
          <div className="space-y-3 rounded-xl border border-[var(--ck-gold)]/50 bg-[var(--ck-bg-deep)] p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[var(--ck-text)]">
                  {result.deck.name}
                </h3>
                <p className="text-[11px] text-[var(--ck-gold)]">
                  {result.deck.archetype}
                </p>
              </div>
              <span className="rounded-md bg-[var(--ck-surface-subtle)] px-2 py-1 font-mono text-[11px] font-bold text-[var(--ck-text)]">
                {generatedStats.mainboardCount}M / {generatedStats.sideboardCount}S
              </span>
            </div>

            <div className="flex flex-wrap gap-2 font-mono text-[11px] text-[var(--ck-text-muted)]">
              <span>{generatedStats.landCount} Lands</span>
              <span>·</span>
              <span>{generatedStats.creatureCount} Creatures</span>
              <span>·</span>
              <span>Avg CMC {generatedStats.averageCmc.toFixed(2)}</span>
            </div>

            {result.droppedCardNames.length > 0 && (
              <div className="rounded-md border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-300">
                Filtered {result.droppedCardNames.length} non-pool card(s):{' '}
                {result.droppedCardNames.join(', ')}
              </div>
            )}

            {result.plan.strategyNotes.length > 0 && (
              <div className="space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--ck-text-soft)]">
                  Mulligan &amp; Sideboard Plan
                </div>
                <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-[var(--ck-text-muted)]">
                  {result.plan.strategyNotes.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Compact Grounded Decklist Preview */}
            <div className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-[var(--ck-border)] bg-[var(--ck-surface)] p-2">
              {result.deck.mainboard.map((entry) => {
                const card = getCardById(entry.cardId);
                if (!card) return null;
                return (
                  <div
                    key={card.id}
                    className="flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="truncate text-[var(--ck-text)]">
                      <strong className="mr-1.5 font-mono text-[var(--ck-gold)]">
                        {entry.qty}x
                      </strong>
                      {card.name}
                    </span>
                    <ManaPips manaCost={card.manaCost} size="xs" />
                  </div>
                );
              })}
              {result.deck.sideboard.length > 0 && (
                <>
                  <div className="pt-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--ck-text-soft)]">
                    Sideboard ({generatedStats.sideboardCount})
                  </div>
                  {result.deck.sideboard.map((entry) => {
                    const card = getCardById(entry.cardId);
                    if (!card) return null;
                    return (
                      <div
                        key={`sb-${card.id}`}
                        className="flex items-center justify-between gap-2 text-[11px] text-[var(--ck-text-muted)]"
                      >
                        <span className="truncate">
                          <strong className="mr-1.5 font-mono text-[var(--ck-gold)]">
                            {entry.qty}x
                          </strong>
                          {card.name}
                        </span>
                        <ManaPips manaCost={card.manaCost} size="xs" />
                      </div>
                    );
                  })}
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleSave}
              data-testid="ck-ai-save-btn"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--ck-gold)] px-3 py-2 text-xs font-bold text-[#1c1917] transition hover:brightness-110"
            >
              <BookmarkPlus className="h-4 w-4" />
              Save Deck to Library
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Layers,
  Moon,
  Sparkles,
  Sun,
  Swords,
  Upload,
} from 'lucide-react';
import {
  addCardToDeck,
  createBlankDeck,
  duplicateDeck,
  moveCardBetweenBoards,
  removeCardFromDeck,
  type CockatriceWorkspaceState,
  type DeckBoard,
  type DeckRecord,
} from '@/core/deck';
import {
  exportDeckToCod,
  exportDeckToDec,
  exportWorkspaceToJson,
  importDeckOrWorkspaceAuto,
} from '@/core/formats';
import { loadWorkspaceState, saveWorkspaceState } from '@/core/storage';
import {
  adjustCardCounter,
  adjustLife,
  createTabletopGame,
  drawCard,
  millTopCard,
  moveCardToZone,
  mulliganHand,
  playCardToBattlefield,
  shuffleLibrary,
  toggleTapCard,
  untapAllAndNextTurn,
  type TabletopState,
} from '@/core/tabletop';
import { attachCockatriceIntegrationProvider } from '@/nimi/decks-provider';
import {
  attachPassiveNimiLifecycle,
  type NimiShellElement,
  type RequireRuntimeFn,
} from '@/nimi/runtime';
import { AiStrategistDrawer } from './components/AiStrategistDrawer';
import { AnalyticsView } from './components/AnalyticsView';
import { CockatriceLogo } from './components/CockatriceLogo';
import { DeckBuilderView } from './components/DeckBuilderView';
import { TabletopView } from './components/TabletopView';

type StudioTab = 'deckbuilder' | 'analytics' | 'tabletop';

interface AppProps {
  readonly initialWorkspace?: CockatriceWorkspaceState;
  readonly requireRuntimeFn?: RequireRuntimeFn;
  readonly shell?: NimiShellElement | null;
}

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function slugifyFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/gu, '-')
      .replace(/^-+|-+$/gu, '') || 'cockatrice-deck'
  );
}

export default function App({
  initialWorkspace,
  requireRuntimeFn,
  shell,
}: AppProps) {
  const [workspace, setWorkspace] = useState<CockatriceWorkspaceState>(
    () => initialWorkspace ?? loadWorkspaceState(),
  );
  const [activeTab, setActiveTab] = useState<StudioTab>('deckbuilder');
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [themeOverride, setThemeOverride] = useState<'auto' | 'dark' | 'light'>('auto');

  const workspaceRef = useRef<CockatriceWorkspaceState>(workspace);
  workspaceRef.current = workspace;
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeDeck = useMemo(
    () =>
      workspace.decks.find((d) => d.id === workspace.activeDeckId) ??
      workspace.decks[0]!,
    [workspace],
  );

  // Tabletop state per deck ID so switching tabs preserves active goldfish session
  const [tabletopByDeckId, setTabletopByDeckId] = useState<
    Record<string, TabletopState>
  >(() => ({
    [activeDeck.id]: createTabletopGame(activeDeck),
  }));

  const activeTabletop = useMemo(() => {
    const existing = tabletopByDeckId[activeDeck.id];
    return existing ?? createTabletopGame(activeDeck);
  }, [tabletopByDeckId, activeDeck]);

  // Persist workspace to localStorage
  useEffect(() => {
    saveWorkspaceState(workspace);
  }, [workspace]);

  // Apply explicit theme override while respecting system preference on 'auto'
  useEffect(() => {
    const root = document.documentElement;
    if (themeOverride === 'auto') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', themeOverride);
    }
  }, [themeOverride]);

  // Passive Nimi v2 lifecycle & integration provider (never prompts on startup,
  // retains all local decks, sideboards, and active tabletop state on transient disconnect).
  useEffect(() => {
    const detachLifecycle = attachPassiveNimiLifecycle({
      shell,
    });
    const detachProvider = attachCockatriceIntegrationProvider({
      shell,
      store: {
        readState: () => workspaceRef.current,
      },
    });
    return () => {
      detachLifecycle();
      detachProvider();
    };
  }, [shell]);

  const showTransientNotice = useCallback((message: string) => {
    setNotice(message);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const updateActiveDeck = useCallback(
    (updater: (deck: DeckRecord) => DeckRecord) => {
      setWorkspace((prev) => ({
        ...prev,
        decks: prev.decks.map((d) =>
          d.id === prev.activeDeckId ? updater(d) : d,
        ),
      }));
    },
    [],
  );

  const updateActiveTabletop = useCallback(
    (updater: (state: TabletopState) => TabletopState) => {
      const deck =
        workspaceRef.current.decks.find(
          (d) => d.id === workspaceRef.current.activeDeckId,
        ) ?? workspaceRef.current.decks[0]!;
      setTabletopByDeckId((prev) => {
        const current = prev[deck.id] ?? createTabletopGame(deck);
        return {
          ...prev,
          [deck.id]: updater(current),
        };
      });
    },
    [],
  );

  const handleSelectDeck = (deckId: string) => {
    const found = workspace.decks.find((d) => d.id === deckId);
    if (!found) return;
    setWorkspace((prev) => ({ ...prev, activeDeckId: deckId }));
    setTabletopByDeckId((prev) =>
      prev[deckId] ? prev : { ...prev, [deckId]: createTabletopGame(found) },
    );
  };

  const handleCreateDeck = () => {
    const fresh = createBlankDeck({
      name: `New Brew #${workspace.decks.length + 1}`,
    });
    setWorkspace((prev) => ({
      ...prev,
      activeDeckId: fresh.id,
      decks: [fresh, ...prev.decks],
    }));
    setTabletopByDeckId((prev) => ({
      ...prev,
      [fresh.id]: createTabletopGame(fresh),
    }));
    showTransientNotice(`Created "${fresh.name}".`);
  };

  const handleDuplicateDeck = () => {
    const copy = duplicateDeck(activeDeck);
    setWorkspace((prev) => ({
      ...prev,
      activeDeckId: copy.id,
      decks: [copy, ...prev.decks],
    }));
    setTabletopByDeckId((prev) => ({
      ...prev,
      [copy.id]: createTabletopGame(copy),
    }));
    showTransientNotice(`Duplicated "${activeDeck.name}".`);
  };

  const handleDeleteDeck = (deckId: string) => {
    if (workspace.decks.length <= 1) return;
    setWorkspace((prev) => {
      const remaining = prev.decks.filter((d) => d.id !== deckId);
      const nextActive =
        prev.activeDeckId === deckId ? remaining[0]!.id : prev.activeDeckId;
      return {
        ...prev,
        activeDeckId: nextActive,
        decks: remaining,
      };
    });
    showTransientNotice('Deleted deck from local library.');
  };

  const handleSaveAiDeck = (deck: DeckRecord) => {
    setWorkspace((prev) => ({
      ...prev,
      activeDeckId: deck.id,
      decks: [deck, ...prev.decks],
    }));
    setTabletopByDeckId((prev) => ({
      ...prev,
      [deck.id]: createTabletopGame(deck),
    }));
    showTransientNotice(`Added AI deck "${deck.name}" to library.`);
  };

  const handleExportCod = () => {
    triggerDownload(
      `${slugifyFilename(activeDeck.name)}.cod`,
      exportDeckToCod(activeDeck),
      'application/xml;charset=utf-8',
    );
    setExportMenuOpen(false);
    showTransientNotice(`Exported ${activeDeck.name} as Cockatrice .cod XML.`);
  };

  const handleExportDec = () => {
    triggerDownload(
      `${slugifyFilename(activeDeck.name)}.dec`,
      exportDeckToDec(activeDeck),
      'text/plain;charset=utf-8',
    );
    setExportMenuOpen(false);
    showTransientNotice(`Exported ${activeDeck.name} as .dec decklist.`);
  };

  const handleExportJson = () => {
    triggerDownload(
      'cockatrice-library-backup.json',
      exportWorkspaceToJson(workspace),
      'application/json;charset=utf-8',
    );
    setExportMenuOpen(false);
    showTransientNotice('Downloaded full JSON library backup.');
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const text = await file.text();
    const outcome = importDeckOrWorkspaceAuto(text, file.name);
    if (outcome.kind === 'error') {
      showTransientNotice(`Import failed: ${outcome.error}`);
      return;
    }

    if (outcome.kind === 'workspace') {
      setWorkspace(outcome.workspace);
      const active =
        outcome.workspace.decks.find(
          (d) => d.id === outcome.workspace.activeDeckId,
        ) ?? outcome.workspace.decks[0]!;
      setTabletopByDeckId({ [active.id]: createTabletopGame(active) });
      showTransientNotice(
        `Restored ${outcome.workspace.decks.length} deck(s) from JSON backup.`,
      );
      return;
    }

    const imported = outcome.result.deck;
    setWorkspace((prev) => ({
      ...prev,
      activeDeckId: imported.id,
      decks: [imported, ...prev.decks],
    }));
    setTabletopByDeckId((prev) => ({
      ...prev,
      [imported.id]: createTabletopGame(imported),
    }));
    const skippedNote =
      outcome.result.unknownCards.length > 0
        ? ` (${outcome.result.unknownCards.length} non-pool card(s) skipped)`
        : '';
    showTransientNotice(
      `Imported "${imported.name}" (.${outcome.result.format})${skippedNote}.`,
    );
  };

  const cycleTheme = () => {
    setThemeOverride((prev) =>
      prev === 'auto' ? 'light' : prev === 'light' ? 'dark' : 'auto',
    );
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--ck-bg-deep)] text-[var(--ck-text)]">
      {/* Top Studio Header Bar — clean, zero permanent Nimi status bars or login cards */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--ck-border)] bg-[var(--ck-surface)] px-3.5 py-2">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <CockatriceLogo className="h-7 w-7 shrink-0" />
            <div className="leading-tight">
              <h1 className="text-sm font-extrabold tracking-tight text-[var(--ck-text)]">
                Cockatrice
              </h1>
              <div className="flex items-center gap-1.5 text-[10px] text-[var(--ck-text-soft)]">
                <span>TCG Deck &amp; Playmat Studio</span>
                <span>·</span>
                <span
                  data-testid="ck-deck-count"
                  className="font-mono font-bold text-[var(--ck-gold)]"
                >
                  {workspace.decks.length} decks
                </span>
              </div>
            </div>
          </div>

          {/* Primary Studio Navigation Tabs */}
          <nav
            aria-label="Cockatrice studio views"
            className="ml-1 inline-flex items-center rounded-lg border border-[var(--ck-border)] bg-[var(--ck-bg-deep)] p-0.5"
          >
            <button
              type="button"
              data-testid="ck-nav-deckbuilder"
              onClick={() => setActiveTab('deckbuilder')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'deckbuilder'
                  ? 'bg-[var(--ck-brand)] text-white shadow-xs'
                  : 'text-[var(--ck-text-muted)] hover:text-[var(--ck-text)]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Deck Editor
            </button>
            <button
              type="button"
              data-testid="ck-nav-analytics"
              onClick={() => setActiveTab('analytics')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'analytics'
                  ? 'bg-[var(--ck-brand)] text-white shadow-xs'
                  : 'text-[var(--ck-text-muted)] hover:text-[var(--ck-text)]'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Analytics
            </button>
            <button
              type="button"
              data-testid="ck-nav-tabletop"
              onClick={() => setActiveTab('tabletop')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'tabletop'
                  ? 'bg-[var(--ck-brand)] text-white shadow-xs'
                  : 'text-[var(--ck-text-muted)] hover:text-[var(--ck-text)]'
              }`}
            >
              <Swords className="h-3.5 w-3.5" />
              Tabletop
            </button>
          </nav>
        </div>

        {/* Right Toolbar Actions */}
        <div className="flex items-center gap-1.5">
          {notice && (
            <span
              role="status"
              className="hidden rounded-md border border-[var(--ck-gold)]/40 bg-[var(--ck-gold-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--ck-gold)] xl:inline-block"
            >
              {notice}
            </span>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".cod,.dec,.txt,.xml,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Import .cod XML, .dec decklist, or JSON backup"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--ck-text-muted)] transition hover:border-[var(--ck-gold)] hover:text-[var(--ck-text)]"
          >
            <Upload className="h-3.5 w-3.5" />
            Import
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setExportMenuOpen((v) => !v)}
              aria-expanded={exportMenuOpen}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--ck-text-muted)] transition hover:border-[var(--ck-gold)] hover:text-[var(--ck-text)]"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>

            {exportMenuOpen && (
              <div className="absolute right-0 z-30 mt-1.5 w-52 rounded-xl border border-[var(--ck-border-strong)] bg-[var(--ck-surface)] p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={handleExportCod}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[var(--ck-text)] hover:bg-[var(--ck-surface-hover)]"
                >
                  <FileCode2 className="h-3.5 w-3.5 text-[var(--ck-gold)]" />
                  Cockatrice XML (.cod)
                </button>
                <button
                  type="button"
                  onClick={handleExportDec}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[var(--ck-text)] hover:bg-[var(--ck-surface-hover)]"
                >
                  <FileText className="h-3.5 w-3.5 text-[var(--ck-gold)]" />
                  Plain-Text List (.dec)
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-[var(--ck-text)] hover:bg-[var(--ck-surface-hover)]"
                >
                  <FileJson className="h-3.5 w-3.5 text-[var(--ck-gold)]" />
                  Full Library Backup (.json)
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={cycleTheme}
            title={`Theme: ${themeOverride} (click to cycle)`}
            aria-label="Toggle color theme"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--ck-border-strong)] bg-[var(--ck-surface-subtle)] p-1.5 text-[var(--ck-text-muted)] hover:border-[var(--ck-gold)] hover:text-[var(--ck-text)]"
          >
            {themeOverride === 'light' ? (
              <Sun className="h-3.5 w-3.5 text-[var(--ck-gold)]" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            data-testid="ck-open-ai-btn"
            onClick={() => setAiDrawerOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--ck-gold)]/70 bg-[var(--ck-gold-soft)] px-3 py-1.5 text-xs font-bold text-[var(--ck-gold)] transition hover:bg-[var(--ck-gold)] hover:text-[#1c1917]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Strategist
          </button>
        </div>
      </header>

      {/* Main Studio Content */}
      <main className="min-h-0 flex-1 overflow-hidden">
        {activeTab === 'deckbuilder' && (
          <DeckBuilderView
            decks={workspace.decks}
            activeDeck={activeDeck}
            onSelectDeck={handleSelectDeck}
            onCreateDeck={handleCreateDeck}
            onDuplicateDeck={handleDuplicateDeck}
            onDeleteDeck={handleDeleteDeck}
            onUpdateDeckMeta={(patch) =>
              updateActiveDeck((deck) => ({
                ...deck,
                ...(patch.name !== undefined ? { name: patch.name } : {}),
                ...(patch.archetype !== undefined ? { archetype: patch.archetype } : {}),
                ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
                updatedAt: new Date().toISOString(),
              }))
            }
            onAddCard={(board: DeckBoard, cardId: string) =>
              updateActiveDeck((deck) => addCardToDeck(deck, board, cardId, 1))
            }
            onRemoveCard={(board: DeckBoard, cardId: string) =>
              updateActiveDeck((deck) => removeCardFromDeck(deck, board, cardId, 1))
            }
            onMoveCard={(from: DeckBoard, cardId: string) =>
              updateActiveDeck((deck) => moveCardBetweenBoards(deck, from, cardId, 1))
            }
            onExportCod={handleExportCod}
            onExportDec={handleExportDec}
          />
        )}

        {activeTab === 'analytics' && <AnalyticsView deck={activeDeck} />}

        {activeTab === 'tabletop' && (
          <TabletopView
            state={activeTabletop}
            onNewGame={() =>
              setTabletopByDeckId((prev) => ({
                ...prev,
                [activeDeck.id]: createTabletopGame(activeDeck),
              }))
            }
            onDraw={() => updateActiveTabletop((s) => drawCard(s, 1))}
            onMill={() => updateActiveTabletop((s) => millTopCard(s, 1))}
            onMulligan={() => updateActiveTabletop((s) => mulliganHand(s))}
            onShuffle={() => updateActiveTabletop((s) => shuffleLibrary(s))}
            onNextTurn={() => updateActiveTabletop((s) => untapAllAndNextTurn(s))}
            onAdjustLife={(delta) =>
              updateActiveTabletop((s) => adjustLife(s, delta))
            }
            onPlayCard={(instanceId, fromZone) =>
              updateActiveTabletop((s) =>
                playCardToBattlefield(s, instanceId, fromZone),
              )
            }
            onToggleTap={(instanceId) =>
              updateActiveTabletop((s) => toggleTapCard(s, instanceId))
            }
            onAdjustCounter={(instanceId, delta) =>
              updateActiveTabletop((s) =>
                adjustCardCounter(s, instanceId, delta),
              )
            }
            onMoveCard={(instanceId, fromZone, toZone) =>
              updateActiveTabletop((s) =>
                moveCardToZone(s, instanceId, fromZone, toZone),
              )
            }
          />
        )}
      </main>

      {/* On-Demand AI Deck Strategist Drawer */}
      <AiStrategistDrawer
        open={aiDrawerOpen}
        activeDeckName={activeDeck.name}
        existingDeckNames={workspace.decks.map((d) => d.name)}
        onClose={() => setAiDrawerOpen(false)}
        onSaveGeneratedDeck={handleSaveAiDeck}
        requireRuntimeFn={requireRuntimeFn}
      />
    </div>
  );
}

import {
  getNimiShell,
  requireNimiRuntime,
  waitForNimiShell,
  type NimiAppScope,
  type NimiRequireRuntimeResult,
  type NimiShellElement,
} from '@nimiplatform/app-shell';
import type {
  NimiAppIntegrationProvider,
  NimiIntegrationProviderOperation,
} from '@nimiplatform/sdk/app';
import {
  computeDeckStats,
  getDeckColorIdentity,
  type CockatriceWorkspaceState,
} from '@/core/deck';
import { exportDeckToCod } from '@/core/formats';
import { loadWorkspaceState } from '@/core/storage';

export const COCKATRICE_INTEGRATION_ID = 'io.github.nimiplatform.cockatrice.decks.v1';
export const COCKATRICE_INTEGRATION_DISPLAY_NAME = 'Cockatrice · TCG Decks';
export const DECKS_LIST_OP = 'decks.list';
export const DECKS_EXPORT_COD_OP = 'decks.export_cod';

export interface DecksListInput {
  readonly search?: string;
  readonly limit?: number;
}

export interface DecksListOutput {
  readonly totalDecks: number;
  readonly returnedDecks: number;
  readonly activeDeckId: string;
  readonly decks: readonly {
    readonly deckId: string;
    readonly name: string;
    readonly format: string;
    readonly archetype: string;
    readonly colors: readonly string[];
    readonly mainboardCount: number;
    readonly sideboardCount: number;
    readonly landCount: number;
    readonly averageCmc: number;
    readonly updatedAt: string;
  }[];
}

export interface DecksExportCodInput {
  readonly deckId?: string;
}

export interface DecksExportCodOutput {
  readonly deckId: string;
  readonly name: string;
  readonly format: string;
  readonly archetype: string;
  readonly mainboardCount: number;
  readonly sideboardCount: number;
  readonly codXml: string;
}

const DECKS_LIST_INPUT_SCHEMA = JSON.stringify({
  type: 'object',
  additionalProperties: false,
  properties: {
    search: { type: 'string', maxLength: 128 },
    limit: { type: 'integer', minimum: 1, maximum: 100 },
  },
});

const DECKS_LIST_OUTPUT_SCHEMA = JSON.stringify({
  type: 'object',
  additionalProperties: false,
  properties: {
    totalDecks: { type: 'integer' },
    returnedDecks: { type: 'integer' },
    activeDeckId: { type: 'string' },
    decks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          deckId: { type: 'string' },
          name: { type: 'string' },
          format: { type: 'string' },
          archetype: { type: 'string' },
          colors: { type: 'array', items: { type: 'string' } },
          mainboardCount: { type: 'integer' },
          sideboardCount: { type: 'integer' },
          landCount: { type: 'integer' },
          averageCmc: { type: 'number' },
          updatedAt: { type: 'string' },
        },
        required: [
          'deckId',
          'name',
          'format',
          'archetype',
          'colors',
          'mainboardCount',
          'sideboardCount',
          'landCount',
          'averageCmc',
          'updatedAt',
        ],
      },
    },
  },
  required: ['totalDecks', 'returnedDecks', 'activeDeckId', 'decks'],
});

const DECKS_EXPORT_COD_INPUT_SCHEMA = JSON.stringify({
  type: 'object',
  additionalProperties: false,
  properties: {
    deckId: { type: 'string', maxLength: 128 },
  },
});

const DECKS_EXPORT_COD_OUTPUT_SCHEMA = JSON.stringify({
  type: 'object',
  additionalProperties: false,
  properties: {
    deckId: { type: 'string' },
    name: { type: 'string' },
    format: { type: 'string' },
    archetype: { type: 'string' },
    mainboardCount: { type: 'integer' },
    sideboardCount: { type: 'integer' },
    codXml: { type: 'string' },
  },
  required: [
    'deckId',
    'name',
    'format',
    'archetype',
    'mainboardCount',
    'sideboardCount',
    'codXml',
  ],
});

export const COCKATRICE_INTEGRATION_OPERATIONS: readonly NimiIntegrationProviderOperation[] =
  Object.freeze([
    {
      name: DECKS_LIST_OP,
      displayName: 'List local Cockatrice decks',
      description:
        'Return local Cockatrice TCG decks with color identity, mainboard/sideboard counts, land count, and average mana curve.',
      inputSchemaJson: DECKS_LIST_INPUT_SCHEMA,
      outputSchemaJson: DECKS_LIST_OUTPUT_SCHEMA,
      effect: 'read',
      supportsCancel: false,
      retryPolicy: 'none',
    },
    {
      name: DECKS_EXPORT_COD_OP,
      displayName: 'Export a Cockatrice deck as .cod XML',
      description:
        'Export a local Cockatrice decklist in authentic Cockatrice XML v1 (.cod) format with mainboard and sideboard zones.',
      inputSchemaJson: DECKS_EXPORT_COD_INPUT_SCHEMA,
      outputSchemaJson: DECKS_EXPORT_COD_OUTPUT_SCHEMA,
      effect: 'read',
      supportsCancel: false,
      retryPolicy: 'none',
    },
  ]);

export interface CockatriceWorkspaceStoreAdapter {
  readonly readState: () => CockatriceWorkspaceState;
}

export function selectDecksListSnapshot(
  state: CockatriceWorkspaceState,
  filter: DecksListInput = {},
): DecksListOutput {
  const needle = filter.search?.trim().toLowerCase() ?? '';
  const limit =
    typeof filter.limit === 'number' && Number.isFinite(filter.limit) && filter.limit > 0
      ? Math.min(100, Math.floor(filter.limit))
      : 50;

  const summarized = state.decks.map((deck) => {
    const stats = computeDeckStats(deck);
    return {
      deckId: deck.id,
      name: deck.name,
      format: deck.format,
      archetype: deck.archetype,
      colors: getDeckColorIdentity(deck),
      mainboardCount: stats.mainboardCount,
      sideboardCount: stats.sideboardCount,
      landCount: stats.landCount,
      averageCmc: stats.averageCmc,
      updatedAt: deck.updatedAt,
    };
  });

  const matched = summarized.filter((entry) => {
    if (!needle) return true;
    const hay = `${entry.name} ${entry.archetype} ${entry.format} ${entry.deckId} ${entry.colors.join(' ')}`.toLowerCase();
    return hay.includes(needle);
  });

  const sliced = matched.slice(0, limit);
  return {
    totalDecks: matched.length,
    returnedDecks: sliced.length,
    activeDeckId: state.activeDeckId,
    decks: sliced,
  };
}

export function exportDeckCodSnapshot(
  state: CockatriceWorkspaceState,
  input: DecksExportCodInput = {},
): DecksExportCodOutput {
  const requestedId = input.deckId?.trim();
  const deck = requestedId
    ? state.decks.find((d) => d.id === requestedId)
    : (state.decks.find((d) => d.id === state.activeDeckId) ?? state.decks[0]);

  if (!deck) {
    throw new Error('COCKATRICE_DECK_NOT_FOUND');
  }

  const stats = computeDeckStats(deck);
  return {
    deckId: deck.id,
    name: deck.name,
    format: deck.format,
    archetype: deck.archetype,
    mainboardCount: stats.mainboardCount,
    sideboardCount: stats.sideboardCount,
    codXml: exportDeckToCod(deck),
  };
}

export function dispatchCockatriceIntegrationOperation(
  store: CockatriceWorkspaceStoreAdapter,
  operation: string,
  inputJson: string,
): unknown {
  let parsed: unknown = {};
  if (inputJson && inputJson.trim()) {
    try {
      parsed = JSON.parse(inputJson);
    } catch {
      throw new Error('COCKATRICE_INVALID_INPUT');
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('COCKATRICE_INVALID_INPUT');
  }
  const obj = parsed as Record<string, unknown>;

  if (operation === DECKS_LIST_OP) {
    return selectDecksListSnapshot(store.readState(), {
      search: typeof obj.search === 'string' ? obj.search : undefined,
      limit: typeof obj.limit === 'number' ? obj.limit : undefined,
    });
  }

  if (operation === DECKS_EXPORT_COD_OP) {
    return exportDeckCodSnapshot(store.readState(), {
      deckId: typeof obj.deckId === 'string' ? obj.deckId : undefined,
    });
  }

  throw new Error('COCKATRICE_UNSUPPORTED_OPERATION');
}

/**
 * Resolves the integration provider directly from `scope.client.integration`
 * without importing runtime code from `@nimiplatform/sdk`.
 */
export function resolveCockatriceIntegrationProvider(
  scope: NimiAppScope,
): NimiAppIntegrationProvider | null {
  const candidate = (
    scope.client as { integration?: Partial<NimiAppIntegrationProvider> }
  ).integration;
  if (
    candidate &&
    typeof candidate.registerProvider === 'function' &&
    typeof candidate.unregisterProvider === 'function' &&
    typeof candidate.pollProvider === 'function' &&
    typeof candidate.completeProvider === 'function'
  ) {
    return candidate as NimiAppIntegrationProvider;
  }
  return null;
}

/**
 * On-demand runtime check helper for integration setup, intentionally omitting `action`
 * because `NimiRequireRuntimeAction` does not declare an integration action.
 */
export async function requireCockatriceIntegrationRuntime(options: {
  readonly silent?: boolean;
  readonly signal?: AbortSignal;
} = {}): Promise<NimiRequireRuntimeResult> {
  return requireNimiRuntime({
    feature: 'Cockatrice Decks Integration',
    ...(options.silent !== undefined ? { silent: options.silent } : {}),
    ...(options.signal ? { signal: options.signal } : {}),
  });
}

export async function serveCockatriceIntegrationScope(
  provider: NimiAppIntegrationProvider,
  store: CockatriceWorkspaceStoreAdapter,
  signal: AbortSignal,
): Promise<void> {
  const target = await provider.registerProvider({
    integrationId: COCKATRICE_INTEGRATION_ID,
    displayName: COCKATRICE_INTEGRATION_DISPLAY_NAME,
    skill:
      'List local Cockatrice TCG decks with mana curve metadata and export authentic Cockatrice .cod XML decklists.',
    operations: [...COCKATRICE_INTEGRATION_OPERATIONS],
  });

  try {
    while (!signal.aborted) {
      let batch;
      try {
        batch = await provider.pollProvider({ waitMs: 25_000 });
      } catch {
        if (signal.aborted) break;
        await new Promise((resolve) => setTimeout(resolve, 1500));
        continue;
      }

      for (const call of batch.calls) {
        if (signal.aborted) return;
        let resultJson = '';
        let errorCode = '';
        try {
          if (call.targetRef !== target.targetRef) {
            throw new Error('COCKATRICE_TARGET_MISMATCH');
          }
          const payload = dispatchCockatriceIntegrationOperation(
            store,
            call.operation,
            call.inputJson,
          );
          resultJson = JSON.stringify(payload);
        } catch (cause) {
          resultJson = '';
          errorCode =
            cause instanceof Error && /^COCKATRICE_[A-Z_]+$/u.test(cause.message)
              ? cause.message
              : 'COCKATRICE_OPERATION_FAILED';
        }

        if (!signal.aborted) {
          await provider
            .completeProvider({
              callId: call.callId,
              resultJson,
              errorCode,
            })
            .catch(() => undefined);
        }
      }
    }
  } finally {
    await provider
      .unregisterProvider({ targetRef: target.targetRef })
      .catch(() => undefined);
  }
}

/**
 * Passively attaches to `<nimi-shell>` and registers `io.github.nimiplatform.cockatrice.decks.v1`
 * whenever a connected Runtime scope provides `scope.client.integration`.
 */
export function attachCockatriceIntegrationProvider(
  options: {
    readonly shell?: NimiShellElement | null;
    readonly store?: CockatriceWorkspaceStoreAdapter;
  } = {},
): () => void {
  const store: CockatriceWorkspaceStoreAdapter = options.store ?? {
    readState: () => loadWorkspaceState(),
  };

  let disposed = false;
  let activeController: AbortController | null = null;
  let activeScopeRef: NimiAppScope | null = null;
  let boundShell: NimiShellElement | null = null;

  const stopCurrent = (): void => {
    activeController?.abort();
    activeController = null;
    activeScopeRef = null;
  };

  const startForScope = (scope: NimiAppScope | null | undefined): void => {
    if (disposed) return;
    if (!scope || scope.signal.aborted) {
      stopCurrent();
      return;
    }
    if (activeScopeRef === scope) return;
    stopCurrent();

    const provider = resolveCockatriceIntegrationProvider(scope);
    if (!provider) return;

    const controller = new AbortController();
    activeController = controller;
    activeScopeRef = scope;

    const onScopeAbort = () => controller.abort();
    scope.signal.addEventListener('abort', onScopeAbort, { once: true });

    void serveCockatriceIntegrationScope(provider, store, controller.signal)
      .catch(() => {
        // Provider unavailable or integration.provide not active on this session.
      })
      .finally(() => {
        scope.signal.removeEventListener('abort', onScopeAbort);
        if (activeController === controller) {
          activeController = null;
          activeScopeRef = null;
        }
      });
  };

  const onScopeChange = (event: Event): void => {
    const detail = (event as CustomEvent<{ scope?: NimiAppScope | null }>).detail;
    startForScope(detail?.scope ?? null);
  };

  const onDisconnected = (): void => {
    stopCurrent();
  };

  const onRevoked = (): void => {
    stopCurrent();
  };

  const bind = (shell: NimiShellElement): void => {
    if (disposed || boundShell === shell) return;
    boundShell = shell;
    shell.addEventListener('nimi:scope-change', onScopeChange);
    shell.addEventListener('nimi:disconnected', onDisconnected);
    shell.addEventListener('nimi:revoked', onRevoked);
    startForScope(shell.scope);
  };

  const immediate = options.shell ?? getNimiShell();
  if (immediate) {
    bind(immediate);
  } else if (typeof document !== 'undefined') {
    void waitForNimiShell({ timeoutMs: 15_000 })
      .then((shell) => bind(shell))
      .catch(() => undefined);
  }

  return () => {
    disposed = true;
    stopCurrent();
    if (boundShell) {
      boundShell.removeEventListener('nimi:scope-change', onScopeChange);
      boundShell.removeEventListener('nimi:disconnected', onDisconnected);
      boundShell.removeEventListener('nimi:revoked', onRevoked);
      boundShell = null;
    }
  };
}

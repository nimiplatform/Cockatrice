import { describe, expect, it, vi } from 'vitest';
import type { NimiAppIntegrationProvider } from '@nimiplatform/sdk/app';
import { createInitialWorkspaceState } from '@/core/presets';
import {
  COCKATRICE_INTEGRATION_ID,
  COCKATRICE_INTEGRATION_OPERATIONS,
  DECKS_EXPORT_COD_OP,
  DECKS_LIST_OP,
  dispatchCockatriceIntegrationOperation,
  serveCockatriceIntegrationScope,
} from './decks-provider';

describe('Cockatrice cross-app integration provider (cockatrice.decks.v1)', () => {
  it('declares strict read-only operation contracts with retryPolicy none and supportsCancel false', () => {
    expect(COCKATRICE_INTEGRATION_ID).toBe(
      'io.github.nimiplatform.cockatrice.decks.v1',
    );
    expect(COCKATRICE_INTEGRATION_OPERATIONS).toHaveLength(2);
    for (const op of COCKATRICE_INTEGRATION_OPERATIONS) {
      expect(op.effect).toBe('read');
      expect(op.retryPolicy).toBe('none');
      expect(op.supportsCancel).toBe(false);
    }
  });

  it('lists decks with search/limit and exports authentic .cod XML', () => {
    const workspace = createInitialWorkspaceState();
    const store = { readState: () => workspace };

    const all = dispatchCockatriceIntegrationOperation(
      store,
      DECKS_LIST_OP,
      '{}',
    ) as { totalDecks: number; returnedDecks: number; decks: { name: string }[] };
    expect(all.totalDecks).toBe(3);
    expect(all.returnedDecks).toBe(3);

    const filtered = dispatchCockatriceIntegrationOperation(
      store,
      DECKS_LIST_OP,
      JSON.stringify({ search: 'shadow', limit: 2 }),
    ) as { totalDecks: number; decks: { name: string }[] };
    expect(filtered.totalDecks).toBe(1);
    expect(filtered.decks[0]!.name).toBe('Shadow Reanimator');

    const exported = dispatchCockatriceIntegrationOperation(
      store,
      DECKS_EXPORT_COD_OP,
      JSON.stringify({ deckId: 'preset-ember-wild-aggro' }),
    ) as { name: string; mainboardCount: number; codXml: string };
    expect(exported.name).toBe('Ember Wild Aggro');
    expect(exported.mainboardCount).toBe(60);
    expect(exported.codXml).toContain('<cockatrice_deck version="1">');
    expect(exported.codXml).toContain('Emberclaw Behemoth');
  });

  it('registers, polls, completes calls, and unregisters cleanly on abort', async () => {
    const workspace = createInitialWorkspaceState();
    const controller = new AbortController();
    let pollCount = 0;

    const completeProvider = vi.fn().mockImplementation(async () => {
      controller.abort();
      return {};
    });
    const unregisterProvider = vi.fn().mockResolvedValue({});
    const registerProvider = vi.fn().mockResolvedValue({
      targetRef: 'target-ck-1',
    });
    const pollProvider = vi.fn().mockImplementation(async () => {
      pollCount += 1;
      if (pollCount === 1) {
        return {
          calls: [
            {
              callId: 'call-1',
              targetRef: 'target-ck-1',
              operation: DECKS_EXPORT_COD_OP,
              inputJson: '{}',
            },
          ],
        };
      }
      return { calls: [] };
    });

    const provider = {
      registerProvider,
      pollProvider,
      completeProvider,
      unregisterProvider,
    } as unknown as NimiAppIntegrationProvider;

    await serveCockatriceIntegrationScope(
      provider,
      { readState: () => workspace },
      controller.signal,
    );

    expect(registerProvider).toHaveBeenCalledWith(
      expect.objectContaining({
        integrationId: COCKATRICE_INTEGRATION_ID,
      }),
    );
    expect(completeProvider).toHaveBeenCalledTimes(1);
    const completionArg = completeProvider.mock.calls[0]![0] as {
      callId: string;
      resultJson: string;
      errorCode: string;
    };
    expect(completionArg.callId).toBe('call-1');
    expect(completionArg.errorCode).toBe('');
    expect(completionArg.resultJson).toContain('<cockatrice_deck version=\\"1\\">');
    expect(unregisterProvider).toHaveBeenCalledWith({ targetRef: 'target-ck-1' });
  });
});

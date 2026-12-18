import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  NimiAppScope,
  NimiRequireRuntimeResult,
  NimiShellElement,
} from '@nimiplatform/app-shell';
import App from './App';
import { createInitialWorkspaceState } from './core/presets';

const SAMPLE_AI_DECK_RESPONSE = JSON.stringify({
  deckName: 'Tide-Shadow Midrange Brew',
  archetype: 'Tide / Shadow Midrange',
  strategyNotes: [
    'Keep 2-3 land openers with Chrono Sift or Dusk Whisperer.',
    'Board in Counterflux Ward against control.',
    'Board in Soul-Vault Lantern against graveyard decks.',
  ],
  mainboard: [
    { cardName: 'Sunken Catacomb', qty: 4 },
    { cardName: 'Azure Isle', qty: 10 },
    { cardName: 'Obsidian Fen', qty: 10 },
    { cardName: 'Dusk Whisperer', qty: 4 },
    { cardName: 'Wavecaster Adept', qty: 4 },
    { cardName: 'Tideveil Assassin', qty: 4 },
    { cardName: 'Crypt Broker', qty: 4 },
    { cardName: 'Abyssal Thoughtreaver', qty: 3 },
    { cardName: 'Tempest Drake', qty: 3 },
    { cardName: 'Soul Siphon', qty: 4 },
    { cardName: 'Aether Snare', qty: 4 },
    { cardName: 'Chrono Sift', qty: 4 },
    { cardName: 'Mind Fracture', qty: 2 },
  ],
  sideboard: [
    { cardName: 'Counterflux Ward', qty: 4 },
    { cardName: 'Soul-Vault Lantern', qty: 3 },
    { cardName: 'Tidal Recall', qty: 4 },
    { cardName: 'Veil of Torment', qty: 4 },
  ],
});

describe('Cockatrice Studio UI & Nimi v2 non-intrusive contract', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('opens immediately in guest-preview mode without calling requireNimiRuntime or mounting model pills', () => {
    const requireRuntimeFn = vi.fn();
    render(
      <App
        initialWorkspace={createInitialWorkspaceState()}
        requireRuntimeFn={requireRuntimeFn}
      />,
    );

    expect(requireRuntimeFn).not.toHaveBeenCalled();
    expect(screen.getByTestId('ck-deck-count')).toHaveTextContent('3 decks');
    expect(screen.getByTestId('ck-nav-deckbuilder')).toBeInTheDocument();
    expect(screen.getByTestId('ck-nav-analytics')).toBeInTheDocument();
    expect(screen.getByTestId('ck-nav-tabletop')).toBeInTheDocument();
    expect(screen.queryByTestId('ck-ai-drawer')).not.toBeInTheDocument();
    expect(document.querySelector('nimi-model-pill')).toBeNull();
  });

  it('generates an AI deck via strategist drawer and saves it to library, incrementing ck-deck-count', async () => {
    const user = userEvent.setup();
    const controller = new AbortController();
    const fakeScope = {
      signal: controller.signal,
      client: {
        ai: {
          text: {
            streamTurn: vi.fn().mockResolvedValue({
              cancel: vi.fn().mockResolvedValue(undefined),
              async *[Symbol.asyncIterator]() {
                yield {
                  type: 'delta',
                  text: `\`\`\`json\n${SAMPLE_AI_DECK_RESPONSE}\n\`\`\``,
                };
                yield { type: 'completed' };
              },
            }),
          },
        },
      },
    } as unknown as NimiAppScope;

    const requireRuntimeFn = vi.fn().mockResolvedValue({
      ok: true,
      scope: fakeScope,
    } satisfies NimiRequireRuntimeResult);

    render(
      <App
        initialWorkspace={createInitialWorkspaceState()}
        requireRuntimeFn={requireRuntimeFn}
      />,
    );

    await user.click(screen.getByTestId('ck-open-ai-btn'));
    const drawer = screen.getByTestId('ck-ai-drawer');
    expect(drawer).toBeInTheDocument();
    expect(
      drawer.querySelector('nimi-model-pill[slot-id="deck_strategist"]'),
    ).not.toBeNull();

    await user.click(screen.getByTestId('ck-ai-sample-btn'));
    expect(screen.getByTestId('ck-ai-input')).toHaveValue(
      'Build a tight 60-card Tide/Shadow Midrange deck from the card pool with balanced 2-3 mana curve, 24 lands, and 3 mulligan/sideboard tips',
    );

    await user.click(screen.getByTestId('ck-ai-generate-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('ck-ai-save-btn')).toBeInTheDocument();
    });

    await user.click(screen.getByTestId('ck-ai-save-btn'));
    expect(screen.getByTestId('ck-deck-count')).toHaveTextContent('4 decks');
    expect(screen.getByDisplayValue('Tide-Shadow Midrange Brew')).toBeInTheDocument();
  });

  it('surfaces ck-ai-error cleanly when AI returns invalid JSON', async () => {
    const user = userEvent.setup();
    const controller = new AbortController();
    const fakeScope = {
      signal: controller.signal,
      client: {
        ai: {
          text: {
            streamTurn: vi.fn().mockResolvedValue({
              cancel: vi.fn().mockResolvedValue(undefined),
              async *[Symbol.asyncIterator]() {
                yield { type: 'delta', text: 'Unstructured commentary without JSON' };
                yield { type: 'completed' };
              },
            }),
          },
        },
      },
    } as unknown as NimiAppScope;

    const requireRuntimeFn = vi.fn().mockResolvedValue({
      ok: true,
      scope: fakeScope,
    } satisfies NimiRequireRuntimeResult);

    render(
      <App
        initialWorkspace={createInitialWorkspaceState()}
        requireRuntimeFn={requireRuntimeFn}
      />,
    );

    await user.click(screen.getByTestId('ck-open-ai-btn'));
    await user.click(screen.getByTestId('ck-ai-sample-btn'));
    await user.click(screen.getByTestId('ck-ai-generate-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('ck-ai-error')).toBeInTheDocument();
    });
  });

  it('navigates Analytics and Tabletop views and retains local decks & tabletop state across transient disconnect', async () => {
    const user = userEvent.setup();
    const fakeShell = document.createElement('div') as unknown as NimiShellElement;

    render(
      <App
        initialWorkspace={createInitialWorkspaceState()}
        shell={fakeShell}
      />,
    );

    // Check Analytics view renders SVG charts and Hypergeometric table
    await user.click(screen.getByTestId('ck-nav-analytics'));
    expect(
      screen.getByRole('img', { name: 'Mana Curve Bar Chart' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Color Pip Distribution Pie Chart' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Exact Hypergeometric Draw Probability Table/i),
    ).toBeInTheDocument();

    // Switch to Tabletop playmat, adjust life & play a card & tap it
    await user.click(screen.getByTestId('ck-nav-tabletop'));
    expect(screen.getByTestId('ck-tabletop-life')).toHaveTextContent('20');
    await user.click(screen.getByRole('button', { name: 'Lose 5 life' }));
    expect(screen.getByTestId('ck-tabletop-life')).toHaveTextContent('15');

    const playButtons = screen.getAllByRole('button', { name: /^Play$/i });
    await user.click(playButtons[0]!);
    const permanent = document.querySelector('[data-tapped="false"]') as HTMLElement;
    expect(permanent).not.toBeNull();
    await user.click(permanent);
    expect(document.querySelector('[data-tapped="true"]')).not.toBeNull();

    // Fire transient disconnect on `<nimi-shell>` (`retained: true`)
    act(() => {
      fakeShell.dispatchEvent(
        new CustomEvent('nimi:scope-change', {
          detail: { scope: null, retained: true, reason: 'transient-disconnect' },
        }),
      );
    });

    // Verify deck count AND active tabletop game state (life 15 + tapped permanent) stay intact
    expect(screen.getByTestId('ck-deck-count')).toHaveTextContent('3 decks');
    expect(screen.getByTestId('ck-tabletop-life')).toHaveTextContent('15');
    expect(document.querySelector('[data-tapped="true"]')).not.toBeNull();
  });
});

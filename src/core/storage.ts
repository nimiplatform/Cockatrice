import { resolveCardFromPool } from './cards';
import {
  normalizeDeckEntries,
  type CockatriceWorkspaceState,
  type DeckEntry,
  type DeckRecord,
} from './deck';
import { createInitialWorkspaceState } from './presets';

export const WORKSPACE_STORAGE_KEY = 'cockatrice.nimi.workspace.v1';

function isValidDeckRecord(raw: unknown): raw is DeckRecord {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const rec = raw as Record<string, unknown>;
  return (
    typeof rec.id === 'string' &&
    rec.id.trim().length > 0 &&
    typeof rec.name === 'string' &&
    Array.isArray(rec.mainboard) &&
    Array.isArray(rec.sideboard)
  );
}

function sanitizeEntries(raw: readonly unknown[]): readonly DeckEntry[] {
  const cleaned: DeckEntry[] = [];
  for (const row of raw) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const item = row as Record<string, unknown>;
    const card =
      typeof item.cardId === 'string' ? resolveCardFromPool(item.cardId) : undefined;
    const qty = Number(item.qty ?? 0);
    if (card && Number.isFinite(qty) && qty > 0) {
      cleaned.push({ cardId: card.id, qty });
    }
  }
  return normalizeDeckEntries(cleaned);
}

export function loadWorkspaceState(storage?: Storage): CockatriceWorkspaceState {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) {
    return createInitialWorkspaceState();
  }

  try {
    const raw = target.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return createInitialWorkspaceState();
    const parsed = JSON.parse(raw) as Partial<CockatriceWorkspaceState> | null;
    if (!parsed || !Array.isArray(parsed.decks) || parsed.decks.length === 0) {
      return createInitialWorkspaceState();
    }

    const decks: DeckRecord[] = [];
    for (const candidate of parsed.decks) {
      if (!isValidDeckRecord(candidate)) continue;
      decks.push({
        id: candidate.id,
        name: candidate.name.trim() || 'Untitled Deck',
        format: typeof candidate.format === 'string' ? candidate.format : 'Standard 60',
        archetype: typeof candidate.archetype === 'string' ? candidate.archetype : 'Custom',
        notes: typeof candidate.notes === 'string' ? candidate.notes : '',
        mainboard: sanitizeEntries(candidate.mainboard),
        sideboard: sanitizeEntries(candidate.sideboard),
        createdAt:
          typeof candidate.createdAt === 'string'
            ? candidate.createdAt
            : new Date().toISOString(),
        updatedAt:
          typeof candidate.updatedAt === 'string'
            ? candidate.updatedAt
            : new Date().toISOString(),
      });
    }

    if (decks.length === 0) return createInitialWorkspaceState();
    const activeDeckId =
      typeof parsed.activeDeckId === 'string' &&
      decks.some((d) => d.id === parsed.activeDeckId)
        ? parsed.activeDeckId
        : decks[0]!.id;

    return {
      version: 1,
      activeDeckId,
      decks,
    };
  } catch {
    return createInitialWorkspaceState();
  }
}

export function saveWorkspaceState(
  state: CockatriceWorkspaceState,
  storage?: Storage,
): void {
  const target =
    storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!target) return;
  try {
    target.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly in restricted contexts.
  }
}

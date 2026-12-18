import { getCardById, resolveCardFromPool } from './cards';
import {
  createDeckId,
  normalizeDeckEntries,
  type CockatriceWorkspaceState,
  type DeckEntry,
  type DeckRecord,
} from './deck';

function escapeXml(value: string): string {
  return value
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;')
    .replace(/'/gu, '&apos;');
}

function unescapeXml(value: string): string {
  return value
    .replace(/&lt;/gu, '<')
    .replace(/&gt;/gu, '>')
    .replace(/&quot;/gu, '"')
    .replace(/&apos;/gu, "'")
    .replace(/&amp;/gu, '&');
}

function readTagText(xml: string, tagName: string): string {
  const regex = new RegExp(`<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'iu');
  const match = regex.exec(xml);
  return match?.[1] ? unescapeXml(match[1].trim()) : '';
}

function readXmlAttr(attrText: string, attrName: string): string {
  const regex = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'iu');
  const match = regex.exec(attrText);
  return unescapeXml((match?.[1] ?? match?.[2] ?? '').trim());
}

/**
 * Exports a deck in authentic Cockatrice `.cod` XML v1 format
 * (`<cockatrice_deck version="1">`, `<zone name="main">`, `<zone name="side">`).
 */
export function exportDeckToCod(deck: DeckRecord): string {
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<cockatrice_deck version="1">',
    `    <deckname>${escapeXml(deck.name)}</deckname>`,
    `    <format>${escapeXml(deck.format)}</format>`,
    `    <comments>${escapeXml(deck.notes || deck.archetype)}</comments>`,
  ];

  lines.push('    <zone name="main">');
  for (const entry of deck.mainboard) {
    const card = getCardById(entry.cardId);
    if (!card || entry.qty <= 0) continue;
    lines.push(
      `        <card number="${entry.qty}" name="${escapeXml(card.name)}"/>`,
    );
  }
  lines.push('    </zone>');

  lines.push('    <zone name="side">');
  for (const entry of deck.sideboard) {
    const card = getCardById(entry.cardId);
    if (!card || entry.qty <= 0) continue;
    lines.push(
      `        <card number="${entry.qty}" name="${escapeXml(card.name)}"/>`,
    );
  }
  lines.push('    </zone>');

  lines.push('</cockatrice_deck>');
  return `${lines.join('\n')}\n`;
}

export interface DeckImportResult {
  readonly ok: true;
  readonly deck: DeckRecord;
  readonly format: 'cod' | 'dec' | 'json';
  readonly unknownCards: readonly string[];
}

export interface DeckImportFailure {
  readonly ok: false;
  readonly error: string;
}

/**
 * Imports an authentic Cockatrice `.cod` XML decklist.
 */
export function importDeckFromCod(
  xmlText: string,
  fallbackName = 'Imported Cockatrice Deck',
): DeckImportResult | DeckImportFailure {
  const trimmed = xmlText.trim();
  if (!trimmed || !/<cockatrice_deck\b/iu.test(trimmed)) {
    return {
      ok: false,
      error: 'Invalid Cockatrice .cod XML: missing <cockatrice_deck> root element.',
    };
  }

  const deckName = readTagText(trimmed, 'deckname') || fallbackName;
  const gameFormat = readTagText(trimmed, 'format') || 'Standard 60';
  const comments = readTagText(trimmed, 'comments');

  const mainEntries: DeckEntry[] = [];
  const sideEntries: DeckEntry[] = [];
  const unknownCards: string[] = [];

  const zoneRegex = /<zone\b([^>]*)>([\s\S]*?)<\/zone>/giu;
  let zoneMatch: RegExpExecArray | null;
  while ((zoneMatch = zoneRegex.exec(trimmed)) !== null) {
    const zoneName = readXmlAttr(zoneMatch[1] ?? '', 'name').toLowerCase();
    const body = zoneMatch[2] ?? '';
    const isSide = zoneName === 'side' || zoneName === 'sideboard';
    const target = isSide ? sideEntries : mainEntries;

    const cardRegex = /<card\b([^>]*)\/?>/giu;
    let cardMatch: RegExpExecArray | null;
    while ((cardMatch = cardRegex.exec(body)) !== null) {
      const attrs = cardMatch[1] ?? '';
      const qtyRaw = Number.parseInt(readXmlAttr(attrs, 'number') || '1', 10);
      const qty = Number.isFinite(qtyRaw) && qtyRaw > 0 ? qtyRaw : 1;
      const cardName = readXmlAttr(attrs, 'name');
      if (!cardName) continue;

      const resolved = resolveCardFromPool(cardName);
      if (!resolved) {
        unknownCards.push(cardName);
        continue;
      }
      target.push({ cardId: resolved.id, qty });
    }
  }

  const normalizedMain = normalizeDeckEntries(mainEntries);
  const normalizedSide = normalizeDeckEntries(sideEntries);

  if (normalizedMain.length === 0 && normalizedSide.length === 0) {
    return {
      ok: false,
      error:
        unknownCards.length > 0
          ? `No cards from this .cod file matched the local card pool (${unknownCards.slice(0, 4).join(', ')}).`
          : 'No <card> entries found inside the .cod XML file.',
    };
  }

  const now = new Date().toISOString();
  return {
    ok: true,
    format: 'cod',
    unknownCards,
    deck: {
      id: createDeckId('cod'),
      name: deckName,
      format: gameFormat,
      archetype: 'Imported (.cod)',
      notes: comments,
      mainboard: normalizedMain,
      sideboard: normalizedSide,
      createdAt: now,
      updatedAt: now,
    },
  };
}

/**
 * Exports a deck in standard plain-text `.dec` format (with `SB:` prefix for sideboard lines).
 */
export function exportDeckToDec(deck: DeckRecord): string {
  const lines: string[] = [
    `// Name: ${deck.name}`,
    `// Format: ${deck.format}`,
  ];
  if (deck.archetype) {
    lines.push(`// Archetype: ${deck.archetype}`);
  }
  lines.push('');

  for (const entry of deck.mainboard) {
    const card = getCardById(entry.cardId);
    if (!card || entry.qty <= 0) continue;
    lines.push(`${entry.qty} ${card.name}`);
  }

  if (deck.sideboard.length > 0) {
    lines.push('');
    lines.push('// Sideboard');
    for (const entry of deck.sideboard) {
      const card = getCardById(entry.cardId);
      if (!card || entry.qty <= 0) continue;
      lines.push(`SB: ${entry.qty} ${card.name}`);
    }
  }

  return `${lines.join('\n')}\n`;
}

/**
 * Imports plain-text `.dec` / `.txt` decklists supporting `4 Card Name`,
 * `4x Card Name`, `SB: 2 Card Name`, and `Sideboard` headers.
 */
export function importDeckFromDec(
  plainText: string,
  fallbackName = 'Imported Plain-Text Deck',
): DeckImportResult | DeckImportFailure {
  const rawLines = plainText.split(/\r?\n/u);
  let name = fallbackName;
  let format = 'Standard 60';
  let archetype = 'Imported (.dec)';
  let inSideboardSection = false;

  const mainEntries: DeckEntry[] = [];
  const sideEntries: DeckEntry[] = [];
  const unknownCards: string[] = [];

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (/^\/\/\s*name\s*:\s*(.+)$/iu.test(line)) {
      name = line.replace(/^\/\/\s*name\s*:\s*/iu, '').trim() || name;
      continue;
    }
    if (/^\/\/\s*format\s*:\s*(.+)$/iu.test(line)) {
      format = line.replace(/^\/\/\s*format\s*:\s*/iu, '').trim() || format;
      continue;
    }
    if (/^\/\/\s*archetype\s*:\s*(.+)$/iu.test(line)) {
      archetype = line.replace(/^\/\/\s*archetype\s*:\s*/iu, '').trim() || archetype;
      continue;
    }
    if (/^(?:\/\/\s*)?sideboard\s*:?$/iu.test(line)) {
      inSideboardSection = true;
      continue;
    }
    if (/^(?:\/\/\s*)?(?:main|mainboard|maindeck)\s*:?$/iu.test(line)) {
      inSideboardSection = false;
      continue;
    }
    if (line.startsWith('//') || line.startsWith('#')) {
      continue;
    }

    let working = line;
    let isSide = inSideboardSection;
    if (/^sb:\s*/iu.test(working)) {
      isSide = true;
      working = working.replace(/^sb:\s*/iu, '').trim();
    }

    const match = /^(\d+)\s*x?\s+(.+)$/iu.exec(working);
    if (!match) continue;

    const qty = Number.parseInt(match[1] ?? '1', 10);
    // Strip optional set/collector annotations like "(SET) 123"
    const cardName = (match[2] ?? '').replace(/\s*\([A-Z0-9]{2,5}\)\s*\d*\s*$/u, '').trim();
    if (!cardName || !Number.isFinite(qty) || qty <= 0) continue;

    const resolved = resolveCardFromPool(cardName);
    if (!resolved) {
      unknownCards.push(cardName);
      continue;
    }

    if (isSide) {
      sideEntries.push({ cardId: resolved.id, qty });
    } else {
      mainEntries.push({ cardId: resolved.id, qty });
    }
  }

  const normalizedMain = normalizeDeckEntries(mainEntries);
  const normalizedSide = normalizeDeckEntries(sideEntries);

  if (normalizedMain.length === 0 && normalizedSide.length === 0) {
    return {
      ok: false,
      error:
        unknownCards.length > 0
          ? `No cards in this .dec file matched the local card pool (${unknownCards.slice(0, 4).join(', ')}).`
          : 'Could not parse any valid card lines from the .dec decklist.',
    };
  }

  const now = new Date().toISOString();
  return {
    ok: true,
    format: 'dec',
    unknownCards,
    deck: {
      id: createDeckId('dec'),
      name,
      format,
      archetype,
      notes: '',
      mainboard: normalizedMain,
      sideboard: normalizedSide,
      createdAt: now,
      updatedAt: now,
    },
  };
}

export function exportWorkspaceToJson(workspace: CockatriceWorkspaceState): string {
  return `${JSON.stringify(workspace, null, 2)}\n`;
}

export function importWorkspaceFromJson(
  jsonText: string,
):
  | { readonly ok: true; readonly workspace: CockatriceWorkspaceState }
  | { readonly ok: false; readonly error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: 'Malformed JSON backup file.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Expected a JSON object workspace backup.' };
  }

  const obj = parsed as Record<string, unknown>;
  const rawDecks = Array.isArray(obj.decks)
    ? obj.decks
    : Array.isArray(obj.mainboard)
      ? [obj]
      : null;

  if (!rawDecks || rawDecks.length === 0) {
    return { ok: false, error: 'JSON backup does not contain any valid decks.' };
  }

  const now = new Date().toISOString();
  const validDecks: DeckRecord[] = [];
  for (const item of rawDecks) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const rec = item as Record<string, unknown>;
    const mainRaw = Array.isArray(rec.mainboard) ? rec.mainboard : [];
    const sideRaw = Array.isArray(rec.sideboard) ? rec.sideboard : [];

    const parseBoard = (rows: unknown[]): readonly DeckEntry[] => {
      const list: DeckEntry[] = [];
      for (const row of rows) {
        if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
        const r = row as Record<string, unknown>;
        const key =
          typeof r.cardId === 'string'
            ? r.cardId
            : typeof r.cardName === 'string'
              ? r.cardName
              : typeof r.name === 'string'
                ? r.name
                : '';
        const card = resolveCardFromPool(key);
        const qty = Number(r.qty ?? r.number ?? r.count ?? 0);
        if (card && Number.isFinite(qty) && qty > 0) {
          list.push({ cardId: card.id, qty });
        }
      }
      return normalizeDeckEntries(list);
    };

    const mainboard = parseBoard(mainRaw);
    const sideboard = parseBoard(sideRaw);
    const name =
      typeof rec.name === 'string' && rec.name.trim()
        ? rec.name.trim()
        : `Imported Deck ${validDecks.length + 1}`;
    const id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim()
        : createDeckId('json');

    validDecks.push({
      id,
      name,
      format:
        typeof rec.format === 'string' && rec.format.trim()
          ? rec.format.trim()
          : 'Standard 60',
      archetype:
        typeof rec.archetype === 'string' && rec.archetype.trim()
          ? rec.archetype.trim()
          : 'Imported (JSON)',
      notes: typeof rec.notes === 'string' ? rec.notes : '',
      mainboard,
      sideboard,
      createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : now,
      updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : now,
    });
  }

  if (validDecks.length === 0) {
    return { ok: false, error: 'No usable decks were found in the JSON backup.' };
  }

  const activeDeckId =
    typeof obj.activeDeckId === 'string' &&
    validDecks.some((d) => d.id === obj.activeDeckId)
      ? obj.activeDeckId
      : validDecks[0]!.id;

  return {
    ok: true,
    workspace: {
      version: 1,
      activeDeckId,
      decks: validDecks,
    },
  };
}

export function importDeckOrWorkspaceAuto(
  rawText: string,
  filename = '',
):
  | { readonly kind: 'deck'; readonly result: DeckImportResult }
  | { readonly kind: 'workspace'; readonly workspace: CockatriceWorkspaceState }
  | { readonly kind: 'error'; readonly error: string } {
  const trimmed = rawText.trim();
  const baseName = filename.replace(/\.(cod|dec|txt|xml|json)$/iu, '').trim() || 'Imported Deck';

  if (trimmed.startsWith('<') || /\.cod$/iu.test(filename) || /\.xml$/iu.test(filename)) {
    const parsed = importDeckFromCod(trimmed, baseName);
    return parsed.ok
      ? { kind: 'deck', result: parsed }
      : { kind: 'error', error: parsed.error };
  }

  if (trimmed.startsWith('{') || /\.json$/iu.test(filename)) {
    const parsed = importWorkspaceFromJson(trimmed);
    if (!parsed.ok) return { kind: 'error', error: parsed.error };
    if (parsed.workspace.decks.length === 1 && !/"decks"\s*:/u.test(trimmed)) {
      return {
        kind: 'deck',
        result: {
          ok: true,
          format: 'json',
          deck: parsed.workspace.decks[0]!,
          unknownCards: [],
        },
      };
    }
    return { kind: 'workspace', workspace: parsed.workspace };
  }

  const parsed = importDeckFromDec(trimmed, baseName);
  return parsed.ok
    ? { kind: 'deck', result: parsed }
    : { kind: 'error', error: parsed.error };
}

import { describe, expect, it } from 'vitest';
import { countBoardCards } from './deck';
import {
  exportDeckToCod,
  exportDeckToDec,
  exportWorkspaceToJson,
  importDeckFromCod,
  importDeckFromDec,
  importDeckOrWorkspaceAuto,
  importWorkspaceFromJson,
} from './formats';
import { createInitialWorkspaceState, PRESET_DECKS } from './presets';

describe('Cockatrice .cod XML, .dec plain-text & JSON backup formats', () => {
  it('roundtrips authentic Cockatrice .cod XML preserving mainboard, sideboard, and metadata', () => {
    const source = {
      ...PRESET_DECKS[0]!,
      name: 'Azorius & Tempo <Control>',
    };

    const xml = exportDeckToCod(source);
    expect(xml).toContain('<cockatrice_deck version="1">');
    expect(xml).toContain('<deckname>Azorius &amp; Tempo &lt;Control&gt;</deckname>');
    expect(xml).toContain('<zone name="main">');
    expect(xml).toContain('<zone name="side">');

    const imported = importDeckFromCod(xml);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;

    expect(imported.deck.name).toBe('Azorius & Tempo <Control>');
    expect(imported.deck.format).toBe('Standard 60');
    expect(countBoardCards(imported.deck.mainboard)).toBe(60);
    expect(countBoardCards(imported.deck.sideboard)).toBe(15);
    expect(imported.deck.mainboard).toEqual(source.mainboard);
    expect(imported.deck.sideboard).toEqual(source.sideboard);
    expect(imported.unknownCards).toEqual([]);
  });

  it('roundtrips plain-text .dec format with SB: sideboard entries and section headers', () => {
    const source = PRESET_DECKS[1]!;
    const dec = exportDeckToDec(source);
    expect(dec).toContain('4 Cinder Bolt');
    expect(dec).toContain('SB: 3 Pyroclasm Wave');

    const imported = importDeckFromDec(dec);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;

    expect(imported.deck.name).toBe(source.name);
    expect(countBoardCards(imported.deck.mainboard)).toBe(60);
    expect(countBoardCards(imported.deck.sideboard)).toBe(15);
    expect(imported.deck.mainboard).toEqual(source.mainboard);
    expect(imported.deck.sideboard).toEqual(source.sideboard);
  });

  it('parses alternate .dec syntax with Nx and Sideboard: header while tracking unknown cards', () => {
    const text = [
      '4x Dusk Whisperer',
      '4x Obsidian Fen',
      '2 Imaginary Unreleased Dragon',
      '',
      'Sideboard:',
      '3x Soul-Vault Lantern',
    ].join('\n');

    const imported = importDeckFromDec(text, 'Quick Brew');
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;

    expect(imported.deck.name).toBe('Quick Brew');
    expect(countBoardCards(imported.deck.mainboard)).toBe(8);
    expect(countBoardCards(imported.deck.sideboard)).toBe(3);
    expect(imported.unknownCards).toEqual(['Imaginary Unreleased Dragon']);
  });

  it('roundtrips full JSON library workspace backup via auto-detector', () => {
    const ws = createInitialWorkspaceState();
    const json = exportWorkspaceToJson(ws);

    const direct = importWorkspaceFromJson(json);
    expect(direct.ok).toBe(true);
    if (!direct.ok) return;
    expect(direct.workspace.decks).toHaveLength(3);
    expect(direct.workspace.activeDeckId).toBe(ws.activeDeckId);

    const auto = importDeckOrWorkspaceAuto(json, 'backup.json');
    expect(auto.kind).toBe('workspace');
  });

  it('fails closed on invalid XML or empty .dec inputs', () => {
    expect(importDeckFromCod('<not_cockatrice/>').ok).toBe(false);
    expect(importDeckFromDec('// only comments here').ok).toBe(false);
    expect(importWorkspaceFromJson('{bad json').ok).toBe(false);
  });
});

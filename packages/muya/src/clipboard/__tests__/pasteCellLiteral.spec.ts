// @vitest-environment happy-dom

import type Content from '../../block/base/content';
import type Table from '../../block/gfm/table';
import type { Muya } from '../../muya';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Muya as MuyaClass } from '../../muya';
import { SelectionDirection, SelectionType } from '../../selection/types';

// muyajs trims pasted table-cell text and normalizes CRLF to LF before folding
// newlines into `<br/>`. A table cell takes the paste literally, so a stray
// `\r` would otherwise survive verbatim — the ideal place to pin both fixes.

vi.mock('../../utils/prism/index', () => ({
    default: {},
    walkTokens: () => null,
    loadedLanguages: new Set(),
    transformAliasToOrigin: (s: string) => s,
    loadLanguage: () => Promise.resolve([]),
    search: () => [],
}));

vi.mock('../../utils/paste', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../../utils/paste')>();
    return { ...actual, normalizePastedHTML: async (html: string) => html };
});

const bootedHosts: HTMLElement[] = [];
let hadVersion = false;
let originalVersion: string | undefined;

beforeEach(() => {
    hadVersion = 'MUYA_VERSION' in window;
    originalVersion = window.MUYA_VERSION;
    window.MUYA_VERSION = 'test';
});

afterEach(() => {
    while (bootedHosts.length)
        bootedHosts.pop()!.remove();
    if (hadVersion)
        window.MUYA_VERSION = originalVersion as string;
    else
        delete (window as Partial<Window>).MUYA_VERSION;
});

function bootMuya(markdown: string): Muya {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const muya = new MuyaClass(host, { markdown } as ConstructorParameters<typeof MuyaClass>[1]);
    muya.init();
    bootedHosts.push(muya.domNode);
    return muya;
}

function firstCellContent(muya: Muya): Content {
    // The first content leaf of a table-first document is the first header cell.
    return muya.editor.scrollPage!.firstContentInDescendant()!;
}

function stubSelection(muya: Muya, block: Content, start: number, end: number) {
    const path = block.path;
    muya.editor.selection.getTextSelection = () => ({
        anchor: { offset: start, block, path },
        focus: { offset: end, block, path },
        isCollapsed: start === end,
        isSelectionInSameBlock: true,
        direction: SelectionDirection.FORWARD,

    });
}

function pasteEvent(text: string, html = '') {
    return {
        preventDefault() {},
        stopPropagation() {},
        clipboardData: {
            getData: (t: string) => (t === 'text/plain' ? text : t === 'text/html' ? html : ''),
            files: [],
            items: [],
        },
    } as unknown as ClipboardEvent;
}

async function pasteInto(muya: Muya, block: Content, start: number, end: number, text: string) {
    stubSelection(muya, block, start, end);
    await muya.editor.clipboard.pasteHandler(pasteEvent(text), text, '');
    await new Promise(r => setTimeout(r, 40));
}

describe('paste — table cell takes text literally (muyajs parity)', () => {
    it('trims surrounding whitespace from a normal cell paste', async () => {
        const muya = bootMuya('| a1 | b1 |\n| --- | --- |\n| a2 | b2 |\n');
        const cell = firstCellContent(muya); // header cell 'a1'
        await pasteInto(muya, cell, 0, cell.text.length, '  hi  ');
        expect(cell.text).toBe('hi');
    });

    it('normalizes CRLF to LF so no stray carriage return survives', async () => {
        const muya = bootMuya('| a1 | b1 |\n| --- | --- |\n| a2 | b2 |\n');
        const cell = firstCellContent(muya);
        await pasteInto(muya, cell, 0, cell.text.length, 'x\r\ny');
        // newlines fold to <br/>; the carriage return must be gone, not kept.
        expect(cell.text).toBe('x<br/>y');
    });
});

function tableOf(muya: Muya): Table {
    return firstCellContent(muya).closestBlock('table') as Table;
}

function tableValues(muya: Muya): string[][] {
    return tableOf(muya).getState().children.map(row => row.children.map(cell => cell.text));
}

describe('external spreadsheet matrix paste (#4)', () => {
    const initial = '| a | b |\n| --- | --- |\n| c | d |\n';

    it('fills a reversed frozen rectangle from its top-left and grows the table for Calc HTML', async () => {
        const muya = bootMuya(initial);
        const table = tableOf(muya);
        muya.setSelection({
            kind: SelectionType.TABLE,
            tablePath: table.path,
            anchor: { row: 1, column: 0 },
            focus: { row: 0, column: 0 },
        });
        const html = '<html><body><table><tr><td>Status</td></tr><tr><td>Open</td></tr><tr><td></td></tr><tr><td>Done</td></tr></table></body></html>';
        await muya.editor.clipboard.pasteHandler(pasteEvent('Status\nOpen\n\nDone\n', html));
        muya.flush();
        expect(tableValues(muya)).toEqual([['Status', 'b'], ['Open', 'd'], ['', ''], ['Done', '']]);
        expect(muya.editor.selection.table.hasSelection).toBe(false);
        muya.undo();
        muya.flush();
        expect(tableValues(muya)).toEqual([['a', 'b'], ['c', 'd']]);
        muya.redo();
        muya.flush();
        expect(tableValues(muya)).toEqual([['Status', 'b'], ['Open', 'd'], ['', ''], ['Done', '']]);
    });

    it('pastes TSV at a cell caret, retaining blanks, pipes, quoted line breaks and adjacent cells', async () => {
        const muya = bootMuya(initial);
        const cell = tableOf(muya).cellAt(0, 1)!.firstContentInDescendant()!;
        cell.setCursor(0, 0, true);
        await muya.editor.clipboard.pasteHandler(pasteEvent('x|y\t"line 1\nline 2"\r\n\tlast\r\n'));
        muya.flush();
        const expected = [['a', 'x|y', 'line 1<br/>line 2'], ['c', '', 'last']];
        expect(tableValues(muya)).toEqual(expected);
        const reopened = bootMuya(muya.getMarkdown());
        expect(tableValues(reopened)).toEqual(expected);
    });

    it('pastes a single HTML cell as a replacement without touching its neighbours', async () => {
        const muya = bootMuya(initial);
        const cell = firstCellContent(muya);
        cell.setCursor(0, 0, true);
        await muya.editor.clipboard.pasteHandler(pasteEvent('Hello', '<table><tr><td>Hello</td></tr></table>'));
        muya.flush();
        expect(tableValues(muya)).toEqual([['Hello', 'b'], ['c', 'd']]);
    });
});

describe('explicit cell selection paste', () => {
    it('preserves a plain multiline paste in a single selected cell', async () => {
        const muya = bootMuya('| a | b |\n| --- | --- |\n| c | d |\n');
        const table = tableOf(muya);
        muya.editor.selection.table.selectSingleCell(table.cellAt(0, 0)!);
        await muya.editor.clipboard.pasteHandler(pasteEvent('line1\nline2'));
        muya.flush();
        expect(tableValues(muya)).toEqual([['line1<br/>line2', 'b'], ['c', 'd']]);
    });
});

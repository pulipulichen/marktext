import type Table from '../block/gfm/table';
import type TableBodyCell from '../block/gfm/table/cell';
import type Clipboard from './index';
import { SelectionType } from '../selection/types';

interface ITablePasteTarget {
    table: Table;
    row: number;
    column: number;
    rectangle: boolean;
    multipleCells: boolean;
}

export function getTablePasteTarget(clipboard: Clipboard): ITablePasteTarget | null {
    if (clipboard.selection.table?.hasSelection) {
        const selection = clipboard.selection.getSelection();
        if (selection?.kind !== SelectionType.TABLE)
            return null;
        const { table, range } = selection.context;
        return {
            table,
            row: range.startRow,
            column: range.startColumn,
            rectangle: true,
            multipleCells: range.startRow !== range.endRow || range.startColumn !== range.endColumn,
        };
    }

    const selection = clipboard.selection.getTextSelection();
    if (!selection?.isSelectionInSameBlock || selection.anchor.block.blockName !== 'table.cell.content')
        return null;
    const cell = selection.anchor.block.closestBlock('table.cell') as TableBodyCell | null;
    return cell ? { table: cell.table, row: cell.rowOffset, column: cell.columnOffset, rectangle: false, multipleCells: false } : null;
}

function cellText(cell: HTMLTableCellElement): string {
    for (const element of cell.querySelectorAll('script, style'))
        element.remove();
    for (const br of cell.querySelectorAll('br'))
        br.replaceWith(cell.ownerDocument.createTextNode('\n'));
    return (cell.textContent ?? '').trim();
}

export function htmlTableMatrix(html: string): string[][] | null {
    if (!/<table\b/i.test(html))
        return null;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const tables = doc.querySelectorAll('table');
    if (tables.length !== 1)
        return null;
    const matrix: string[][] = [];
    for (const [r, row] of Array.from(tables[0].rows).entries()) {
        matrix[r] ??= [];
        let c = 0;
        for (const cell of Array.from(row.cells)) {
            while (matrix[r][c] !== undefined)
                c++;
            const remainingRows = tables[0].rows.length - r;
            const rowSpan = cell.rowSpan === 0 ? remainingRows : Math.min(cell.rowSpan || 1, remainingRows);
            const colSpan = Math.max(1, cell.colSpan || 1);
            for (let y = r; y < r + rowSpan; y++) {
                matrix[y] ??= [];
                for (let x = c; x < c + colSpan; x++)
                    matrix[y][x] = y === r && x === c ? cellText(cell) : '';
            }
            c += colSpan;
        }
    }
    return matrix.some(row => row.length > 0) ? matrix.map(row => Array.from(row, value => value ?? '')) : null;
}

// TSV quoting permits literal tabs, line breaks and escaped double quotes within a cell.
export function tsvMatrix(text: string): string[][] {
    text = text.replace(/\r\n?/g, '\n');
    const rows: string[][] = [];
    let row: string[] = [];
    let field = '';
    let quoted = false;
    let fieldStarted = false;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (quoted) {
            if (char === '"' && text[i + 1] === '"') {
                field += '"';
                i++;
            }
            else if (char === '"' && (i + 1 === text.length || text[i + 1] === '\t' || text[i + 1] === '\n')) {
                quoted = false;
            }
            else {
                field += char;
            }
        }
        else if (!fieldStarted && char === '"') {
            quoted = true;
            fieldStarted = true;
        }
        else if (char === '\t' || char === '\n') {
            row.push(field);
            field = '';
            fieldStarted = false;
            if (char === '\n') {
                rows.push(row);
                row = [];
            }
        }
        else {
            field += char;
            fieldStarted = true;
        }
    }
    // A final record separator is not an extra source row; trailing empty fields are.
    if (row.length || fieldStarted || !text.endsWith('\n')) {
        row.push(field);
        rows.push(row);
    }
    return rows;
}

export function applyTableMatrix(clipboard: Clipboard, target: ITablePasteTarget, matrix: string[][]): void {
    const { table, row, column } = target;
    const { muya } = clipboard;
    if (!muya.isBlockInDocument(table) || matrix.length === 0)
        return;

    const width = matrix.reduce((max, cells) => Math.max(max, cells.length), 0);
    if (width === 0)
        return;

    // One transaction preserves both the document and original selection for undo.
    muya.transact(() => {
        while (table.columnCount < column + width)
            table.insertColumn(table.columnCount);
        while (table.rowCount < row + matrix.length)
            table.insertRow(table.rowCount);

        for (const [r, cells] of matrix.entries()) {
            for (const [c, value] of cells.entries()) {
                const content = table.cellAt(row + r, column + c)?.firstChild;
                if (content?.isContent()) {
                    content.text = value.replace(/\r\n?|\n/g, '<br/>');
                    content.update();
                }
            }
        }

        clipboard.selection.table.clear();
        const first = table.cellAt(row, column)?.firstChild;
        if (first?.isContent())
            first.setCursor(first.text.length, first.text.length, true);
    });
}

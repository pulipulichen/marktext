// @vitest-environment happy-dom

import type Content from '../../block/base/content';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Muya } from '../../muya';
import { resolveEndpoint } from '../dom';

// Regression (#5239): a browser reports a child index, not a character offset,
// when the caret is anchored to an element.

const hosts: HTMLElement[] = [];
let originalVersion: string | undefined;
let hadVersion = false;

beforeEach(() => {
    hadVersion = 'MUYA_VERSION' in window;
    originalVersion = window.MUYA_VERSION;
    window.MUYA_VERSION = 'test';
});

afterEach(() => {
    while (hosts.length)
        hosts.pop()!.remove();
    document.getSelection()?.removeAllRanges();
    if (hadVersion)
        window.MUYA_VERSION = originalVersion as string;
    else
        delete (window as Partial<Window>).MUYA_VERSION;
});

function bootMuya(markdown: string): Muya {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const muya = new Muya(host, { markdown } as ConstructorParameters<typeof Muya>[1]);
    muya.init();
    hosts.push(muya.domNode);
    return muya;
}

function firstContent(muya: Muya): Content {
    return muya.editor.scrollPage!.firstContentInDescendant()!;
}

describe('resolveEndpoint — element-anchored caret', () => {
    it('maps a child index to a text offset after a trailing `<br>`', () => {
        const content = firstContent(bootMuya('foo\n'));
        content.domNode!.innerHTML = 'foo\n<br>';

        const resolved = resolveEndpoint(content.domNode!, 1);

        expect(resolved?.offset).toBe(4);
        expect(resolved?.block).toBe(content);
    });

    it.each(['![](Attachments/example.png)', '![alt](<Attachments/my image.png>)', '![alt](my%20image.png)'])('maps both sides of a rendered image to complete source boundaries: %s', (raw) => {
        const muya = bootMuya(raw);
        const content = firstContent(muya);
        const wrapper = document.createElement('span');
        wrapper.className = 'mu-inline-image';
        wrapper.dataset.raw = raw;
        const container = document.createElement('span');
        container.className = 'mu-image-container';
        const img = document.createElement('img');
        container.append(img);
        wrapper.append(container);
        content.domNode!.replaceChildren(wrapper);

        expect(resolveEndpoint(container, 0)?.offset).toBe(0);
        expect(resolveEndpoint(container, 1)?.offset).toBe(raw.length);
        expect(resolveEndpoint(content.domNode!, 1)?.offset).toBe(raw.length);

        const range = document.createRange();
        range.setStart(container, 1);
        range.collapse(true);
        document.getSelection()!.removeAllRanges();
        document.getSelection()!.addRange(range);
        muya.editor.activeContentBlock = content;
        expect(content.getCursor()?.start.offset).toBe(raw.length);
        content.enterHandler({
            key: 'Enter',
            shiftKey: false,
            preventDefault: vi.fn(),
            stopPropagation: vi.fn(),
        } as unknown as KeyboardEvent);
        muya.flush();
        expect(muya.getState().map(state => state.name)).toEqual(['paragraph', 'paragraph']);
        expect(firstContent(muya).text).toBe(raw);
    });

    it('still reads a text-node endpoint as a character offset', () => {
        const content = firstContent(bootMuya('foo\n'));
        content.domNode!.innerHTML = '<span class="mu-plain-text">foo</span>';
        const textNode = content.domNode!.firstChild!.firstChild!;

        const resolved = resolveEndpoint(textNode, 2);

        expect(resolved?.offset).toBe(2);
    });
});

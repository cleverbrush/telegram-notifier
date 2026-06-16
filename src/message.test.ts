import { describe, expect, it } from 'vitest';
import { escapeHtml, formatPrReadyMessage } from './message.js';

describe('escapeHtml', () => {
    it('escapes text and attribute-sensitive characters', () => {
        expect(escapeHtml('<xpenser> "ready" & done')).toBe(
            '&lt;xpenser&gt; &quot;ready&quot; &amp; done'
        );
    });
});

describe('formatPrReadyMessage', () => {
    it('formats a concise Telegram HTML notification', () => {
        const message = formatPrReadyMessage({
            project: 'xpenser',
            prUrl: 'https://github.com/cleverbrush/xpenser/pull/7',
            environmentUrl: 'https://xpenser-pr-007.cleverbrush.com',
            summary: 'Added Telegram PR notifications.'
        });

        expect(message).toContain('<b>PR ready: xpenser</b>');
        expect(message).toContain(
            '<a href="https://github.com/cleverbrush/xpenser/pull/7">Pull request</a>'
        );
        expect(message).toContain(
            '<a href="https://xpenser-pr-007.cleverbrush.com">Environment</a>'
        );
        expect(message).toContain('Added Telegram PR notifications.');
    });

    it('escapes user-supplied fields', () => {
        const message = formatPrReadyMessage({
            project: '<project>',
            prUrl: 'https://example.com/pull?x=1&y=2',
            environmentUrl: 'https://example.com/env?name="preview"',
            summary: 'Changed <auth> & notifications'
        });

        expect(message).toContain('PR ready: &lt;project&gt;');
        expect(message).toContain('Changed &lt;auth&gt; &amp; notifications');
        expect(message).toContain(
            '<a href="https://example.com/pull?x=1&amp;y=2">Pull request</a>'
        );
        expect(message).toContain(
            '<a href="https://example.com/env?name=&quot;preview&quot;">Environment</a>'
        );
    });
});

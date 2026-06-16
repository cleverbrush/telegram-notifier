import type { PrReadyBody } from './contracts.js';

const htmlEscapes: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
};

export function escapeHtml(value: string): string {
    return value.replace(
        /[&<>"']/g,
        (character) => htmlEscapes[character] ?? character
    );
}

export function formatPrReadyMessage(notification: PrReadyBody): string {
    const project = escapeHtml(notification.project);
    const summary = escapeHtml(notification.summary);
    const prUrl = escapeHtml(notification.prUrl);
    const environmentUrl = escapeHtml(notification.environmentUrl);

    return [
        `<b>PR ready: ${project}</b>`,
        summary,
        `<a href="${prUrl}">Pull request</a>`,
        `<a href="${environmentUrl}">Environment</a>`
    ].join('\n');
}

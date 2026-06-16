import { consoleSink, createLogger, type Logger } from '@cleverbrush/log';
import type { Server } from '@cleverbrush/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Config } from './config.js';
import type { PrReadyBody } from './contracts.js';
import { buildServer, type PrReadyNotifier } from './server.js';

const config: Config = {
    nodeEnv: 'test',
    server: { host: '127.0.0.1', port: 0 },
    telegram: {
        botToken: 'telegram-token',
        chatId: '-1001234567890'
    },
    apiToken: 'x'.repeat(32),
    logLevel: 'fatal'
};

describe('notification server', () => {
    let logger: Logger;
    let server: Server;
    let notifier: PrReadyNotifier;
    let baseUrl: string;

    beforeEach(async () => {
        logger = createLogger({
            minimumLevel: 'fatal',
            sinks: [consoleSink({ theme: 'none' })]
        });
        notifier = {
            sendPrReady: vi.fn().mockResolvedValue({ messageId: 42 })
        };
        server = await buildServer(config, logger, notifier).listen(
            0,
            '127.0.0.1'
        );
        const address = server.address;
        if (!address) {
            throw new Error('server did not bind to a local address');
        }
        baseUrl = `http://${address.host}:${address.port}`;
    });

    afterEach(async () => {
        await server?.close();
        await logger?.dispose();
    });

    it('allows health checks without notification auth', async () => {
        const response = await fetch(`${baseUrl}/health`);

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ ok: true });
    });

    it('sends a notification for an authenticated PR-ready request', async () => {
        const body: PrReadyBody = {
            project: 'xpenser',
            prUrl: 'https://github.com/cleverbrush/xpenser/pull/7',
            environmentUrl: 'https://xpenser-pr-007.cleverbrush.com',
            summary: 'Added Telegram PR notifications.'
        };

        const response = await fetch(`${baseUrl}/v1/pr-ready`, {
            method: 'POST',
            headers: {
                authorization: `Bearer ${config.apiToken}`,
                'content-type': 'application/json'
            },
            body: JSON.stringify(body)
        });

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ ok: true, messageId: 42 });
        expect(notifier.sendPrReady).toHaveBeenCalledWith(body);
    });

    it('rejects missing bearer auth', async () => {
        const response = await fetch(`${baseUrl}/v1/pr-ready`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({})
        });

        expect(response.status).toBe(401);
        expect(notifier.sendPrReady).not.toHaveBeenCalled();
    });

    it('rejects invalid request bodies before sending Telegram messages', async () => {
        const response = await fetch(`${baseUrl}/v1/pr-ready`, {
            method: 'POST',
            headers: {
                authorization: `Bearer ${config.apiToken}`,
                'content-type': 'application/json'
            },
            body: JSON.stringify({
                project: 'xpenser',
                prUrl: 'not-a-url',
                environmentUrl: 'https://xpenser-pr-007.cleverbrush.com',
                summary: 'Added Telegram PR notifications.'
            })
        });

        expect(response.status).toBe(400);
        expect(notifier.sendPrReady).not.toHaveBeenCalled();
    });

    it('returns server errors when Telegram sending fails', async () => {
        vi.mocked(notifier.sendPrReady).mockRejectedValueOnce(
            new Error('Telegram API failed')
        );

        const response = await fetch(`${baseUrl}/v1/pr-ready`, {
            method: 'POST',
            headers: {
                authorization: `Bearer ${config.apiToken}`,
                'content-type': 'application/json'
            },
            body: JSON.stringify({
                project: 'xpenser',
                prUrl: 'https://github.com/cleverbrush/xpenser/pull/7',
                environmentUrl: 'https://xpenser-pr-007.cleverbrush.com',
                summary: 'Added Telegram PR notifications.'
            })
        });

        expect(response.status).toBe(500);
    });
});

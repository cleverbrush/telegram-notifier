import { describe, expect, it } from 'vitest';
import { loadConfig } from './config.js';

const validSource = {
    PR_NOTIFICATION_TELEGRAM_BOT_TOKEN: 'telegram-token',
    PR_NOTIFICATION_TELEGRAM_CHAT_ID: '-1001234567890',
    PR_NOTIFICATION_API_TOKEN: 'x'.repeat(32)
};

describe('loadConfig', () => {
    it('parses defaults and required notification secrets', () => {
        const config = loadConfig(validSource);

        expect(config.nodeEnv).toBe('production');
        expect(config.server).toEqual({ host: '127.0.0.1', port: 8787 });
        expect(config.telegram).toEqual({
            botToken: 'telegram-token',
            chatId: '-1001234567890'
        });
        expect(config.apiToken).toBe('x'.repeat(32));
        expect(config.logLevel).toBe('information');
    });

    it('coerces server port and accepts configured log level', () => {
        const config = loadConfig({
            ...validSource,
            NODE_ENV: 'development',
            HOST: 'localhost',
            PORT: '9001',
            LOG_LEVEL: 'debug'
        });

        expect(config.nodeEnv).toBe('development');
        expect(config.server).toEqual({ host: 'localhost', port: 9001 });
        expect(config.logLevel).toBe('debug');
    });

    it('rejects a short API token', () => {
        expect(() =>
            loadConfig({
                ...validSource,
                PR_NOTIFICATION_API_TOKEN: 'too-short'
            })
        ).toThrow(/PR_NOTIFICATION_API_TOKEN/);
    });

    it('requires Telegram credentials', () => {
        expect(() =>
            loadConfig({
                PR_NOTIFICATION_API_TOKEN: 'x'.repeat(32)
            })
        ).toThrow(/PR_NOTIFICATION_TELEGRAM_BOT_TOKEN/);
    });
});

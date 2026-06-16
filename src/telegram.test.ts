import { consoleSink, createLogger } from '@cleverbrush/log';
import type TelegramBot from 'node-telegram-bot-api';
import { describe, expect, it, vi } from 'vitest';
import { type TelegramMessageSender, TelegramPrNotifier } from './telegram.js';

describe('TelegramPrNotifier', () => {
    it('sends formatted HTML to the configured chat', async () => {
        const logger = createLogger({
            minimumLevel: 'fatal',
            sinks: [consoleSink({ theme: 'none' })]
        });
        const sender: TelegramMessageSender = {
            sendMessage: vi.fn().mockResolvedValue({
                message_id: 77
            } as TelegramBot.Message)
        };
        const notifier = new TelegramPrNotifier(sender, '-100123', logger);

        await expect(
            notifier.sendPrReady({
                project: 'xpenser',
                prUrl: 'https://github.com/cleverbrush/xpenser/pull/7',
                environmentUrl: 'https://xpenser-pr-007.cleverbrush.com',
                summary: 'Added Telegram PR notifications.'
            })
        ).resolves.toEqual({ messageId: 77 });

        expect(sender.sendMessage).toHaveBeenCalledWith(
            '-100123',
            expect.stringContaining('<b>PR ready: xpenser</b>'),
            {
                parse_mode: 'HTML',
                disable_web_page_preview: true
            }
        );
        await logger.dispose();
    });

    it('surfaces Telegram API failures', async () => {
        const sender: TelegramMessageSender = {
            sendMessage: vi.fn().mockRejectedValue(new Error('Telegram failed'))
        };
        const notifier = new TelegramPrNotifier(sender, '-100123');

        await expect(
            notifier.sendPrReady({
                project: 'xpenser',
                prUrl: 'https://github.com/cleverbrush/xpenser/pull/7',
                environmentUrl: 'https://xpenser-pr-007.cleverbrush.com',
                summary: 'Added Telegram PR notifications.'
            })
        ).rejects.toThrow('Telegram failed');
    });
});

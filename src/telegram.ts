import type { Logger } from '@cleverbrush/log';
import type TelegramBot from 'node-telegram-bot-api';
import type { PrReadyBody } from './contracts.js';
import { formatPrReadyMessage } from './message.js';

export interface TelegramMessageSender {
    sendMessage(
        chatId: TelegramBot.ChatId,
        text: string,
        options?: TelegramBot.SendMessageOptions
    ): Promise<TelegramBot.Message>;
}

export class TelegramPrNotifier {
    readonly #bot: TelegramMessageSender;
    readonly #chatId: TelegramBot.ChatId;
    readonly #logger: Logger | undefined;

    constructor(
        bot: TelegramMessageSender,
        chatId: TelegramBot.ChatId,
        logger?: Logger
    ) {
        this.#bot = bot;
        this.#chatId = chatId;
        this.#logger = logger;
    }

    async sendPrReady(
        notification: PrReadyBody
    ): Promise<{ messageId: number }> {
        this.#logger?.debug('Sending PR ready notification for {Project}', {
            Project: notification.project
        });
        const message = await this.#bot.sendMessage(
            this.#chatId,
            formatPrReadyMessage(notification),
            { parse_mode: 'HTML', disable_web_page_preview: true }
        );

        return { messageId: message.message_id };
    }
}

import {
    consoleSink,
    createLogger,
    hostnameEnricher,
    type Logger,
    processIdEnricher
} from '@cleverbrush/log';
import { otelLogSink, traceEnricher } from '@cleverbrush/otel';
import TelegramBot from 'node-telegram-bot-api';
import { loadConfig } from './config.js';
import { ServiceListening, ShutdownSignalReceived } from './log-templates.js';
import { buildServer } from './server.js';
import { TelegramPrNotifier } from './telegram.js';
import { otel } from './telemetry.js';

let logger: Logger | undefined;
let server:
    | Awaited<ReturnType<ReturnType<typeof buildServer>['listen']>>
    | undefined;
let shuttingDown = false;

function toError(error: unknown): Error {
    return error instanceof Error ? error : new Error(String(error));
}

async function shutdown(signal: string, exitCode = 0) {
    if (shuttingDown) {
        return;
    }

    shuttingDown = true;
    logger?.info(ShutdownSignalReceived, { Signal: signal });
    try {
        await server?.close();
    } finally {
        await logger?.dispose();
        await otel.shutdown();
        process.exit(exitCode);
    }
}

async function main() {
    const config = loadConfig();
    logger = createLogger({
        minimumLevel: config.logLevel,
        sinks: [consoleSink({ theme: 'dark' }), otelLogSink()],
        enrichers: [hostnameEnricher(), processIdEnricher(), traceEnricher()],
        handleProcessExit: true
    });

    const bot = new TelegramBot(config.telegram.botToken, { polling: false });
    const notifier = new TelegramPrNotifier(
        bot,
        config.telegram.chatId,
        logger
    );
    server = await buildServer(config, logger, notifier).listen(
        config.server.port,
        config.server.host
    );

    logger.info(ServiceListening, {
        Host: config.server.host,
        Port: config.server.port
    });
}

process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
});
process.on('SIGINT', () => {
    void shutdown('SIGINT');
});

main().catch(async (error) => {
    const err = toError(error);
    if (logger) {
        logger.fatal(err, 'telegram PR notifier fatal startup error', {});
    } else {
        console.error('[telegram-pr-notifier] fatal startup error:', err);
    }
    await shutdown('startup-failure', 1);
});

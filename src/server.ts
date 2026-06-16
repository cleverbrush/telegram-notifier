import { timingSafeEqual } from 'node:crypto';
import type { Logger } from '@cleverbrush/log';
import { useLogging } from '@cleverbrush/log';
import { tracingMiddleware } from '@cleverbrush/otel';
import {
    ActionResult,
    createServer,
    type Middleware,
    UnauthorizedError
} from '@cleverbrush/server';
import type { Config } from './config.js';
import type { PrReadyBody } from './contracts.js';
import { HealthEndpoint, PrReadyEndpoint } from './contracts.js';
import {
    PrReadyNotificationFailed,
    PrReadyNotificationSent
} from './log-templates.js';

const AUTH_SCHEME = 'Bearer ';

export interface PrReadyNotifier {
    sendPrReady(notification: PrReadyBody): Promise<{ messageId: number }>;
}

function safeStringEquals(candidate: string, expected: string): boolean {
    const candidateBuffer = Buffer.from(candidate);
    const expectedBuffer = Buffer.from(expected);

    return (
        candidateBuffer.length === expectedBuffer.length &&
        timingSafeEqual(candidateBuffer, expectedBuffer)
    );
}

export function notificationAuthMiddleware(config: Config): Middleware {
    return async (context, next) => {
        if (context.url.pathname === '/health') {
            await next();
            return;
        }

        const authorization = context.headers.authorization ?? '';
        const expected = `${AUTH_SCHEME}${config.apiToken}`;

        if (!safeStringEquals(authorization, expected)) {
            throw new UnauthorizedError('Invalid PR notification token');
        }

        await next();
    };
}

export function buildServer(
    config: Config,
    logger: Logger,
    notifier: PrReadyNotifier
) {
    const [correlationMiddleware, requestLogMiddleware] = useLogging(logger, {
        excludePaths: ['/health'],
        correlationResponseHeader: false
    });

    return createServer({ maxBodySize: 16 * 1024 })
        .use(tracingMiddleware({ excludePaths: ['/health'] }))
        .use(correlationMiddleware)
        .use(requestLogMiddleware)
        .use(notificationAuthMiddleware(config))
        .handle(HealthEndpoint, () => ActionResult.ok({ ok: true }))
        .handle(PrReadyEndpoint, async ({ body }) => {
            try {
                const result = await notifier.sendPrReady(body);
                logger.info(PrReadyNotificationSent, {
                    Project: body.project,
                    MessageId: result.messageId
                });
                return ActionResult.ok({
                    ok: true,
                    messageId: result.messageId
                });
            } catch (error) {
                logger.error(error as Error, PrReadyNotificationFailed, {
                    Project: body.project
                });
                throw error;
            }
        });
}

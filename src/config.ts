import { env, parseEnv } from '@cleverbrush/env';
import { number, string } from '@cleverbrush/schema';

const LogLevelSchema = string()
    .oneOf([
        'trace',
        'debug',
        'information',
        'warning',
        'error',
        'fatal'
    ] as const)
    .default('information');

const configDescriptor = {
    nodeEnv: env('NODE_ENV', string().default('production')),
    server: {
        host: env('HOST', string().default('127.0.0.1')),
        port: env('PORT', number().coerce().default(8787))
    },
    telegram: {
        botToken: env(
            'PR_NOTIFICATION_TELEGRAM_BOT_TOKEN',
            string()
                .required('PR_NOTIFICATION_TELEGRAM_BOT_TOKEN is required')
                .nonempty('PR_NOTIFICATION_TELEGRAM_BOT_TOKEN is required')
        ),
        chatId: env(
            'PR_NOTIFICATION_TELEGRAM_CHAT_ID',
            string()
                .required('PR_NOTIFICATION_TELEGRAM_CHAT_ID is required')
                .nonempty('PR_NOTIFICATION_TELEGRAM_CHAT_ID is required')
        )
    },
    apiToken: env(
        'PR_NOTIFICATION_API_TOKEN',
        string()
            .required('PR_NOTIFICATION_API_TOKEN is required')
            .minLength(
                32,
                'PR_NOTIFICATION_API_TOKEN must be at least 32 characters'
            )
    ),
    logLevel: env('LOG_LEVEL', LogLevelSchema)
};

export function loadConfig(
    source: Record<string, string | undefined> = process.env
) {
    return parseEnv(configDescriptor, source);
}

export type Config = ReturnType<typeof loadConfig>;

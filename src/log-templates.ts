import { number, object, parseString, string } from '@cleverbrush/schema';

export const ServiceListening = parseString(
    object({ Host: string(), Port: number() }),
    ($t) =>
        $t`Telegram PR notifier listening on ${(t) => t.Host}:${(t) => t.Port}`
);

export const ShutdownSignalReceived = parseString(
    object({ Signal: string() }),
    ($t) => $t`Received shutdown signal ${(t) => t.Signal}`
);

export const PrReadyNotificationSent = parseString(
    object({ Project: string(), MessageId: number() }),
    ($t) => $t`PR ready notification sent for ${(t) => t.Project}`
);

export const PrReadyNotificationFailed = parseString(
    object({ Project: string() }),
    ($t) => $t`PR ready notification failed for ${(t) => t.Project}`
);

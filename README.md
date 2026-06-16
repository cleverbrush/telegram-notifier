# Telegram PR Notifier

Local Telegram notification service for Codex PR workflows.

## Why This Exists

This service sends a Telegram message when a pull request is genuinely ready:
the PR exists, required checks have passed, the preview environment has been
validated, and telemetry has been checked or explicitly skipped.

The notifier keeps that last-mile notification out of individual app repos. Any
project can use it by posting the same small JSON payload to a localhost HTTP
endpoint. The xpenser `$pr-workflow` skill is configured to call this service at
the end of its completion workflow.

## Runtime Model

- Runs as a TypeScript Node service built with Cleverbrush Framework.
- Binds to `127.0.0.1:8787` by default.
- Receives local HTTP requests only.
- Sends outbound Telegram messages through `node-telegram-bot-api`.
- Does not poll Telegram.
- Does not receive Telegram webhooks.
- Stores secrets only in environment variables.

## API

### `GET /health`

Health check for local smoke tests and service monitors.

```sh
curl http://127.0.0.1:8787/health
```

Expected response:

```json
{"ok":true}
```

### `POST /v1/pr-ready`

Sends a PR-ready Telegram notification.

Headers:

```text
Authorization: Bearer <PR_NOTIFICATION_API_TOKEN>
Content-Type: application/json
```

Body:

```json
{
  "project": "xpenser",
  "prUrl": "https://github.com/cleverbrush/xpenser/pull/123",
  "environmentUrl": "https://xpenser-pr-123.cleverbrush.com",
  "summary": "Added Telegram notification support to the PR workflow."
}
```

Success response:

```json
{"ok":true,"messageId":123}
```

## Environment

Create `/root/projects/telegram-notifier/.env` from `.env.example`.

Required for the notifier service:

```env
PR_NOTIFICATION_TELEGRAM_BOT_TOKEN=your_botfather_token
PR_NOTIFICATION_TELEGRAM_CHAT_ID=your_target_chat_id
PR_NOTIFICATION_API_TOKEN=your_random_32_plus_character_api_token
```

Useful defaults:

```env
NODE_ENV=production
HOST=127.0.0.1
PORT=8787
LOG_LEVEL=information
OTEL_SERVICE_NAME=telegram-pr-notifier-bot
OTEL_EXPORTER_OTLP_ENDPOINT=http://10.30.1.21:4318
```

Required where Codex runs, using the same API token:

```env
PR_NOTIFICATION_API_TOKEN=your_random_32_plus_character_api_token
```

Optional Codex override:

```env
PR_NOTIFICATION_URL=http://127.0.0.1:8787/v1/pr-ready
```

Keep `.env` uncommitted. Rotate `PR_NOTIFICATION_API_TOKEN` if it is exposed in
logs, shell history, or chat.

## Local Commands

Install dependencies:

```sh
npm install
```

Build the service:

```sh
npm run build
```

Start the built service:

```sh
npm start
```

Run in watch mode for development:

```sh
npm run dev
```

Validate before deploying changes:

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

## Smoke Test

Start the service:

```sh
cd /root/projects/telegram-notifier
npm run build
npm start
```

In another shell:

```sh
curl http://127.0.0.1:8787/health
```

Then send a test notification:

```sh
curl -sS -X POST http://127.0.0.1:8787/v1/pr-ready \
  -H "Authorization: Bearer $PR_NOTIFICATION_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "project": "xpenser",
    "prUrl": "https://github.com/cleverbrush/xpenser/pull/123",
    "environmentUrl": "https://xpenser-pr-123.cleverbrush.com",
    "summary": "Smoke-tested the PR Telegram notifier."
  }'
```

If the request succeeds, Telegram should receive one concise message with the
project name, summary, PR link, and environment link.

## systemd

A sample unit lives at `deploy/telegram-notifier.service`.

Install and start:

```sh
cp /root/projects/telegram-notifier/deploy/telegram-notifier.service /etc/systemd/system/telegram-notifier.service
systemctl daemon-reload
systemctl enable --now telegram-notifier
systemctl status telegram-notifier
```

Follow logs:

```sh
journalctl -u telegram-notifier -f
```

Restart after rebuilding:

```sh
npm run build
systemctl restart telegram-notifier
```

## Troubleshooting

- Missing Telegram env vars: make sure `npm start` is running from
  `/root/projects/telegram-notifier` and `.env` contains
  `PR_NOTIFICATION_TELEGRAM_BOT_TOKEN` and `PR_NOTIFICATION_TELEGRAM_CHAT_ID`.
- `401 Unauthorized`: the caller's `PR_NOTIFICATION_API_TOKEN` does not match
  the notifier service token.
- No Telegram message but HTTP 200: verify the target chat ID and that the bot
  is allowed to message that chat.
- Telegram API failure: check `journalctl -u telegram-notifier -f`; token or
  chat permissions are usually the cause.
- Port conflict: change `PORT` in `.env` and set Codex `PR_NOTIFICATION_URL` to
  the matching URL.
- OTel export issues: confirm `OTEL_EXPORTER_OTLP_ENDPOINT` is reachable from
  this host. The default is `http://10.30.1.21:4318`.
- Codex did not notify: confirm `$pr-workflow` reached its completion step,
  `PR_NOTIFICATION_API_TOKEN` is present in the Codex environment, and the
  notifier is healthy.

## Maintenance Notes

- Rebuild with `npm run build` after source changes before restarting the
  systemd service.
- Keep this service project-agnostic; project-specific PR rules belong in each
  repo's PR workflow documentation.
- The Telegram dependency matches the xpenser reference Telegram bot stack.
- Do not add Telegram polling or webhook receiving unless the service gains a
  real inbound Telegram workflow.
- Update this README whenever the endpoint contract, env vars, or startup model
  changes.

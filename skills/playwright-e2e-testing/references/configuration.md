# Project configuration

Conventions for setting up `playwright.config.ts`.

## Base URL and constants

Extract the app base URL into a shared constants file (`tests/playwright/constants.ts`) and import it in both the config and test helpers. This avoids hardcoded URLs scattered across files.

```typescript
// tests/playwright/constants.ts
export const appBaseUrl = 'http://localhost:8888';
```

## Web server

Use `webServer` to start the server for local browser checks. Preview serves an existing build. For production checks, build the current checkout with the project script before preview and rebuild after application changes.

Reuse a server only after confirming it serves this checkout's current build. If another app or worktree owns the port, say so in the plan and choose a free port for both the server command and the shared base URL. Adapt this preview command to the project.

```typescript
import { appBaseUrl } from './tests/playwright/constants.ts';

const previewPort = new URL(appBaseUrl).port;

export default defineConfig({
  webServer: {
    command: `npm run preview -- --port ${previewPort} --strictPort`,
    url: appBaseUrl,
    reuseExistingServer: false,
    timeout: 120_000
  }
});
```

Keep the server mode required by the test. Set the startup timeout for the server alone.

## Reporters

Use HTML reporter locally (with `open: 'never'` to avoid auto-opening the browser after every run) and add the GitHub reporter in CI for inline annotations on PRs:

```typescript
import type { ReporterDescription } from '@playwright/test';

const reporters: ReporterDescription[] = [
  ['html', { open: 'never' }]
];

if (isCI) {
  reporters.unshift(['github']);
}
```

## Traces and screenshots

Match traces to the retry policy, including command-line overrides. When recommending a change, explain what the current mode misses and what the new one costs.

- `on-first-retry` records only the first retry. It misses the original failure and records nothing with zero retries.
- `retain-on-failure` keeps traces for failed runs even with zero retries. Explain that recording every run costs time even when tests pass.
- `screenshot: 'only-on-failure'` saves a picture on failure without the action history of a trace.

This example keeps the first failure trace without retries.

```typescript
export default defineConfig({
  retries: 0,
  use: {
    baseURL: appBaseUrl,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  }
});
```

## CI behavior

Keep the project's retry policy. Verify changed scenarios without retries before relying on repeated CI attempts, and report tests that pass only after a retry as flaky. Use `forbidOnly` in CI to catch accidentally focused tests:

```typescript
const isCI = Boolean(process.env.CI);

export default defineConfig({
  // Fail the build if test.only was accidentally left in the source code
  forbidOnly: isCI
});
```

Read [the performance guide](performance.md) when changing workers or shards. Preserve the required final check and failure artifacts across that change.

## Sources

- [Web server configuration](https://playwright.dev/docs/test-webserver)
- [Trace options](https://playwright.dev/docs/api/class-testoptions#test-options-trace)
- [Retries](https://playwright.dev/docs/test-retries)

---
name: playwright-e2e-testing
description: Use for browser or E2E tests, including read-only reviews of browser CI performance, workers and sharding, even when Playwright is unnamed. Write, maintain and debug Playwright web tests and direct API tests with APIRequestContext, including related mocks, fixtures, assertions, configuration and test performance.
license: Unlicense
---

# Browser, E2E, and API testing with Playwright

## Choose the test

- Choose the tool from the task and project, including for mocks and test data. Check existing coverage. Name the expected behaviour and a likely failure. Use unit tests for pure logic, direct API tests for HTTP contracts and the browser for rendering, interaction, request wiring, navigation and browser state.
- Extend an existing test for the same scenario and failure. Split cases when the failure or state differs.
- Group files by feature and related tests with `test.describe`. Put helpers for repeated actions at the top of the file and identical setup in `beforeEach`. Use named `test.step` blocks for meaningful stages of complex flows. Keep short tests direct unless the project requires steps.
- Import `test` and `expect` from the project's extended fixture or, if none exists, from `@playwright/test`. Export both when creating a shared test fixture. Import Playwright types directly with `import type`.
- Use fresh `page` and `context` fixtures per test. Share setup only if tests cannot affect each other. Seed storage before route guards run.
- Read [fixture patterns](references/fixtures.md) when creating or changing test data. Export data objects `as const`, check known contracts with `satisfies` and preserve deliberately invalid inputs. Choose dates for the scenario. Control time where the app checks the current time or a boundary.

## Prove the behaviour

- Prefer role and accessible name, then visible text, then a test ID. Narrow matches by container, visibility or exact text. Use position only when testing order or when the project has a reason to choose between equivalent matches. Use `/u` for regular expressions and include accepted text variants.
- Wait for the relevant UI or URL with retrying assertions. Sleeps and network inactivity cannot prove readiness. Exercise each changed state and transition with the relevant pointer and keyboard input. Check order, timing, focus and content during transitions as well as the final state. Show that regression tests fail without the behaviour and pass with it.
- For visual regressions, check rendered content and geometry. A visible wrapper can hide an empty glyph or clipped child. For a single component state, check that state directly instead of taking a full-page snapshot. Wait for fonts and finite animations before measuring settled layout. When motion matters, keep it enabled and check both intermediate and final states.
- Choose widths that expose distinct layout failures, including the smallest supported width, desktop and both sides of changed breakpoints where relevant. If layout depends on the container, test narrow and wide containers at one viewport. When text can affect layout, try long natural and unbroken text. Check child bounds against the container and viewport as well as document overflow.

## Control dependencies and time

- Mock dependencies outside the behaviour under test as project policy requires. Keep the tested integration real in its configured test environment. Model the real sequence, including completion, expiry, cancellation, retries and single use where relevant. If a realistic mock is unsafe or impossible, use official test mode or report the behaviour as unverified.
- Reuse mocks and override only what the scenario needs. Later matching routes run first at the same scope. For external guards, use a glob or regex that excludes the exact normalised app origin and its blob URLs. Preserve scenario overrides.
- Register request or response waits before the action or clock advance. Match the method and resource. Use `satisfies` for typed payload expectations. For create-and-poll flows, return the new ID and mock status reads for that ID. Change responses as needed. Keep app polling, reloads and state changes real.
- For polling or debounce, install `page.clock` before app timers start. Use `runFor` when every tick matters and `fastForward` only when skipping callbacks is valid. Await the relevant HTTP result and visible state. Browser time cannot prove CSS timing or server time.
- To prove cancellation, hold the stale response and listen for its `requestfailed` before triggering the replacement. Verify the abort (`ERR_ABORTED` in Chromium), release the hold without fulfilling an aborted route and check only current data appears.

## Shared browser diagnostics

- In shared fixtures, fail on unexpected application `pageerror`, `console.error`, hydration warnings and unresolved components. Register narrow expectations before the trigger and check the exact payload and count.
- Finish all asynchronous listeners before teardown, even on failure. Handle each console argument read error separately. Report values and raw errors once all reads finish. Use `await page.removeAllListeners('console', { behavior: 'wait' })` only if you own all those listeners.

## Direct API tests

- Use `APIRequestContext`. Let fixtures own authenticated contexts. Share one per worker only when safe. Use a separate context or identity if tests change cookies or server data. For missing authentication, create a fresh anonymous context inline without saved credentials. Dispose of owned contexts even on failure.
- Check status, headers or an absent body directly. When reading JSON, keep the request, `const raw: unknown = await response.json()` and Valibot `parse` on separate lines. Remove only shape checks the schema already makes. Assert the specific values, filtering, pagination or access rules at risk.

## Verify

- Run changed tests with the project script or `vpx playwright test` and check they pass. For browser tests, check that the server runs this checkout's current build. Run changed scenarios without retries in each relevant Playwright project. Read [configuration](references/configuration.md) for config changes, server reuse or failure traces.
- Read [performance](references/performance.md) for suite timing, fixture overhead, workers or sharding. Ordinary edits need no repeated suite benchmarks.

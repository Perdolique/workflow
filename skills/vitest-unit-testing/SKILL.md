---
name: vitest-unit-testing
description: Write and maintain Vitest 5 unit tests for TypeScript utilities, services, stores, and API clients. Use for unit coverage, related mocks and fixtures, and Vitest review, debugging, or performance work. Adapt guidance to the project's version. Browser flows and Playwright tests use the project's browser or E2E test setup.
license: Unlicense
---

# Unit testing with Vitest

## Choose the test

- Choose the test tool from the task and project, including for mocks and fixtures. Check the installed Vitest version, supported Node versions, scripts, test root, config, projects, environment and setup. Match nearby tests and helpers. Adapt Vitest 5 guidance to the installed version. A test request alone does not authorise upgrades.
- Name the expected behaviour and a likely failure. Reuse any test that catches it. Otherwise test the smallest public entry point that runs the real decision. Mock only dependencies outside that decision. Mount for rendering or interaction. Browser coverage needs its own risk, such as navigation or request wiring.
- Use Node when the test, all imports and setup need no browser APIs. A file can use `// @vitest-environment node`. Keep a DOM or browser where needed, including at import time.

## Write the tests

- By default, test `name.ts` in an adjacent `__tests__/name.test.ts`. Group related outcomes with `describe`. Name the expected result. Keep arrange, act and assert clear. Use `test.each` for several inputs to the same rule.
- Keep tests independent and repeatable. Cover distinct normal, error and boundary cases. Use supported inputs. Where the code validates them, test relevant null, undefined, empty and wrong-type values. Assert each outcome against an independent, precise expected result. Prove regression, moved and replacement tests fail without the behaviour and pass with it.
- Use `satisfies` for typed fixtures and expected data, `vi.mocked()` for mocked functions and `@ts-expect-error` for deliberate type errors in validation tests.
- Check cleanup settings. Clear history, reset changed implementations and restore spies as needed. After manual setup, restore real timers even on failure. Await every async assertion. If timers schedule promises, use `await vi.advanceTimersByTimeAsync(ms)`. Attach rejection assertions before advancing time.
- Read [Mocking](references/mocking.md) for module mocks, spies, argument matching, timers or unclear cleanup. A simple async assertion needs no guide.

## Verify

- Use the project's unit test script in run mode. If none fits, use `vpx vitest run`. Vitest 5 does not search parent folders. Run from the test root or set `--root`. Pass `--config` if needed. Select the affected files and `--project` where needed. Broaden checks for shared changes.
- Use coverage for coverage questions and `--repeats` for suspected flakes. Read [Performance](references/performance.md) for runtime, workers, memory or shared setup costs. Save benchmarks for performance work.

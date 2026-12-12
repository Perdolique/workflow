# Test performance

Use this procedure when optimizing test runtime, fixtures, workers, or shards. Keep the browser behavior, network boundaries, test independence, and failure evidence that the suite protects.

## Find the cost

1. Record the effective command, test cases and outcomes, browser projects, build revision, fixture data, tool versions, workers, shards, retries, traces, and runner limits.
2. Separate build and server startup from test execution. Inspect slow tests and repeated fixture work before changing parallelism.
3. Check repeated real-time waits, broad request handlers, expensive setup, and unfinished async listeners. Apply the main skill's clock, readiness, routing, and cleanup guidance to the measured cost.

Use a glob or regular expression when narrowing interception traffic. A URL predicate can skip the handler, but Playwright still registers a catch-all interception pattern to evaluate that function in the test process. Preserve the same blocked destinations, local-origin blob URLs, scenario overrides, and diagnostic payloads. Routing still disables HTTP cache, so a narrower matcher does not restore normal browser caching.

## Compare equivalent runs

For a suite speed claim, alternate at least three full runs of each version with its current build and retries off. Keep cases, assertions, browser projects, fixtures, translations, tool versions and runner conditions fixed except for the intended change. Record uncontrolled conditions.

- Report medians and ranges per version. Include failures, skips and flaky results. Explain each timing exclusion.
- Separate builds, test steps and time to the required result. Use actual start and finish times for the whole workflow. Name the stages in any partial sum. Keep unrelated build variation out of test speed claims.
- Record workers per shard, shard count, runner types and total job time. Faster feedback alone cannot prove resource or cost savings. Check CPU and memory limits before increasing parallelism.
- Separate cold and warm runs when caching matters. For ordinary test additions, run focused and required checks without repeated benchmarks.

## Keep sharded CI verifiable

- Reuse one build artifact across shards when they test the same build. Check that the combined shards run the complete intended test and browser inventory.
- Preserve the required final check name. Make its result depend on every required shard; a failed, cancelled, skipped, or missing shard cannot produce a successful overall result.
- Preserve failure diagnostics and merge per-shard reports using the installed Playwright version. Make the final check fail when a required report is missing and identify the missing report. Match trace mode to the effective retry policy.

## Sources

- [Clock](https://playwright.dev/docs/clock)
- [Routing](https://playwright.dev/docs/api/class-page#page-route)
- [Async listener cleanup](https://playwright.dev/docs/api/class-page#page-remove-all-listeners)
- [Parallelism](https://playwright.dev/docs/test-parallel)
- [Sharding and merged reports](https://playwright.dev/docs/test-sharding)

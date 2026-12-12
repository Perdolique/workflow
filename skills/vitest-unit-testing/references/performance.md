# Test performance

Use this procedure for a test-performance task. Preserve the protected contracts and test independence while reducing the cost of running them.

## Find the cost

1. Record the current command, test inventory, outcomes, Vitest and Node.js versions, coverage mode, pool, workers, isolation, and runner CPU and memory limits.
2. Use the timing breakdown and slow files to separate test execution from imports, transforms, environment setup and worker startup. Report the largest measured costs and match the change to them.
3. Check the expensive boundary first. Use Node for files whose tests, imports, and setup do not need browser APIs. Keep shared setup small and use controlled timers for application delays when real elapsed time is not the contract.
4. Compare pool, cache, and worker options supported by the installed version only when they address the measured cost. `vpx vitest doctor` can help, but it runs the suite several times under different settings.

## Preserve isolation and fit the runner

- Keep the project's required isolation. A change to shared state or isolation needs checks that files still pass together and in different orders, including tests that change globals, mocks, timers, or module state.
- VM pools can reduce repeated setup, but they have different JavaScript globals and memory behavior. Check native dependencies, `instanceof` assumptions, and APIs used by the tests before choosing a pool.
- Select workers and any VM recycling limit from the runner's CPU and memory budget. Account for total memory across workers. `vmForks` and a limit measured in another repository are candidates to measure, not universal defaults.
- Inspect the current version's cache defaults before adding settings. Separate cold-cache and warm-cache measurements when caching affects the result.

## Compare equivalent runs

For a suite speed claim, alternate at least three full runs of each version. Keep cases, assertions, inputs, dependencies, coverage and runner conditions fixed except for the intended change. Record changed settings and uncontrolled conditions.

- For each version report median elapsed time, range, workers and observed memory. Include failures, skips and flaky results. Explain each timing exclusion. Reject changes that break isolation or exceed memory limits.
- Separate test time from installation and builds. Use actual start and finish times for the whole workflow. Name the stages in any partial sum. Assess resource cost from total job time and runner types.
- After focused checks of a shared configuration change, verify the full affected suite. Ordinary test edits need no benchmark.

## Sources

- [Vitest performance](https://vitest.dev/guide/improving-performance)
- [Test environments](https://vitest.dev/guide/environment)
- [Pools](https://vitest.dev/config/pool)
- [VM memory limit](https://vitest.dev/config/vmmemorylimit)

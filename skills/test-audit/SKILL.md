---
name: test-audit
description: Use when adding or changing tests, reviewing whether tests earn their cost, or auditing existing tests and test-only production code. Apply across languages and test tools. Do not use only to run existing tests.
license: Unlicense
---

# Test audit

Protect current behaviour with the smallest useful set of tests. Follow project rules. Keep audits read-only unless the user asks for changes.

## Decide what needs a test

1. Check requirements, callers and public contracts, including external users. Name a real failure in supported behaviour and who it would affect.
2. Check existing tests across layers, including table rows, fixtures, mocks and CI. If a running test already catches that failure, use it. A second layer needs a different failure.
3. If a test claims the case but misses the bug, strengthen it and keep its other checks. For an important gap, prefer a row for another input or a separate test for different state or a different contract. Weigh the risk against upkeep and runtime.
4. When removing a feature, drop its obsolete tests. Test an absence only if remaining code can break a current requirement. Restoring deleted code proves too little. Keep shared checks, required denials and data differences that expose errors in the remaining behaviour.
5. In cleanup, combine duplicates. Keep distinct contracts, including exact public keys, paths or formats. Flag uncertain cases instead of deleting them.

## Check the result

- Exercise a real production path. Avoid test-only hooks. Use independent expected results. Reach the intended decision, including timing or order, without an earlier guard or mock deciding the result.
- Record the baseline. For regression, moved and replacement tests, show failure without the behaviour and success with it. Report any limit.
- Check what still protects each changed contract. Run focused and required checks. Explain each test decision, results and any gaps.

## Audit and cleanup

Use the requested scope. Otherwise start with uncommitted changes, including staged and untracked files. If clean, compare the branch with the fresh remote default. Audit the whole project only when both are clean or Git comparison is unavailable.

For changes, check related tests even when only production code changed. Report missing protection without widening the scope.

Read each test, its production path, related tests and CI setup. Check history when needed. For each test give its location, contract, failure caught and decision to keep, repair, combine or remove it. Name the remaining proof. For a full audit, list every file and test. Track unfinished groups until every test has a decision.

Investigate failing tests for product defects before editing them. Remove test-only production code only after checking callers and remaining protection.

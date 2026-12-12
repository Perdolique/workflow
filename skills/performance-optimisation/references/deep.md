# Deep work

Choose the scope before testing alternatives.

- For a feature on a critical path, compare the original with the feature alone. Apply the steps below to the work it adds. Keep existing bottlenecks out of the implementation plan unless measurements show they block a requirement.
- For an optimisation request, follow the evidence across the requested operation.

1. Establish an end-to-end baseline on common and demanding inputs. Include cases that could expose a trade-off, such as small batches, skewed data or cache misses.
2. Locate the main costs with profiles, counters and code inspection. Check that the measurement itself does not change the result. Estimate how much each cost can affect the whole operation.
3. Compare ways to remove work before tuning individual steps. Explore algorithms, data layout, allocation, I/O and concurrency where relevant. Check the actual language, library, compiler and runtime versions. Try small changes, experimental approaches or a custom implementation when they could help.
4. Test one idea at a time against the last accepted version. Repeat close comparisons and check interactions between changes. Record the outcome and remove only your own unsuccessful experiments. Recheck where the time or memory goes after each material gain.
5. Continue until the user's target or budget is reached, or no credible idea remains in scope. Compare the final version directly with the original on the same workloads and quality settings. Report the overall result, trade-offs and remaining uncertainty.
6. When edits are authorised, [save decisions](measure.md#keep-useful-decisions) in the project record, with `docs/performance.md` as the fallback.

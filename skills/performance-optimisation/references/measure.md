# Measurement

Use the smallest check that can change the decision. For a plan, describe the check. For a review, assess the available evidence and state what remains uncertain. Stay within the permitted checks and edits.

For browser test performance, including CI reviews, use the performance guide in `playwright-e2e-testing` if available. Skip it when the suite uses another test runner.

## Set up the comparison

1. Identify the operation, input sizes and frequency that matter. Choose a success measure and the limits the result must meet. Preserve required behaviour, including order, precision and failures.
2. Check relevant project decisions and past results for this workload. Reuse findings while their reasons hold. Revisit affected choices when goals, code, tools, workload, limits or evidence quality change.
3. Check a new feature on its own first. Keep fixes for existing costs as separate suggestions unless the feature needs them to meet a requirement.
4. Find the likely cause. For a local risk, a count of operations or a focused test may be enough. For a claim of improvement, measure the starting version before editing. For new behaviour, compare valid ways to do the same work against the project's requirements.

## Check the result

- Follow project and tool-specific measurement rules. Reuse equivalent runs. Compare the same work, inputs, build settings and environment except for the change under test. Check output and errors against a trusted result.
- Include setup and cleanup that users pay for. Separate cold and warm runs when warm-up or caching matters. Alternate repeated comparisons and report the typical result and spread. Note failures, exclusions and limits of the method, including measurement overhead.
- Distinguish elapsed time, throughput, CPU time, peak memory, allocations and cost. Measure the relevant trade-offs. A local gain supports only a local claim. Treat differences within the noise as inconclusive.
- Keep a change only if it meets the behaviour and resource requirements and its benefit justifies the added complexity. Report regressions and unverified effects.

## Keep useful decisions

Use the project's existing decision record or performance notes. Otherwise use `docs/performance.md`. Look up only the relevant entries. When edits are authorised, update the record as deep work progresses or when a local investigation yields a reusable finding. Create it with the first such finding.

- Give the date, starting revision, relevant versions and environment, workload and steps to reproduce once per comparison. Link existing methods and reports.
- Group related ideas. Mark each as accepted, rejected, untested, inconclusive or superseded. Give the evidence or reason and key trade-offs. Keep raw logs separate.
- For each decision, name a change that would make it worth testing again, such as a higher memory limit.

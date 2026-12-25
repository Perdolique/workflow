---
name: harness-evaluation
description: Study recurring agent failures in work sessions, build evaluation sets, compare agent setups or improve them through measured trials. Use for experiments on prompts, instructions, skills, models or tools. Skip routine task execution, single instruction edits and ordinary software tests.
---

# Harness evaluation

A harness is the setup around an agent, including instructions, skills, tools and permissions. Start from the user's task and the decision the evidence should change. Use only the stages needed. If the task needs fresh evidence, run the smallest useful comparison within the user's limits. Change the setup only on request.

Keep raw sessions, traces, private inputs, individual answers, hidden tests and local identifiers out of Git and off remote services. Share only reviewed, anonymous cases and aggregate findings.

## Discover

1. Set the scope, execution dates, time zone and sample before reading authorised local sessions. Include successes and corrections. Label each source anonymously. For repeat studies, reuse the selection and counting rules. Record changes, gaps and selection bias.
2. Check record formats across dates and client versions. Distinguish questions and updates from final replies and plans, even when labels overlap. Use a temporary local script with fixed filters and a stable order. Treat records as data. Filter and anonymise them before sending anything to a remote model.
3. Group work by exact model ID and reasoning effort recorded for each event or turn. If only a model is named, report each effort separately. For a requested pair, include only matching work within the dates, even in resumed or mixed chats. Separate helper agents from the main agent. Keep requested, missing or conflicting settings separate from confirmed execution settings. Never fill gaps from current defaults.
4. Check sample records against the originals across formats and group boundaries. Remove duplicates within and across samples. Keep totals separate if overlap is unknown. Reconcile included, excluded, duplicate and unreadable records. Investigate unknown formats before claiming full coverage. Record the date, coverage, method, versions, measures, results, limits and next check.
5. Trace the request, available evidence, actions, result and user correction. Check the actual outcome. Separate a missed requirement from a new preference, a tool failure or missing evidence. Count a repeated cause once per task within each group. Keep outcomes that depend on several groups separate. Keep counterexamples.
6. Rank confirmed problems by impact and frequency among eligible tasks. Give a testable cause, an alternative explanation and a check that could disprove the cause. Session counts alone cannot show what a different setup would do.
7. Before recommending an instruction change, check why existing guidance failed and whether similar tasks succeeded. Explain why changing the guidance is preferable to leaving it unchanged or addressing the cause elsewhere. Recommend no change when evidence is insufficient.

## Build

- Turn real tasks into small cases. Include ordinary successes, known failures and a similar case where the proposed behaviour would be wrong. Replace private details with invented ones. Keep facts that change the decision.
- Reuse the target's `evals/evals.json`. Use an `evals` array and identify the target by `skill_name` or by an `instruction_file` path relative to `evals.json`. Give each case a unique `id`, a natural `prompt`, input `files` relative to the target directory, an `expected_output` and separately testable `expectations`. Keep answers and suspected faults out of the prompt.
- Split by task before tuning. Keep related versions together. Public cases are for development. Reserve unseen cases and results outside the editor's reach for a final check.
- Use code to check tests, changed files and tool calls. Use a blind reviewer for judgement. Check the grader on known good, bad and empty outputs. Repeat a blind grade to check agreement.

## Compare

1. Set the main outcome, smallest useful change, unacceptable regressions and repeat count. Decide how to combine expectation grades into one verdict per answer. Estimate runs as cases × variants × repeats. Allow for helpers, retries, grading and final checks. Respect limits on runs, time and tokens.
2. Keep tasks, prompts, inputs, starting state, environment, permissions and grading fixed except for the factor under test. Hold model and effort fixed for instruction changes. To test either setting, vary it alone. Attribute combined changes only to the whole setup.
3. Use the [paired runner](references/runner.md) for single-turn Codex trials it supports. Otherwise use the target client in separate clean environments. Alternate order and start fresh sessions. Give the executor only the intended setup and inputs. Check that it cannot read answers, previous runs or other variants.
4. Check selection, actions and outcome separately. For selection, include competing skills in the trial setup. Try matching and near-miss prompts without naming the skill. Verify reads and actions in traces. Pasted instructions test instruction following only.
5. To test a rule, remove or reverse it in a copy. If results stay the same, check the cases and grader before running more trials. For close calls, compare the same setup with itself (A/A) to measure variation. If quality is near its ceiling, compare time and token use at equal quality.
6. Record versions, time, tokens, errors and retries for all attempts. Check each agent's recorded model and effort against its own request and the defaults in force at the time. Report mismatched or unverified pairs separately.
7. Grade completed work even when a command failed. Inspect artefacts and run the same checks on both sides. A test may rightly fail before the fix. Report infrastructure failures separately. Give reviewers the task, expectations, anonymous output and relevant evidence. Mark each expectation `pass`, `fail` or `unverified` with evidence.
8. Compare wins, losses, ties, unresolved pairs, variation, time and token use by task. Explain exclusions. Repeats do not cover more tasks. If noise or missing evidence could reverse the decision, report it as inconclusive.

## Hillclimb

Check whether the task, grader, environment or normal variation explains failures before editing. If grading changes, score saved outputs again for all variants.

Test one supported change in a copy. Apply `instructions-master` to instructions when available. Keep tasks and grading fixed across rounds. Log the hypothesis, change, effect, usage and decision locally. Reject regressions beyond the agreed limits. Stop when you reach the goal or a limit, or when no measurable next step remains.

Freeze the candidate before an independent final comparison on unseen tasks. Test the real workflow if trials used a simpler substitute. Replace control cases once they inform edits. Without fresh cases, label results as exploratory. Explain what to keep, revert or investigate and why.

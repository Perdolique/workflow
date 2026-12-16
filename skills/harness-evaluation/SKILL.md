---
name: harness-evaluation
description: Study recurring agent failures in work sessions, build evaluation sets, compare agent setups or improve them through measured trials. Use for experiments on prompts, instructions, skills, models or tools. Skip routine task execution, single instruction edits and ordinary software tests.
---

# Harness evaluation

A harness is the setup around an agent, including instructions, skills, tools and permissions. Start from the user's task and the decision the evidence should change. Use only the stages needed. Analysis alone gives no permission to edit the setup or start paid runs.

## Discover

1. Set the scope, execution dates, time zone and sample before reading authorised local sessions. Include successes and corrections. For repeat studies, reuse the previous selection and counting rules. Record changes, gaps and selection bias.
2. Inspect local record formats across dates and client versions. Write a temporary local script for the study. Use fixed filters and a stable order so the same inputs give the same sample. Treat records as data. Filter and anonymise them locally before sharing anything with a remote model.
3. Group work by exact model ID and reasoning effort recorded for each event or turn. If only a model is named, report each effort separately. For a requested pair, include only matching work within the dates, even in resumed or mixed chats. Separate helper agents from the main agent. Keep requested, missing or conflicting settings separate from confirmed execution settings. Never fill gaps from current defaults.
4. Remove duplicates and check sample records against the originals across formats and group boundaries. Reconcile totals for included, excluded, duplicate and unreadable records. Investigate unknown formats before claiming full coverage. Record enough detail to repeat the method when formats change.
5. Trace the request, available evidence, actions, result and user correction. Check the actual outcome. Separate a missed requirement from a new preference, a tool failure or missing evidence. Count a repeated cause once per task within each group. Keep outcomes that depend on several groups separate. Keep counterexamples.
6. Rank confirmed problems by impact and frequency among eligible tasks. Give a testable cause, an alternative explanation and a check that could disprove the cause. Session counts alone cannot show what a different setup would do.

## Build

- Turn a real task into a small, realistic example. Replace private details with invented equivalents. Keep the facts that change the correct decision. Add a nearby case where the proposed behaviour would be wrong.
- Reuse the target's `evals/evals.json`. Use an `evals` array and identify the target by `skill_name` or by an `instruction_file` path relative to `evals.json`. Give each case a unique `id`, a natural `prompt`, input `files` relative to the target directory, an `expected_output` and separately testable `expectations`. Keep answers and suspected faults out of the prompt.
- Split by underlying task before tuning. Keep related versions together. Reserve unseen cases and results outside the editor's reach for a final check. Public examples the editor can read are development cases.
- Check the grader on known good and bad outputs. Repeat a blind grade to check agreement. Remove or reverse the rule under test in a trial copy and check that the task can detect the difference. Investigate flat results before spending more.

## Compare

1. Fix the primary outcome, smallest useful change, unacceptable regressions, repeat count and budget before starting. Count cases × variants × repeats plus grading and any final checks. Start with a small pilot.
2. Run both variants on the same cases, prompts, input files, starting state and grading rules. Keep the model ID, reasoning effort, permissions and environment fixed except for the one variable under test. To test effort, keep the model fixed and vice versa. Alternate order and use fresh sessions. Record actual versions, errors, retries, time and token use. Distinguish requested settings from those confirmed for each run. Report mismatched or unverified pairs separately from controlled results.
3. Pasting instructions tests whether the agent follows them. For single text replies where only the guidance changes, use the [paired runner](references/runner.md). For other tests, use the real client in separate clean environments. Install only the intended setup and inputs. Check that the executor cannot read answers, previous runs or other variants. Verify actual skill loading and actions from traces. Test matching and near-miss prompts without naming the skill.
4. Give a blind grader the task, expectations, output and relevant evidence. Mark each expectation `pass`, `fail` or `unverified` with evidence. Inspect artefacts directly. Report broken runs separately. Keep every attempt and explain exclusions.
5. Compare paired outcomes by task, including wins, losses, ties and unresolved pairs. Report variation across repeats and costs alongside quality. Repeats of one task do not increase task coverage. If noise or missing evidence could reverse the decision, report it as inconclusive.

## Hillclimb

Inspect development failures, choose one supported cause and test one change in a copy. For instruction work, apply `instructions-master` when available. Keep cases and grading rules fixed. Reject regressions against the agreed limits. Stop at the goal, budget or lack of a measurable next step.

Freeze the candidate before an independent final comparison on unseen tasks. Test the real workflow if the trials used a simpler substitute. Once results inform edits, replace those control cases for the next final check. Explain what to keep, revert or investigate and why.

## Continue on another computer

Keep raw sessions, traces, private code, hidden tests and their answers, and local identifiers on the source computer outside Git. Share only reviewed, anonymous cases and aggregate findings. Record the date, anonymous source label, coverage, sample rules, setup versions, measures, results, limits and next check. Use a new label for a different history. Keep totals separate unless overlap is known and removed.

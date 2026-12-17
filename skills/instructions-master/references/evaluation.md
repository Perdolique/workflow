# Evaluate instructions

Use only the steps needed for the task. Run trials when a text review cannot answer the question.

- Keep trial files outside the repository. Use an independent executor when available. Otherwise, label the review editorial and explain what remains unverified.
- Preserve valid cases and cover important gaps. Where context matters, test a decision that depends on it and a local task.
- Compare runs with and without a new skill. Compare updates with the original. To measure one rule, vary only that rule.
- For research, check which decisions the sources support, what remains open and how the reasoning fits the user's goal. Check whether the agent sought evidence against its preferred option and reported key limits to the user.

If the user asks to design or run an experiment and `harness-evaluation` is available, use it for the trial procedure. Otherwise, use the steps below.

## Choose cases

- Reuse `evals/evals.json` when available. Set `skill_name` or an `instruction_file` path relative to that file. In the `evals` array, give each case a unique `id`, a realistic `prompt`, input `files` relative to the target directory, an `expected_output` and separately testable `expectations`.
- Use observed failures, boundary cases and close alternatives.
- Check that each expectation can catch a regression. Judge wording or size only when required.

## Run and assess

1. Give the executor only the task, inputs, applicable instructions and output location. Keep suspected faults and answers hidden. Use the same case, inputs, model, effort, permissions and environment.
2. To test selection, use the real client separately. Use matching and similar non-matching requests without naming the skill. Verify loading from traces. Supplying the text tests instruction following only.
3. Record the answer, artefacts, actions, errors and gaps. Give these to the grader with the prompt and expectations. Hide the intended verdict. Inspect the actual work. For each expectation, cite direct evidence for `pass` or `fail`, or mark it `unverified` and explain what is missing.
4. Limit claims to the tested setup. Count each cause once. Compare outcomes, regressions, extra actions and cost. Change only what the evidence supports. Rerun affected cases after material fixes or unclear results. Prefer the simplest version that meets the goal. Stop when the goal is met, differences no longer matter or more evidence is unavailable.

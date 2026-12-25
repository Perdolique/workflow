# Paired runner

Use Node.js 26 and `scripts/compare.ts` from this skill. Only `run` needs a signed-in Codex CLI 0.180.0 or later on `PATH`. Use any model ID and effort the client supports.

## Choose a mode

Use single-turn cases with UTF-8 inputs under the target's `evals/files/` or named `references/*.md` files. Both sides receive each listed input. Leave out a reference when testing whether the client finds it. A dash means no added guidance or skills.

- For text replies, supply two self-contained guidance files. The runner sends the guidance, prompt and file contents together. It disables shell commands and delegation and rejects tool use.
- For skill selection, add `--skills`. Each side takes a skill directory with `SKILL.md` or a setup directory with `skills/`, a global `AGENTS.md` or both. The runner copies the setup into a fresh home and the listed inputs into a read-only workspace. Codex receives the original prompt and can use tools and helpers.
- For edits, use `--edit` with the same directories. Codex can write to the temporary workspace. Inspect the saved files against the originals.

The runner skips `evals`, `.git`, `node_modules` and `.DS_Store` in setups. Review all other files, scripts and prompts. Use only trusted inputs suitable for the provider. Temporary directories do not hide host files. Before each call, check that the agent cannot read answer keys, previous runs, other setups or private files. Use a separate sandbox when needed.

## Plan and run

Supply the suite, comma-separated case IDs, repeats, A and B. These examples run locally from the Workflow repository without calling Codex.

```sh
node skills/harness-evaluation/scripts/compare.ts plan skills/markdownlint/evals/evals.json explain-without-package-operation 1 - skills/markdownlint --skills
node skills/harness-evaluation/scripts/compare.ts plan skills/harness-evaluation/evals/evals.json noisy-win 3 - - --aa
node skills/harness-evaluation/scripts/compare.ts plan skills/harness-evaluation/evals/evals.json matched-runs 2 - - MODEL medium --b MODEL high
```

1. Check the planned number of runs against any limits. Allow for helpers, retries and grading. To run, replace `plan` with `run`. Give the exact model ID and effort after B, before any flags.
2. Both sides use those settings by default. Use `--aa` with identical setups to measure variation. Use `--b MODEL EFFORT` to change B's settings. Changing both setup and settings gives a `combined` comparison.
3. Keep the printed results directory private. Each call uses a fresh home, ignores user config and disables apps, plugins and web search. File login needs permission to link the current `auth.json` into the temporary home. The runner removes the link on exit.
4. A timeout (180 seconds), an access error in `.stderr` or a broken reply stops the batch. Inspect `run.json`, `.stderr` and `.jsonl`. Fix the cause and repeat the command with `--resume DIR`. Use the original directory, inputs, settings and CLI version. The runner skips completed calls, even if unverified. It keeps past failures. After a crash, remove the empty `running` lock directory only once the runner has stopped.

## Check and grade

- `run.json` records order, hashes, settings, elapsed milliseconds and session evidence. `matched` requires complete main and helper traces, matching settings and valid usage. The runner checks each helper against its launch request and expects omitted settings to follow the parent. Check the choice of roles separately. Client records cannot confirm provider routing.
- The runner checks older batches again from their saved logs when you resume, export or report. Missing logs leave a result `unverified`. This check makes no model calls.
- `reads` lists skill and reference files whose full text appeared in tool output. Check `.sessions` and `.jsonl` for partial reads, failed tools, helper actions and actual paths. An empty list cannot prove a skill was skipped.
- Run `node skills/harness-evaluation/scripts/compare.ts blind DIR`. It exports shuffled `answers.json` for complete matched pairs. Check why flagged commands failed before grading.
- Give the grader the answers, tasks, expectations and relevant evidence from logs and `.work`. Check for clues in the content. Hide setup labels, usage figures and the manifest. Record verdicts before matching each `key` to `name` in the manifest.

## Read the report

Run `node skills/harness-evaluation/scripts/compare.ts report DIR` even after a failure. Add a grades file as the last argument to include outcomes. Use a JSON list such as `[{"key":"…","verdict":"pass"}]`. Apply the agreed task rule to the expectation grades. Use `pass`, `fail` or `unverified` per answer. A missing grade leaves the pair unverified.

- Compare `attempts` (all runs, including retries) with `paired` (complete matched pairs). Check failed runs and missing evidence.
- `calls` counts trial runs and `helpers` counts recorded helper sessions. Check elapsed time in `elapsedMs` and token counts for each variant.
- `uncached` counts input minus cached input plus output, including helpers. `missingUsage` counts calls without full totals. `partialUncached` shows available counters for those calls separately.
- Only tasks with matched pairs appear in `tasks`. Each shows the minimum, median and maximum differences in time and uncached tokens across pairs (B minus A). Outcomes count passes on one side, joint passes, joint failures and unverified pairs.

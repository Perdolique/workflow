# Paired runner

Use Node.js 26. Run `scripts/compare.ts` from this skill. Only `run` needs a signed-in Codex CLI on `PATH`.

## Choose a mode

Use single-turn cases with UTF-8 inputs under the target's `evals/files/`. A dash means no added guidance or skills.

- For text replies, supply two self-contained guidance files. The runner sends the guidance, prompt and file contents together. It disables shell commands and delegation and rejects tool use.
- For skill selection, add `--skills`. Each side takes a skill directory with `SKILL.md` or a setup directory with `skills/`, a global `AGENTS.md` or both. The runner copies the setup into a fresh home and the listed inputs into a read-only workspace. Codex receives the original prompt and can use tools and helpers.
- For edits, use `--edit` with the same directories. Codex can write to the temporary workspace. Inspect the saved files against the originals.

The runner skips `evals`, `.git`, `node_modules` and `.DS_Store` in setups. Review all other files, scripts and prompts. Use only trusted inputs suitable for the provider. Temporary directories do not hide host files. Before each call, check that the agent cannot read answer keys, previous runs, other setups or private files. Use a separate sandbox when needed.

## Plan and run

From the Workflow repository, supply the suite, comma-separated case IDs, repeats, A and B. For example, check a selection test locally without calling Codex.

```sh
node skills/harness-evaluation/scripts/compare.ts plan skills/markdownlint/evals/evals.json explain-without-package-operation 1 - skills/markdownlint --skills
```

1. Check the planned calls against the budget. Allow extra for helpers, retries and grading. To run, replace `plan` with `run` and insert the exact model ID and effort after B, before any mode flag.
2. Keep the printed results directory private. Each call uses a fresh home, ignores user config and disables apps, plugins and web search. File login needs permission to link the current `auth.json` into the temporary home. The runner removes the link on exit.
3. A timeout (180 seconds), an access error in `.stderr` or a broken reply stops the batch. A failed tool command can still leave a completed attempt. Check `run.json`, `.stderr` and `.jsonl`. After fixing the cause, repeat the same command with `--resume DIR` at the end. Use the original results directory. Inputs, flags and CLI version must match. Completed calls stay unchanged, even if unverified. Failed attempts stay in the record. After a crash, remove the empty `running` lock directory only after confirming the runner has stopped.

## Check and grade

- `run.json` records the order, hashes, requested settings, elapsed milliseconds and session evidence. `matched` means the main and helper traces report the requested model and effort and usage checks passed. Check `mismatch` and `unverified` separately. These are client records. They cannot confirm provider routing.
- `reads` lists skills whose full text appeared in tool output. Check `.sessions` and `.jsonl` for partial reads, failed tools, helper actions and the actual paths. An empty list cannot prove a skill was skipped.
- Run `node skills/harness-evaluation/scripts/compare.ts blind DIR`. It exports shuffled `answers.json` for complete matched pairs with no recorded command failures. The console shows totals for these pairs only. `uncached` counts input minus cached input plus output, including helpers. Use billing data for money estimates.
- Give the grader the answers, tasks, expectations and relevant evidence from logs and `.work`. Check for clues in the content. Hide setup labels, costs and the manifest. Record verdicts before matching each `key` to `name` in the manifest. Review exclusions and report failed attempts and their costs separately.

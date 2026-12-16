# Paired runner

Use Node.js 26 and a signed-in Codex CLI. Run from the project with the path to this skill's `scripts/compare.ts`. For example, from the Workflow repository:

```sh
node skills/harness-evaluation/scripts/compare.ts plan skills/markdownlint/evals/evals.json explain-without-package-operation 1 - skills/markdownlint/SKILL.md
```

Supply the suite, comma-separated case IDs, repeats per case, then two guidance files. A dash means no extra guidance. Use one self-contained text file for each variant. Use single-turn cases with UTF-8 inputs under the target's `evals/files/`. Use the full client for follow-ups, edits, tool use or tests of skill discovery.

1. Run `plan` to validate inputs and count calls locally. Inspect the selected prompts, files and guidance before sending them. Use only trusted, non-sensitive material suitable for the model provider. Check that both variants have all the context needed and no answer key.
2. Within the agreed budget, replace `plan` with `run` and append the exact model ID and reasoning effort as two arguments. Both apply to every call in the batch. Each call sends one prompt, its listed snapshots and one variant to Codex in a fresh empty directory. The CLI ignores the user config and runs read-only with shell, web search, apps, plugins and delegation disabled. Global instructions and skill descriptions may still apply to both sides. This measures added guidance under shared conditions. The empty directory does not isolate the host filesystem.
3. Keep the printed temporary directory private. Check each trace (`.jsonl`) and diagnostic log (`.stderr`). A timeout, unexpected event, tool use or missing result stops the batch. Keep failed attempts separate. A partial batch may have no manifest. Check the cause before starting another run, which repeats all selected calls.
4. Use `run.json` to match each random file name to a case. Give the grader shuffled `.txt` answers with the corresponding tasks and expectations, keeping the manifest and variant labels hidden. Record verdicts before joining them to variants. Compare only complete pairs with matching case and repeat.
5. The manifest records CLI version, flags, planned calls, request hashes, elapsed milliseconds and reported usage. The flags show the requested model and effort. Check both against independent execution evidence. If either is missing, use the results only as an unverified pilot. Cached tokens are part of input tokens. Use actual billing data for money estimates.

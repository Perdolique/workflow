# Agent harness research

This archive keeps aggregate results for [harness-evaluation](../../skills/harness-evaluation/SKILL.md). The [development cases](../../skills/harness-evaluation/evals/evals.json) are public. Keep work sessions, private inputs, unseen checks and individual answers on their source computer.

## Sources and approach

- Anthropic’s [Automating eval design and hillclimbing with Claude](https://claude.dev/blog/automating-eval-design-and-hillclimbing/) explains how to choose realistic tasks, check the grader and reserve unseen cases to detect overfitting.
- Anthropic’s [hillclimbing guide](https://github.com/anthropics/skills/blob/main/skills/claude-api/shared/evals/eval-hillclimb.md) informed how we measure variation between runs, test one change at a time and decide whether a gain is large enough to trust.

We adapted these ideas to Codex by grouping past work by model and reasoning effort. In trials of new guidance, both versions receive the same tasks and inputs so that a different mix of tasks cannot explain the result.

## 16 December 2026 pilot

Source `pilot-a` used invented tasks only. The question was whether the [runner](../../skills/harness-evaluation/references/runner.md) could collect paired answers and reveal gaps in the guidance. Each task ran once per variant with Codex CLI 0.178.0. Both sides shared host defaults. The CLI did not report the served model or effort. One side received the extra skill text. An independent grader checked shuffled answers against the same expectations without variant labels.

The initial check used one Markdown spacing task. Both answers met both expectations. The next three pairs tested the first draft of the skill.

| Task | Checks passed without extra guidance | Checks passed with the draft |
| --- | ---: | ---: |
| Separate selected corrections from a previous study | 2/3 | 2/3 |
| Test automatic skill selection | 2/3 | 2/3 |
| Judge an uncertain gain after repeated edits | 2/3 | 3/3 |

The draft left room for two mistakes. Keeping logs out of Git still allows sharing private data with a remote model. Supplying a skill in a prompt tests whether the agent follows the text and tells us little about automatic selection. Both points were made explicit after grading.

The two affected tasks ran again after the clarification. The revised guidance met all six expectations. Without extra guidance, the answers met five, including all three for skill selection. A second blind grader checked these four replies and the original eight. The graders agreed on all 22 earlier verdicts.

These are development checks. The baseline changed on one repeated task, and the same cases informed the edits. The pilot cannot establish a quality gain, automatic selection or performance on real work. The next useful check is an independent sample from the work computer, with its own source label and reviewed anonymous cases.

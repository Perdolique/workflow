---
name: implementation-workflow
description: Use for all repository edits and their planning, including simple code, documentation, configuration, and test changes. Also use to choose the next task from a tracker, continue work, recover context, or split implementation into tasks. Review-only and publication-only requests are outside this workflow.
---

# Implementation workflow

Work directly on small tasks. Use phases or subagents when complexity, risk or the user calls for them.

## Start or resume work

- When continuing, check the current state and take the smallest safe step.
- When splitting work, give each task a useful result and a way to verify it. Make clear which tasks you will carry out.
- Read [Task selection](references/task-selection.md) only to choose or plan the next project task when none is named. Skip it for steps within a known task.

## Prepare the implementation

- Establish the user or business goal and trace the affected journey or workflow through relevant entry points, systems, and failure or recovery paths. Follow dependencies far enough to check that the proposed change can deliver the intended result. Scale this to the task.
- Before planning or editing each area, find and read the relevant global and project instructions and skills, including nested `AGENTS.md` files and required references. Identify the rules for the affected files.
- Inspect the working tree, current diff, relevant briefs, surrounding code and patterns, tests, decisions, and experiment records. Confirm the result, constraints, non-goals, affected areas, and verification needs before choosing an approach.
- Apply `typescript-conventions` to TypeScript, `vue-components` to Vue, `web-interface-conventions` to web UI changes, and `drizzle-orm` to Drizzle queries as relevant.
- Use `repository-updater` for updates to existing dependencies, tools, runtimes or infrastructure, including checks and reports. Skip it for new package setup alone.
- Use `cost-aware-development` before changing metered usage, charges or plan requirements on Cloudflare, Neon, GitHub Actions or HIBP. Check for extra work per request, user action or background run even when volume is unknown.
- Use `markdownlint` for Markdown lint configuration or problems.
- Use `performance-optimisation` when planning or changing code that runs in the product or its tooling. Include settings that affect resource use.

## Implement and finish

- When tracked implementation starts, assign the user if needed. Ask before replacing another assignee.
- Work in the smallest useful slices and verify after risky changes.
- Check each slice and the final diff against applicable rules and comparable code, even when tests and lint pass. Fix confirmed violations within scope as you find them, including minor ones. Report any that remain.
- Use `test-audit` to write or edit tests or audit their value or coverage. Use `vitest-unit-testing` for Vitest unit-test mechanics and `playwright-e2e-testing` for Playwright browser, E2E, and API tests, following project conventions. Skip `test-audit` when only listing checks or running existing tests.
- Use `code-review` for an open-ended review of code changes. Use `code-review-comment-handling` to check existing code review comments and draft replies.
- Use `commit-creator`, `pr-creator`, or `github-release` for the corresponding authorized request.
- Run required checks, fix change-caused failures, and inspect the final tree and diff. Remove only unneeded task-created temporary files; preserve required outputs and pre-existing work. Report changes, actual checks or limits, and remaining risks.

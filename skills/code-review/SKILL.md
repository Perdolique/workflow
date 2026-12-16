---
name: code-review
description: Review an existing code change set for defects, regressions, risks, and maintainability issues. Use for open-ended review requests about a diff, branch, commit, pull request, or uncommitted changes. Do not use for running tests or other checks, verifying named requirements or claims, or diagnosing a specific known failure.
license: Unlicense
---

# Code review

- Keep repository files read-only.
- Follow the user's choice of reviewers and limits on delegation at every step.
- Use collaboration messages for shared review state.
- Show all source IDs in reports, inline comments and follow-ups, including merged findings.
- For an internal assignment, follow only the assigned steps and their references.

## Review entry point

- For a plan only, choose the review approach and return the [plan](references/planning.md) before reviewing code or launching agents.
- When resuming a review, use the completed work. For a report only, follow [Step 3](references/orchestrator.md#step-3-report-the-review) without inspecting code again.
- For a new review, use item 1 in [Plan the review](references/planning.md) to identify the target and entry points. Check the diff, callers, requirements and evidence. Reassess as you learn more.
- Use [team review](#team-review) for requested specialists. If the user limits the review to one narrow journey and leaves the choice open, [review it directly](#direct-review) with its tests.
- Use a team for several substantial, independent checks. In a full review, split complex UI or state changes and their extensive tests between specialists, even for a single change.
- Otherwise, review the change yourself. Keep related checks together.

## Direct review

- Apply the [shared rules](references/review.md) and relevant [role checks](references/roles.md) yourself, including architecture, readability and CSS where applicable.
- If the user requests a second opinion or a high-impact question needs an independent check, use the [launch rules](references/launch.md) for one [review child](references/child-review.md). Send the [brief](references/planning.md#review-brief), question and relevant checks without your verdict.
- Give each candidate a stable ID. Use the [validation rules](references/validation.md) to check findings, child evidence and proposed fixes. Resolve disagreements yourself. Use the [report format](references/orchestrator.md#report-format) for your decisions.

## Team review

- Coordinate the [three review steps](references/orchestrator.md) yourself. Launch specialists directly. Send all unvalidated candidates to one fresh validator, including when you resume a team review.
- Share material updates with the user. Report confirmed findings and any unfinished scope.
